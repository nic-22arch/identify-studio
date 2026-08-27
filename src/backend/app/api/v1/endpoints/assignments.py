from fastapi import APIRouter, Depends, File, UploadFile, status

from app.dependencies import (
    CurrentUser,
    get_current_user_id,
    get_supabase_admin_client,
    get_supabase_client,
    require_role,
)
from app.models.assignment import (
    Assignment,
    AssignmentAttachment,
    AssignmentDetail,
    AssignmentSubmission,
    CreateAssignmentRequest,
    GradeAssignmentRequest,
    SubmissionAttachment,
)
from app.models.auth import Role
from app.services import assignment_service
from supabase import Client

router = APIRouter(tags=["assignments"])


@router.post("/mentor/assignments", response_model=AssignmentDetail, status_code=status.HTTP_201_CREATED)
def create_assignment(
    body: CreateAssignmentRequest,
    _mentor: CurrentUser = Depends(require_role(Role.MENTOR)),
    mentor_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> AssignmentDetail:
    return assignment_service.create_assignment(client, admin_client, mentor_id, body)


@router.get("/mentor/assignments", response_model=list[Assignment])
def list_my_assignments(
    _mentor: CurrentUser = Depends(require_role(Role.MENTOR)),
    mentor_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> list[Assignment]:
    return assignment_service.list_assignments_for_mentor(client, mentor_id)


@router.get("/mentor/assignments/{assignment_id}", response_model=AssignmentDetail)
def get_assignment(
    assignment_id: str,
    _mentor: CurrentUser = Depends(require_role(Role.MENTOR)),
    mentor_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> AssignmentDetail:
    return assignment_service.get_assignment_for_mentor(client, admin_client, assignment_id, mentor_id)


@router.post(
    "/mentor/assignments/{assignment_id}/attachments",
    response_model=AssignmentAttachment,
    status_code=status.HTTP_201_CREATED,
)
async def add_attachment(
    assignment_id: str,
    file: UploadFile = File(...),
    _mentor: CurrentUser = Depends(require_role(Role.MENTOR)),
    mentor_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> AssignmentAttachment:
    contents = await file.read()
    return assignment_service.add_attachment(
        client, admin_client, assignment_id, mentor_id, contents, file.filename or "file", file.content_type
    )


@router.delete(
    "/mentor/assignments/{assignment_id}/attachments/{attachment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_attachment(
    assignment_id: str,  # noqa: ARG001 — kept in the path for a readable REST shape; ownership is re-derived from the attachment row itself
    attachment_id: str,
    _mentor: CurrentUser = Depends(require_role(Role.MENTOR)),
    mentor_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> None:
    assignment_service.delete_attachment(client, admin_client, mentor_id, attachment_id)


@router.get("/mentor/assignments/{assignment_id}/submissions", response_model=list[AssignmentSubmission])
def list_submissions(
    assignment_id: str,
    _mentor: CurrentUser = Depends(require_role(Role.MENTOR)),
    mentor_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> list[AssignmentSubmission]:
    return assignment_service.list_submissions_for_assignment(client, assignment_id, mentor_id)


@router.get("/admin/assignments", response_model=list[Assignment])
def list_all_assignments(
    mentor_id: str | None = None,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> list[Assignment]:
    return assignment_service.list_assignments_for_admin(client, mentor_id)


@router.get("/mentor/assignment-submissions/{submission_id}/attachments", response_model=list[SubmissionAttachment])
def list_submission_attachments_for_mentor(
    submission_id: str,
    _mentor: CurrentUser = Depends(require_role(Role.MENTOR)),
    mentor_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> list[SubmissionAttachment]:
    return assignment_service.list_submission_attachments_for_mentor(
        client, admin_client, submission_id, mentor_id
    )


@router.post("/mentor/assignment-submissions/{submission_id}/grade", response_model=AssignmentSubmission)
def grade_submission(
    submission_id: str,
    body: GradeAssignmentRequest,
    _mentor: CurrentUser = Depends(require_role(Role.MENTOR)),
    mentor_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> AssignmentSubmission:
    return assignment_service.grade_submission(client, submission_id, mentor_id, body)


# --- Student-facing (Part 8) ---


@router.get("/assignments/me", response_model=list[AssignmentDetail])
def list_my_assignments_student(
    _student: CurrentUser = Depends(require_role(Role.STUDENT)),
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> list[AssignmentDetail]:
    return assignment_service.list_assignments_for_student(client, student_id)


@router.get("/assignments/{assignment_id}", response_model=AssignmentDetail)
def get_assignment_for_student(
    assignment_id: str,
    _student: CurrentUser = Depends(require_role(Role.STUDENT)),
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> AssignmentDetail:
    return assignment_service.get_assignment_for_student(client, admin_client, assignment_id, student_id)


@router.get("/assignments/{assignment_id}/submission", response_model=AssignmentSubmission | None)
def get_my_submission(
    assignment_id: str,
    _student: CurrentUser = Depends(require_role(Role.STUDENT)),
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> AssignmentSubmission | None:
    return assignment_service.get_my_submission(client, assignment_id, student_id)


@router.post("/assignments/{assignment_id}/submissions", response_model=AssignmentSubmission, status_code=status.HTTP_201_CREATED)
def submit_assignment(
    assignment_id: str,
    _student: CurrentUser = Depends(require_role(Role.STUDENT)),
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> AssignmentSubmission:
    return assignment_service.submit_assignment(client, assignment_id, student_id)


@router.get("/assignments/submissions/{submission_id}/attachments", response_model=list[SubmissionAttachment])
def list_my_submission_attachments(
    submission_id: str,
    _student: CurrentUser = Depends(require_role(Role.STUDENT)),
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> list[SubmissionAttachment]:
    return assignment_service.list_submission_attachments_for_student(
        client, admin_client, submission_id, student_id
    )


@router.post(
    "/assignments/submissions/{submission_id}/attachments",
    response_model=SubmissionAttachment,
    status_code=status.HTTP_201_CREATED,
)
async def add_submission_attachment(
    submission_id: str,
    file: UploadFile = File(...),
    _student: CurrentUser = Depends(require_role(Role.STUDENT)),
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> SubmissionAttachment:
    contents = await file.read()
    return assignment_service.add_submission_attachment(
        client, admin_client, submission_id, student_id, contents, file.filename or "file", file.content_type
    )


@router.delete(
    "/assignments/submissions/{submission_id}/attachments/{attachment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_submission_attachment(
    submission_id: str,  # noqa: ARG001 — kept in the path for a readable REST shape; ownership is re-derived from the attachment row itself
    attachment_id: str,
    _student: CurrentUser = Depends(require_role(Role.STUDENT)),
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> None:
    assignment_service.delete_submission_attachment(client, admin_client, student_id, attachment_id)
