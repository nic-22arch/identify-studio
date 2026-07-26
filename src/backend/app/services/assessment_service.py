from fastapi import HTTPException, status

from app.models.assessment import (
    AnswerSubmission,
    AssessmentResult,
    Pathway,
    PathwayScore,
    Question,
)
from app.services.scoring_service import score_assessment
from supabase import Client

MANDATORY_MODULES = ("Public Speaking", "Emotional Intelligence", "Professional Ethics")

# Placeholder module catalog per pathway (ADR-006) — pending FR-012 admin content management.
PATHWAY_MODULES: dict[Pathway, tuple[str, ...]] = {
    Pathway.SMET: ("Coding & Robotics Fundamentals",),
    Pathway.MUSIC_AND_MOVEMENT: ("Music & Movement Foundations",),
    Pathway.ACADEMIA: ("Academic Excellence Coaching",),
    Pathway.CREATIVE_ART: ("Creative Art Studio",),
}


def list_questions(client: Client) -> list[Question]:
    response = client.table("questions").select("*").execute()
    return [Question(**row) for row in response.data]


def start_attempt(client: Client, student_id: str) -> dict:
    response = (
        client.table("assessment_attempts")
        .insert({"student_id": student_id, "status": "in_progress"})
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not start assessment attempt.",
        )
    return response.data[0]


def submit_answers(client: Client, attempt_id: str, answers: list[AnswerSubmission]) -> None:
    rows = [
        {
            "attempt_id": attempt_id,
            "question_id": answer.question_id,
            "response_value": answer.response_value,
        }
        for answer in answers
    ]
    client.table("assessment_answers").insert(rows).execute()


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
    client.table("assessment_attempts").update({"status": "completed"}).eq("id", attempt_id).execute()
    _enroll_student(client, student_id, attempt_id, primary)

    return AssessmentResult(
        attempt_id=attempt_id, scores=scores, primary_pathway=primary, secondary_strengths=secondary
    )


def _enroll_student(client: Client, student_id: str, attempt_id: str, primary_pathway: Pathway) -> dict:
    """Auto-enrolls the student in their recommended program (FR-005/006), per UC-001's postcondition."""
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

    module_rows = [
        {"enrollment_id": enrollment["id"], "module_name": name, "module_type": "mandatory"}
        for name in MANDATORY_MODULES
    ] + [
        {"enrollment_id": enrollment["id"], "module_name": name, "module_type": "pathway"}
        for name in PATHWAY_MODULES[primary_pathway]
    ]
    client.table("enrollment_modules").insert(module_rows).execute()
    return enrollment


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
