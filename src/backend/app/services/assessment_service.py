from datetime import UTC, datetime

from fastapi import HTTPException, status

from app.models.assessment import (
    AnswerSubmission,
    AssessmentResult,
    AssessmentResultOverrideRequest,
    CurrentAttempt,
    Pathway,
    PathwayScore,
    Question,
    QuestionOption,
    QuestionType,
    SavedAnswer,
)
from app.services import notification_service
from app.services.scoring_service import score_assessment
from supabase import Client


def list_questions(client: Client) -> list[Question]:
    # #76: order deterministically — an unordered scan let a stray leftover
    # test row silently appear as "the last question" shown to students.
    response = client.table("questions").select("*").order("created_at").execute()
    return [Question(**row) for row in response.data]


def _serialize_options(options: list[QuestionOption] | None) -> list[dict] | None:
    if options is None:
        return None
    return [
        {
            "id": option.id,
            "label": option.label,
            "pathway_weights": {p.value: w for p, w in option.pathway_weights.items()},
        }
        for option in options
    ]


def create_question(
    client: Client,
    text: str,
    question_type: QuestionType,
    pathway_weights: dict[Pathway, float],
    options: list[QuestionOption] | None,
) -> Question:
    response = (
        client.table("questions")
        .insert(
            {
                "text": text,
                "question_type": question_type.value,
                "pathway_weights": {p.value: w for p, w in pathway_weights.items()},
                "options": _serialize_options(options),
            }
        )
        .execute()
    )
    return Question(**response.data[0])


def update_question(
    client: Client,
    question_id: str,
    text: str | None,
    question_type: QuestionType | None,
    pathway_weights: dict[Pathway, float] | None,
    options: list[QuestionOption] | None,
) -> Question:
    updates: dict = {}
    if text is not None:
        updates["text"] = text
    if question_type is not None:
        updates["question_type"] = question_type.value
    if pathway_weights is not None:
        updates["pathway_weights"] = {p.value: w for p, w in pathway_weights.items()}
    if options is not None:
        updates["options"] = _serialize_options(options)
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update.")

    response = client.table("questions").update(updates).eq("id", question_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")
    return Question(**response.data[0])


def get_current_attempt(client: Client, student_id: str) -> CurrentAttempt:
    """Return the student's in-progress attempt so they can resume (UC-001 alt flow)."""
    attempt_response = (
        client.table("assessment_attempts")
        .select("*")
        .eq("student_id", student_id)
        .eq("status", "in_progress")
        .order("started_at", desc=True)
        .limit(1)
        .execute()
    )
    if not attempt_response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No in-progress assessment to resume.",
        )
    attempt = attempt_response.data[0]

    answers_response = (
        client.table("assessment_answers").select("*").eq("attempt_id", attempt["id"]).execute()
    )
    return CurrentAttempt(
        attempt_id=attempt["id"],
        started_at=str(attempt["started_at"]),
        answers=[SavedAnswer(**row) for row in answers_response.data],
    )


def start_attempt(admin_client: Client, student_id: str) -> dict:

    try:
        response = admin_client.rpc(
            "start_paid_assessment",
            {
                "p_student_id": student_id,
                "p_assessment_type": "core",
            },
        ).execute()
    except Exception as exc:
        message = str(exc).lower()

        if "no approved unused payment" in message:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail="An approved payment is required before starting this assessment.",
            ) from exc

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not start the paid assessment.",
        ) from exc

    result = response.data
    if isinstance(result, list) and result:
        result = result[0]

    if not isinstance(result, dict) or not result.get("attempt_id"):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The assessment start operation returned an unexpected response.",
        )

    return {
        "id": result["attempt_id"],
        "student_id": student_id,
        "status": "in_progress",
        "payment_id": result.get("payment_id"),
    }


def submit_answers(client: Client, attempt_id: str, answers: list[AnswerSubmission]) -> None:
    questions_by_id = {question.id: question for question in list_questions(client)}
    rows = []
    for answer in answers:
        question = questions_by_id.get(answer.question_id)
        if question is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unknown question_id: {answer.question_id}",
            )
        if question.question_type == QuestionType.LIKERT and answer.response_value is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Question {question.id} requires response_value.",
            )
        if question.question_type == QuestionType.MULTIPLE_CHOICE and not answer.selected_option_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Question {question.id} requires selected_option_id.",
            )
        rows.append(
            {
                "attempt_id": attempt_id,
                "question_id": answer.question_id,
                "response_value": answer.response_value,
                "selected_option_id": answer.selected_option_id,
            }
        )
    client.table("assessment_answers").upsert(rows, on_conflict="attempt_id,question_id").execute()


def finalize_attempt(client: Client, attempt_id: str) -> AssessmentResult:
    attempt_response = client.table("assessment_attempts").select("*").eq("id", attempt_id).execute()
    if not attempt_response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Assessment attempt not found."
        )
    student_id = attempt_response.data[0]["student_id"]

    answers_response = (
        client.table("assessment_answers").select("*").eq("attempt_id", attempt_id).execute()
    )
    if not answers_response.data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No answers submitted for this attempt.",
        )

    questions = list_questions(client)
    answers = [AnswerSubmission(**row) for row in answers_response.data]
    scores, primary, secondary = score_assessment(questions, answers)

    result_row = {
        "attempt_id": attempt_id,
        **{f"{score.pathway.value}_score": score.percentage for score in scores},
        "primary_pathway": primary.value,
        "secondary_strengths": [pathway.value for pathway in secondary],
    }
    client.table("assessment_results").insert(result_row).execute()
    # completed_at is what the dashboard orders by when picking a student's latest result.
    client.table("assessment_attempts").update(
        {"status": "completed", "completed_at": datetime.now(UTC).isoformat()}
    ).eq("id", attempt_id).execute()
    _enroll_student(client, student_id, attempt_id, primary)
    notification_service.notify(
        client,
        student_id,
        "assessment_scored",
        f"Your IDENTIFY Assessment has been scored — primary pathway: {primary.value}.",
    )

    return AssessmentResult(
        attempt_id=attempt_id, scores=scores, primary_pathway=primary, secondary_strengths=secondary
    )


def _enroll_student(client: Client, student_id: str, attempt_id: str, primary_pathway: Pathway) -> dict:
    """Auto-enrolls the student in their recommended program (FR-005/006), per UC-001's postcondition.

    Module catalog is admin-managed (`program_modules`, FR-012, ADR-010) rather than hardcoded.
    """
    enrollment_response = (
        client.table("enrollments")
        .insert(
            {
                "student_id": student_id,
                "attempt_id": attempt_id,
                "primary_pathway": primary_pathway.value,
            }
        )
        .execute()
    )
    enrollment = enrollment_response.data[0]

    mandatory_response = (
        client.table("program_modules").select("*").eq("module_type", "mandatory").execute()
    )
    pathway_response = (
        client.table("program_modules")
        .select("*")
        .eq("module_type", "pathway")
        .eq("pathway", primary_pathway.value)
        .execute()
    )
    catalog_rows = mandatory_response.data + pathway_response.data

    module_rows = [
        {
            "enrollment_id": enrollment["id"],
            "module_name": row["module_name"],
            "module_type": row["module_type"],
        }
        for row in catalog_rows
    ]
    if module_rows:
        inserted_modules = client.table("enrollment_modules").insert(module_rows).execute()
        _enroll_lessons(client, catalog_rows, inserted_modules.data)
    notification_service.notify(
        client,
        student_id,
        "enrollment_created",
        f"You've been enrolled in your personalized {primary_pathway.value} program.",
    )
    return enrollment


def _enroll_lessons(
    client: Client, catalog_rows: list[dict], inserted_enrollment_modules: list[dict]
) -> None:
    """Create per-student enrollment_lessons for every lesson in the enrolled modules."""
    module_id_to_enrollment_module_id = {
        catalog["id"]: em["id"]
        for catalog, em in zip(catalog_rows, inserted_enrollment_modules, strict=True)
    }
    if not module_id_to_enrollment_module_id:
        return
    lessons_response = (
        client.table("lessons")
        .select("*")
        .in_("module_id", list(module_id_to_enrollment_module_id.keys()))
        .execute()
    )
    lesson_rows = [
        {
            "enrollment_module_id": module_id_to_enrollment_module_id[lesson["module_id"]],
            "lesson_id": lesson["id"],
            "title": lesson["title"],
        }
        for lesson in lessons_response.data
    ]
    if lesson_rows:
        client.table("enrollment_lessons").insert(lesson_rows).execute()


def get_latest_result(client: Client, student_id: str) -> AssessmentResult | None:
    """Used by the mobile home/progress screens, which previously had no real endpoint
    to call and shipped a hardcoded mock instead (#74 follow-up)."""
    attempt_response = (
        client.table("assessment_attempts")
        .select("*")
        .eq("student_id", student_id)
        .eq("status", "completed")
        .order("completed_at", desc=True)
        .limit(1)
        .execute()
    )
    if not attempt_response.data:
        return None
    return get_result(client, attempt_response.data[0]["id"])


def get_result(client: Client, attempt_id: str) -> AssessmentResult:
    response = client.table("assessment_results").select("*").eq("attempt_id", attempt_id).execute()
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No result found for this attempt.",
        )
    row = response.data[0]
    scores = [
        PathwayScore(pathway=pathway, percentage=row[f"{pathway.value}_score"]) for pathway in Pathway
    ]
    return AssessmentResult(
        attempt_id=attempt_id,
        scores=scores,
        primary_pathway=Pathway(row["primary_pathway"]),
        secondary_strengths=[Pathway(value) for value in row["secondary_strengths"]],
    )


def override_result(
    client: Client, attempt_id: str, body: AssessmentResultOverrideRequest
) -> AssessmentResult:
    updates: dict = {}
    if body.scores is not None:
        updates.update({f"{pathway.value}_score": value for pathway, value in body.scores.items()})
    if body.primary_pathway is not None:
        updates["primary_pathway"] = body.primary_pathway.value
    if body.secondary_strengths is not None:
        updates["secondary_strengths"] = [pathway.value for pathway in body.secondary_strengths]

    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update.")

    response = (
        client.table("assessment_results").update(updates).eq("attempt_id", attempt_id).execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="No result found for this attempt."
        )
    return get_result(client, attempt_id)
