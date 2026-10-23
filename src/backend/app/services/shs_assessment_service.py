from datetime import UTC, datetime

from fastapi import HTTPException, status

from app.models.shs_assessment import (
    SHSAnswerSubmission,
    SHSAssessmentResult,
    SHSCurrentAttempt,
    SHSQuestion,
    SHSQuestionOption,
    SHSQuestionType,
    SHSSavedAnswer,
    SHSTrack,
    SHSTrackScore,
)
from app.services import notification_service
from app.services.shs_scoring_service import score_shs_assessment
from supabase import Client


def list_questions(client: Client) -> list[SHSQuestion]:
    response = client.table("shs_questions").select("*").order("created_at").execute()
    return [SHSQuestion(**row) for row in response.data]


def _serialize_options(options: list[SHSQuestionOption] | None) -> list[dict] | None:
    if options is None:
        return None
    return [
        {
            "id": option.id,
            "label": option.label,
            "track_weights": {t.value: w for t, w in option.track_weights.items()},
        }
        for option in options
    ]


def create_question(
    client: Client,
    text: str,
    question_type: SHSQuestionType,
    track_weights: dict[SHSTrack, float],
    options: list[SHSQuestionOption] | None,
) -> SHSQuestion:
    response = (
        client.table("shs_questions")
        .insert(
            {
                "text": text,
                "question_type": question_type.value,
                "track_weights": {t.value: w for t, w in track_weights.items()},
                "options": _serialize_options(options),
            }
        )
        .execute()
    )
    return SHSQuestion(**response.data[0])


def update_question(
    client: Client,
    question_id: str,
    text: str | None,
    question_type: SHSQuestionType | None,
    track_weights: dict[SHSTrack, float] | None,
    options: list[SHSQuestionOption] | None,
) -> SHSQuestion:
    updates: dict = {}
    if text is not None:
        updates["text"] = text
    if question_type is not None:
        updates["question_type"] = question_type.value
    if track_weights is not None:
        updates["track_weights"] = {t.value: w for t, w in track_weights.items()}
    if options is not None:
        updates["options"] = _serialize_options(options)
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update.")

    response = client.table("shs_questions").update(updates).eq("id", question_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")
    return SHSQuestion(**response.data[0])


def get_current_attempt(client: Client, student_id: str) -> SHSCurrentAttempt:
    attempt_response = (
        client.table("shs_assessment_attempts")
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
            detail="No in-progress SHS assessment to resume.",
        )
    attempt = attempt_response.data[0]

    answers_response = (
        client.table("shs_assessment_answers").select("*").eq("attempt_id", attempt["id"]).execute()
    )
    return SHSCurrentAttempt(
        attempt_id=attempt["id"],
        started_at=str(attempt["started_at"]),
        answers=[SHSSavedAnswer(**row) for row in answers_response.data],
    )


def start_attempt(admin_client: Client, student_id: str) -> dict:

    try:
        response = admin_client.rpc(
            "start_paid_assessment",
            {
                "p_student_id": student_id,
                "p_assessment_type": "shs",
            },
        ).execute()
    except Exception as exc:
        message = str(exc).lower()

        if "no approved unused payment" in message:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail="An approved payment is required before starting this assessment.",
            ) from exc

        if "complete the core identify assessment" in message:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Complete the core IDENTIFY assessment before starting SHS.",
            ) from exc

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not start the paid SHS assessment.",
        ) from exc

    result = response.data
    if isinstance(result, list) and result:
        result = result[0]

    if not isinstance(result, dict) or not result.get("attempt_id"):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The SHS assessment start operation returned an unexpected response.",
        )

    return {
        "id": result["attempt_id"],
        "student_id": student_id,
        "status": "in_progress",
        "payment_id": result.get("payment_id"),
    }


def submit_answers(client: Client, attempt_id: str, answers: list[SHSAnswerSubmission]) -> None:
    questions_by_id = {question.id: question for question in list_questions(client)}
    rows = []
    for answer in answers:
        question = questions_by_id.get(answer.question_id)
        if question is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unknown question_id: {answer.question_id}",
            )
        if question.question_type == SHSQuestionType.LIKERT and answer.response_value is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Question {question.id} requires response_value.",
            )
        if question.question_type == SHSQuestionType.MULTIPLE_CHOICE and not answer.selected_option_id:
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
    client.table("shs_assessment_answers").upsert(rows, on_conflict="attempt_id,question_id").execute()


def finalize_attempt(client: Client, attempt_id: str) -> SHSAssessmentResult:
    attempt_response = client.table("shs_assessment_attempts").select("*").eq("id", attempt_id).execute()
    if not attempt_response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="SHS assessment attempt not found."
        )
    student_id = attempt_response.data[0]["student_id"]

    answers_response = (
        client.table("shs_assessment_answers").select("*").eq("attempt_id", attempt_id).execute()
    )
    if not answers_response.data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No answers submitted for this attempt.",
        )

    questions = list_questions(client)
    answers = [SHSAnswerSubmission(**row) for row in answers_response.data]
    scores, primary, secondary = score_shs_assessment(questions, answers)

    result_row = {
        "attempt_id": attempt_id,
        **{f"{score.track.value}_score": score.percentage for score in scores},
        "primary_track": primary.value,
        "secondary_strengths": [track.value for track in secondary],
    }
    client.table("shs_assessment_results").insert(result_row).execute()
    client.table("shs_assessment_attempts").update(
        {"status": "completed", "completed_at": datetime.now(UTC).isoformat()}
    ).eq("id", attempt_id).execute()
    notification_service.notify(
        client,
        student_id,
        "shs_assessment_scored",
        f"Your SHS Course Pathway result is ready — recommended track: {primary.value}.",
    )

    return SHSAssessmentResult(
        attempt_id=attempt_id, scores=scores, primary_track=primary, secondary_strengths=secondary
    )


def get_result(client: Client, attempt_id: str) -> SHSAssessmentResult:
    response = (
        client.table("shs_assessment_results").select("*").eq("attempt_id", attempt_id).execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No result found for this attempt.",
        )
    row = response.data[0]
    scores = [
        SHSTrackScore(track=track, percentage=row[f"{track.value}_score"]) for track in SHSTrack
    ]
    return SHSAssessmentResult(
        attempt_id=attempt_id,
        scores=scores,
        primary_track=SHSTrack(row["primary_track"]),
        secondary_strengths=[SHSTrack(value) for value in row["secondary_strengths"]],
    )


def get_latest_result(client: Client, student_id: str) -> SHSAssessmentResult | None:
    attempt_response = (
        client.table("shs_assessment_attempts")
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
