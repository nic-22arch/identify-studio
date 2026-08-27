from datetime import UTC, datetime, timedelta

from fastapi import HTTPException, status

from app.models.quiz import (
    GradeSubmissionRequest,
    Quiz,
    QuizRequest,
    QuizSubmission,
    QuizUpdateRequest,
    SubmitQuizRequest,
)
from app.services import notification_service
from supabase import Client


def _quiz_row_from(body: QuizRequest) -> dict:
    return {
        "lesson_id": body.lesson_id,
        "title": body.title,
        "instructions": body.instructions,
        "questions": [q.model_dump() for q in body.questions],
        "max_attempts": body.max_attempts,
        "time_limit_minutes": body.time_limit_minutes,
    }


def list_quizzes(client: Client, lesson_id: str | None = None) -> list[Quiz]:
    query = client.table("quizzes").select("*")
    if lesson_id is not None:
        query = query.eq("lesson_id", lesson_id)
    response = query.execute()
    return [Quiz(**row) for row in response.data]


def create_quiz(client: Client, body: QuizRequest) -> Quiz:
    response = client.table("quizzes").insert(_quiz_row_from(body)).execute()
    return Quiz(**response.data[0])


def update_quiz(client: Client, quiz_id: str, body: QuizUpdateRequest) -> Quiz:
    updates = body.model_dump(exclude_unset=True)
    if "questions" in updates:
        updates["questions"] = [q.model_dump() if hasattr(q, "model_dump") else q for q in updates["questions"]]
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update.")
    response = client.table("quizzes").update(updates).eq("id", quiz_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")
    return Quiz(**response.data[0])


def delete_quiz(client: Client, quiz_id: str) -> None:
    client.table("quizzes").delete().eq("id", quiz_id).execute()


def _get_quiz(client: Client, quiz_id: str) -> Quiz:
    response = client.table("quizzes").select("*").eq("id", quiz_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")
    return Quiz(**response.data[0])


_FINALIZED_STATUSES = ("submitted", "graded", "expired")


def start_attempt(client: Client, quiz_id: str, student_id: str) -> QuizSubmission:
    quiz = _get_quiz(client, quiz_id)

    existing_response = (
        client.table("quiz_submissions")
        .select("*")
        .eq("quiz_id", quiz_id)
        .eq("student_id", student_id)
        .execute()
    )
    existing_rows = existing_response.data
    finalized_count = sum(1 for row in existing_rows if row["status"] in _FINALIZED_STATUSES)
    if quiz.max_attempts is not None and finalized_count >= quiz.max_attempts:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Maximum number of attempts reached for this quiz.",
        )

    # Resume an attempt already in progress rather than restarting the clock —
    # matters if the app relaunches mid-quiz.
    in_progress = next((row for row in existing_rows if row["status"] == "in_progress"), None)
    if in_progress is not None:
        return QuizSubmission(**in_progress)

    now = datetime.now(UTC)
    deadline_at = (
        (now + timedelta(minutes=quiz.time_limit_minutes)).isoformat()
        if quiz.time_limit_minutes is not None
        else None
    )
    response = (
        client.table("quiz_submissions")
        .insert(
            {
                "quiz_id": quiz_id,
                "student_id": student_id,
                "attempt_number": finalized_count + 1,
                "answers": {},
                "status": "in_progress",
                "started_at": now.isoformat(),
                "deadline_at": deadline_at,
            }
        )
        .execute()
    )
    return QuizSubmission(**response.data[0])


def submit_attempt(
    client: Client, submission_id: str, student_id: str, body: SubmitQuizRequest
) -> QuizSubmission:
    submission = _get_submission(client, submission_id)
    if submission["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your attempt.")
    if submission["status"] != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="This attempt has already been submitted."
        )

    # Deliberately doesn't reject a late submission — if it's still in_progress,
    # the expiry sweep hasn't reached it yet, and honoring it matches
    # "auto-submit whatever's answered" rather than punishing the student.
    response = (
        client.table("quiz_submissions")
        .update(
            {
                "answers": body.answers,
                "status": "submitted",
                "submitted_at": datetime.now(UTC).isoformat(),
            }
        )
        .eq("id", submission_id)
        .execute()
    )
    return QuizSubmission(**response.data[0])


def expire_abandoned_attempts(admin_client: Client) -> int:
    """Marks in-progress attempts past their deadline as expired. Mirrors
    `notification_service.send_upcoming_session_reminders`'s shape — this
    backend has no cron of its own (ADR-012), so this is meant to be invoked
    periodically by an external scheduler hitting `POST /admin/jobs/quiz-expiry`.
    Never touches `answers` — an abandoned attempt's last-synced answers
    (possibly none) are all that were ever received."""
    now = datetime.now(UTC)
    response = (
        admin_client.table("quiz_submissions").select("*").eq("status", "in_progress").execute()
    )

    expired_count = 0
    for row in response.data:
        if row["deadline_at"] is None:
            continue
        if datetime.fromisoformat(row["deadline_at"]) >= now:
            continue
        admin_client.table("quiz_submissions").update({"status": "expired"}).eq(
            "id", row["id"]
        ).execute()
        expired_count += 1

    return expired_count


def list_my_submissions(client: Client, student_id: str) -> list[QuizSubmission]:
    response = (
        client.table("quiz_submissions")
        .select("*")
        .eq("student_id", student_id)
        .order("submitted_at", desc=True)
        .execute()
    )
    return [QuizSubmission(**row) for row in response.data]


def _latest_per_quiz(rows: list[dict]) -> list[QuizSubmission]:
    latest_by_quiz: dict[str, dict] = {}
    for row in rows:
        current = latest_by_quiz.get(row["quiz_id"])
        if current is None or row["attempt_number"] > current["attempt_number"]:
            latest_by_quiz[row["quiz_id"]] = row
    return [QuizSubmission(**row) for row in latest_by_quiz.values()]


def list_latest_submissions_for_student(client: Client, student_id: str) -> list[QuizSubmission]:
    response = client.table("quiz_submissions").select("*").eq("student_id", student_id).execute()
    return _latest_per_quiz(response.data)


def _managed_student_ids(client: Client, mentor_id: str) -> list[str]:
    response = client.table("mentor_links").select("student_id").eq("mentor_id", mentor_id).execute()
    return [row["student_id"] for row in response.data]


def list_submissions_for_mentor(
    client: Client, mentor_id: str, status_filter: str | None = None
) -> list[QuizSubmission]:
    student_ids = _managed_student_ids(client, mentor_id)
    if not student_ids:
        return []
    query = client.table("quiz_submissions").select("*").in_("student_id", student_ids)
    if status_filter is not None:
        query = query.eq("status", status_filter)
    response = query.order("submitted_at", desc=True).execute()
    return [QuizSubmission(**row) for row in response.data]


def count_pending_submissions_for_mentor(client: Client, mentor_id: str) -> int:
    return len(list_submissions_for_mentor(client, mentor_id, status_filter="submitted"))


def _get_submission(client: Client, submission_id: str) -> dict:
    response = client.table("quiz_submissions").select("*").eq("id", submission_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")
    return response.data[0]


def grade_submission(
    client: Client, submission_id: str, mentor_id: str, body: GradeSubmissionRequest
) -> QuizSubmission:
    submission = _get_submission(client, submission_id)
    if submission["student_id"] not in _managed_student_ids(client, mentor_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This student is not linked to your account.",
        )

    response = (
        client.table("quiz_submissions")
        .update(
            {
                "score": body.score,
                "feedback": body.feedback,
                "status": "graded",
                "graded_by": mentor_id,
                "graded_at": datetime.now(UTC).isoformat(),
            }
        )
        .eq("id", submission_id)
        .execute()
    )
    notification_service.notify(
        client,
        submission["student_id"],
        "quiz_graded",
        f"Your quiz submission has been graded (score: {body.score}).",
    )
    return QuizSubmission(**response.data[0])
