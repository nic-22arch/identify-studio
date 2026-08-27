from datetime import UTC, datetime

from fastapi import HTTPException, status

from app.models.assignment import (
    Assignment,
    AssignmentAttachment,
    AssignmentDetail,
    AssignmentSubmission,
    AssignmentTarget,
    CreateAssignmentRequest,
    GradeAssignmentRequest,
    SubmissionAttachment,
)
from app.services import notification_service
from supabase import Client

# Private — unlike the public `avatars` bucket, this holds schoolwork
# belonging to minors (NFR-005). Reads always go through a short-lived signed
# URL (see `_attachment_with_url`), never a permanent public one.
ASSIGNMENT_BUCKET = "assignment-files"
SIGNED_URL_EXPIRES_IN = 3600  # 1 hour


def _get_assignment_row(client: Client, assignment_id: str) -> dict:
    response = client.table("assignments").select("*").eq("id", assignment_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found.")
    return response.data[0]


def _assert_owns_assignment(client: Client, assignment_id: str, mentor_id: str) -> dict:
    row = _get_assignment_row(client, assignment_id)
    if row["mentor_id"] != mentor_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your assignment.")
    return row


def _attachment_with_url(admin_client: Client, row: dict) -> AssignmentAttachment:
    signed = admin_client.storage.from_(ASSIGNMENT_BUCKET).create_signed_url(
        row["file_path"], SIGNED_URL_EXPIRES_IN
    )
    return AssignmentAttachment(
        id=row["id"],
        assignment_id=row["assignment_id"],
        file_name=row["file_name"],
        content_type=row.get("content_type"),
        uploaded_at=row["uploaded_at"],
        url=signed["signedURL"],
    )


def _submission_attachment_with_url(admin_client: Client, row: dict) -> SubmissionAttachment:
    signed = admin_client.storage.from_(ASSIGNMENT_BUCKET).create_signed_url(
        row["file_path"], SIGNED_URL_EXPIRES_IN
    )
    return SubmissionAttachment(
        id=row["id"],
        submission_id=row["submission_id"],
        file_name=row["file_name"],
        content_type=row.get("content_type"),
        uploaded_at=row["uploaded_at"],
        url=signed["signedURL"],
    )


def _to_detail(client: Client, admin_client: Client, row: dict) -> AssignmentDetail:
    targets_response = (
        client.table("assignment_targets").select("*").eq("assignment_id", row["id"]).execute()
    )
    attachments_response = (
        client.table("assignment_attachments").select("*").eq("assignment_id", row["id"]).execute()
    )
    return AssignmentDetail(
        **row,
        targets=[AssignmentTarget(**t) for t in targets_response.data],
        attachments=[_attachment_with_url(admin_client, a) for a in attachments_response.data],
    )


def create_assignment(
    client: Client, admin_client: Client, mentor_id: str, body: CreateAssignmentRequest
) -> AssignmentDetail:
    response = (
        client.table("assignments")
        .insert(
            {
                "mentor_id": mentor_id,
                "title": body.title,
                "instructions": body.instructions,
                "rubric": body.rubric,
                "due_date": body.due_date.isoformat(),
            }
        )
        .execute()
    )
    assignment_row = response.data[0]

    # server doesn't independently re-verify each student_id is in the
    # mentor's mentor_links — the client only ever offers the mentor's own
    # linked students as candidates, same trust level session creation
    # already has for its mentor_id/student_id pair.
    if body.student_ids:
        client.table("assignment_targets").insert(
            [
                {"assignment_id": assignment_row["id"], "student_id": student_id}
                for student_id in body.student_ids
            ]
        ).execute()

    return _to_detail(client, admin_client, assignment_row)


def list_assignments_for_mentor(client: Client, mentor_id: str) -> list[Assignment]:
    response = client.table("assignments").select("*").eq("mentor_id", mentor_id).execute()
    return [Assignment(**row) for row in response.data]


def list_assignments_for_admin(client: Client, mentor_id: str | None = None) -> list[Assignment]:
    query = client.table("assignments").select("*")
    if mentor_id is not None:
        query = query.eq("mentor_id", mentor_id)
    response = query.execute()
    return [Assignment(**row) for row in response.data]


def get_assignment_for_mentor(
    client: Client, admin_client: Client, assignment_id: str, mentor_id: str
) -> AssignmentDetail:
    row = _assert_owns_assignment(client, assignment_id, mentor_id)
    return _to_detail(client, admin_client, row)


def add_attachment(
    client: Client,
    admin_client: Client,
    assignment_id: str,
    mentor_id: str,
    file_bytes: bytes,
    file_name: str,
    content_type: str | None,
) -> AssignmentAttachment:
    _assert_owns_assignment(client, assignment_id, mentor_id)
    path = f"{assignment_id}/{file_name}"
    try:
        admin_client.storage.from_(ASSIGNMENT_BUCKET).upload(
            path,
            file_bytes,
            {"content-type": content_type or "application/octet-stream", "upsert": "true"},
        )
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    response = (
        client.table("assignment_attachments")
        .insert(
            {
                "assignment_id": assignment_id,
                "file_path": path,
                "file_name": file_name,
                "content_type": content_type,
            }
        )
        .execute()
    )
    return _attachment_with_url(admin_client, response.data[0])


def delete_attachment(
    client: Client, admin_client: Client, mentor_id: str, attachment_id: str
) -> None:
    response = (
        client.table("assignment_attachments").select("*").eq("id", attachment_id).execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attachment not found.")
    row = response.data[0]
    _assert_owns_assignment(client, row["assignment_id"], mentor_id)
    try:
        admin_client.storage.from_(ASSIGNMENT_BUCKET).remove([row["file_path"]])
    except Exception:
        pass  # best-effort — the DB row is the source of truth for what's "attached"
    client.table("assignment_attachments").delete().eq("id", attachment_id).execute()


def list_submissions_for_assignment(
    client: Client, assignment_id: str, mentor_id: str
) -> list[AssignmentSubmission]:
    _assert_owns_assignment(client, assignment_id, mentor_id)
    response = (
        client.table("assignment_submissions").select("*").eq("assignment_id", assignment_id).execute()
    )
    return [AssignmentSubmission(**row) for row in response.data]


def _get_submission_for_mentor(client: Client, submission_id: str, mentor_id: str) -> dict:
    response = (
        client.table("assignment_submissions").select("*").eq("id", submission_id).execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")
    submission = response.data[0]
    _assert_owns_assignment(client, submission["assignment_id"], mentor_id)
    return submission


def list_submission_attachments(
    client: Client, admin_client: Client, submission_id: str
) -> list[SubmissionAttachment]:
    response = (
        client.table("assignment_submission_attachments")
        .select("*")
        .eq("submission_id", submission_id)
        .execute()
    )
    return [_submission_attachment_with_url(admin_client, row) for row in response.data]


def list_submission_attachments_for_mentor(
    client: Client, admin_client: Client, submission_id: str, mentor_id: str
) -> list[SubmissionAttachment]:
    _get_submission_for_mentor(client, submission_id, mentor_id)
    return list_submission_attachments(client, admin_client, submission_id)


def grade_submission(
    client: Client, submission_id: str, mentor_id: str, body: GradeAssignmentRequest
) -> AssignmentSubmission:
    submission = _get_submission_for_mentor(client, submission_id, mentor_id)

    update_response = (
        client.table("assignment_submissions")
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
        "assignment_graded",
        f"Your assignment submission has been graded (score: {body.score}).",
    )
    return AssignmentSubmission(**update_response.data[0])


# --- Student-facing (Part 8) ---


def _assert_targeted(client: Client, assignment_id: str, student_id: str) -> None:
    response = (
        client.table("assignment_targets")
        .select("id")
        .eq("assignment_id", assignment_id)
        .eq("student_id", student_id)
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="This assignment isn't assigned to you."
        )


def list_assignments_for_student(client: Client, student_id: str) -> list[AssignmentDetail]:
    target_response = (
        client.table("assignment_targets").select("assignment_id").eq("student_id", student_id).execute()
    )
    assignment_ids = [row["assignment_id"] for row in target_response.data]
    if not assignment_ids:
        return []
    response = client.table("assignments").select("*").in_("id", assignment_ids).execute()
    # Student-facing attachment reads use the anon+JWT client for the signed
    # URL — see get_assignment_for_student, which is the one actually wired
    # to an endpoint; this list variant intentionally omits attachments to
    # avoid an admin_client dependency purely for a list view.
    return [
        AssignmentDetail(**row, targets=[], attachments=[]) for row in response.data
    ]


def get_assignment_for_student(
    client: Client, admin_client: Client, assignment_id: str, student_id: str
) -> AssignmentDetail:
    _assert_targeted(client, assignment_id, student_id)
    row = _get_assignment_row(client, assignment_id)
    return _to_detail(client, admin_client, row)


def get_my_submission(client: Client, assignment_id: str, student_id: str) -> AssignmentSubmission | None:
    response = (
        client.table("assignment_submissions")
        .select("*")
        .eq("assignment_id", assignment_id)
        .eq("student_id", student_id)
        .execute()
    )
    return AssignmentSubmission(**response.data[0]) if response.data else None


def submit_assignment(client: Client, assignment_id: str, student_id: str) -> AssignmentSubmission:
    _assert_targeted(client, assignment_id, student_id)

    existing = get_my_submission(client, assignment_id, student_id)
    if existing is not None and existing.status == "graded":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This assignment has already been graded and can no longer be resubmitted.",
        )

    if existing is not None:
        response = (
            client.table("assignment_submissions")
            .update({"submitted_at": datetime.now(UTC).isoformat()})
            .eq("id", existing.id)
            .execute()
        )
    else:
        response = (
            client.table("assignment_submissions")
            .insert({"assignment_id": assignment_id, "student_id": student_id})
            .execute()
        )
    return AssignmentSubmission(**response.data[0])


def _get_owned_submission_row(client: Client, submission_id: str, student_id: str) -> dict:
    """Ownership check only, no status gate — safe for reads (e.g. listing
    attachments), where a graded submission should still be viewable."""
    response = (
        client.table("assignment_submissions").select("*").eq("id", submission_id).execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")
    submission = response.data[0]
    if submission["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your submission.")
    return submission


def _get_owned_submission(client: Client, submission_id: str, student_id: str) -> dict:
    """Ownership + pre-grade gate — for writes (attachment upload/delete)."""
    submission = _get_owned_submission_row(client, submission_id, student_id)
    if submission["status"] != "submitted":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This assignment has already been graded and can no longer be changed.",
        )
    return submission


def list_submission_attachments_for_student(
    client: Client, admin_client: Client, submission_id: str, student_id: str
) -> list[SubmissionAttachment]:
    _get_owned_submission_row(client, submission_id, student_id)
    return list_submission_attachments(client, admin_client, submission_id)


def add_submission_attachment(
    client: Client,
    admin_client: Client,
    submission_id: str,
    student_id: str,
    file_bytes: bytes,
    file_name: str,
    content_type: str | None,
) -> SubmissionAttachment:
    _get_owned_submission(client, submission_id, student_id)
    path = f"{submission_id}/{file_name}"
    try:
        admin_client.storage.from_(ASSIGNMENT_BUCKET).upload(
            path,
            file_bytes,
            {"content-type": content_type or "application/octet-stream", "upsert": "true"},
        )
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    response = (
        client.table("assignment_submission_attachments")
        .insert(
            {
                "submission_id": submission_id,
                "file_path": path,
                "file_name": file_name,
                "content_type": content_type,
            }
        )
        .execute()
    )
    return _submission_attachment_with_url(admin_client, response.data[0])


def delete_submission_attachment(
    client: Client, admin_client: Client, student_id: str, attachment_id: str
) -> None:
    response = (
        client.table("assignment_submission_attachments")
        .select("*")
        .eq("id", attachment_id)
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attachment not found.")
    row = response.data[0]
    _get_owned_submission(client, row["submission_id"], student_id)
    try:
        admin_client.storage.from_(ASSIGNMENT_BUCKET).remove([row["file_path"]])
    except Exception:
        pass
    client.table("assignment_submission_attachments").delete().eq("id", attachment_id).execute()
