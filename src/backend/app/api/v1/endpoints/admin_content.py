from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.dependencies import (
    CurrentUser,
    get_supabase_admin_client,
    get_supabase_client,
    require_role,
)
from app.models.assessment import (
    AssessmentResult,
    AssessmentResultOverrideRequest,
    Question,
    QuestionImportResult,
    QuestionImportRowError,
    QuestionRequest,
    QuestionUpdateRequest,
)
from app.models.auth import Role
from app.models.dashboard import DashboardResponse
from app.models.mentor import (
    CreateSessionRequest,
    MentorLink,
    MentorLinkRequest,
    MentorLinkUpdateRequest,
    MentorSession,
    SessionNote,
    UpdateSessionRequest,
)
from app.models.notification import SessionReminderJobResult
from app.models.program_module import (
    Lesson,
    LessonRequest,
    LessonUpdateRequest,
    ProgramModule,
    ProgramModuleRequest,
)
from app.models.quiz import Quiz, QuizExpiryJobResult, QuizRequest, QuizUpdateRequest
from app.models.shs_assessment import (
    SHSQuestion,
    SHSQuestionRequest,
    SHSQuestionUpdateRequest,
)
from app.models.skill import Skill, SkillRequest
from app.services import (
    assessment_service,
    dashboard_service,
    mentor_service,
    notification_service,
    program_module_service,
    question_import_service,
    quiz_service,
    shs_assessment_service,
    skill_service,
)
from supabase import Client

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/mentor-links", status_code=status.HTTP_201_CREATED)
def create_mentor_link(
    body: MentorLinkRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> dict:
    return mentor_service.create_link(client, body.mentor_id, body.student_id)


@router.get("/mentor-links", response_model=list[MentorLink])
def list_mentor_links(
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> list[MentorLink]:
    return mentor_service.list_all_links(client)


@router.patch("/mentor-links/{link_id}", response_model=MentorLink)
def update_mentor_link(
    link_id: str,
    body: MentorLinkUpdateRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> MentorLink:
    return mentor_service.update_link(client, link_id, body.student_id)


@router.delete("/mentor-links/{link_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_mentor_link(
    link_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> None:
    mentor_service.delete_link(client, link_id)


@router.post("/sessions", response_model=MentorSession, status_code=status.HTTP_201_CREATED)
def create_session(
    body: CreateSessionRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> MentorSession:
    return mentor_service.create_session(client, body)


@router.patch("/sessions/{session_id}", response_model=MentorSession)
def update_session(
    session_id: str,
    body: UpdateSessionRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> MentorSession:
    return mentor_service.update_session(client, session_id, body)


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_session(
    session_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> None:
    mentor_service.cancel_session(client, session_id)


@router.get("/sessions/{session_id}/notes", response_model=list[SessionNote])
def list_session_notes(
    session_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> list[SessionNote]:
    return mentor_service.list_notes_for_session_admin(client, session_id)


@router.get("/students/{student_id}/dashboard", response_model=DashboardResponse)
def view_student_dashboard(
    student_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> DashboardResponse:
    """No ownership check — admin can view any student's dashboard, unlike the
    parent/mentor routes which wrap this same service call after their own
    link check."""
    return dashboard_service.get_dashboard(client, student_id)


@router.patch("/assessment-results/{attempt_id}", response_model=AssessmentResult)
def override_assessment_result(
    attempt_id: str,
    body: AssessmentResultOverrideRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> AssessmentResult:
    return assessment_service.override_result(client, attempt_id, body)


@router.post("/questions", response_model=Question, status_code=status.HTTP_201_CREATED)
def create_question(
    body: QuestionRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> Question:
    return assessment_service.create_question(
        client, body.text, body.question_type, body.pathway_weights, body.options
    )


@router.post(
    "/questions/import", response_model=QuestionImportResult, status_code=status.HTTP_201_CREATED
)
async def import_questions(
    file: UploadFile = File(...),
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> QuestionImportResult:
    contents = await file.read()
    try:
        result = question_import_service.import_questions_from_docx(client, contents)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return QuestionImportResult(
        created=result.created,
        errors=[QuestionImportRowError(row=e.row, message=e.message) for e in result.errors],
    )


@router.patch("/questions/{question_id}", response_model=Question)
def update_question(
    question_id: str,
    body: QuestionUpdateRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> Question:
    return assessment_service.update_question(
        client, question_id, body.text, body.question_type, body.pathway_weights, body.options
    )


@router.post("/shs-questions", response_model=SHSQuestion, status_code=status.HTTP_201_CREATED)
def create_shs_question(
    body: SHSQuestionRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> SHSQuestion:
    return shs_assessment_service.create_question(
        client, body.text, body.question_type, body.track_weights, body.options
    )


@router.patch("/shs-questions/{question_id}", response_model=SHSQuestion)
def update_shs_question(
    question_id: str,
    body: SHSQuestionUpdateRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> SHSQuestion:
    return shs_assessment_service.update_question(
        client, question_id, body.text, body.question_type, body.track_weights, body.options
    )


@router.get("/program-modules", response_model=list[ProgramModule])
def list_program_modules(
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> list[ProgramModule]:
    return program_module_service.list_program_modules(client)


@router.post("/program-modules", response_model=ProgramModule, status_code=status.HTTP_201_CREATED)
def create_program_module(
    body: ProgramModuleRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> ProgramModule:
    return program_module_service.create_program_module(client, body)


@router.patch("/program-modules/{module_id}", response_model=ProgramModule)
def update_program_module(
    module_id: str,
    body: ProgramModuleRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> ProgramModule:
    return program_module_service.update_program_module(client, module_id, body)


@router.delete("/program-modules/{module_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_program_module(
    module_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> None:
    program_module_service.delete_program_module(client, module_id)


@router.get("/program-modules/{module_id}/lessons", response_model=list[Lesson])
def list_lessons(
    module_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> list[Lesson]:
    return program_module_service.list_lessons(client, module_id)


@router.post(
    "/program-modules/{module_id}/lessons",
    response_model=Lesson,
    status_code=status.HTTP_201_CREATED,
)
def create_lesson(
    module_id: str,
    body: LessonRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> Lesson:
    return program_module_service.create_lesson(client, module_id, body)


@router.patch("/lessons/{lesson_id}", response_model=Lesson)
def update_lesson(
    lesson_id: str,
    body: LessonUpdateRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> Lesson:
    return program_module_service.update_lesson(client, lesson_id, body)


@router.delete("/lessons/{lesson_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lesson(
    lesson_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> None:
    program_module_service.delete_lesson(client, lesson_id)


@router.get("/skills", response_model=list[Skill])
def list_skills(
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> list[Skill]:
    return skill_service.list_skills(client)


@router.post("/skills", response_model=Skill, status_code=status.HTTP_201_CREATED)
def create_skill(
    body: SkillRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> Skill:
    return skill_service.create_skill(client, body)


@router.patch("/skills/{skill_id}", response_model=Skill)
def update_skill(
    skill_id: str,
    body: SkillRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> Skill:
    return skill_service.update_skill(client, skill_id, body)


@router.delete("/skills/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_skill(
    skill_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> None:
    skill_service.delete_skill(client, skill_id)


@router.get("/quizzes", response_model=list[Quiz])
def list_quizzes(
    lesson_id: str | None = None,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> list[Quiz]:
    return quiz_service.list_quizzes(client, lesson_id)


@router.post("/quizzes", response_model=Quiz, status_code=status.HTTP_201_CREATED)
def create_quiz(
    body: QuizRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> Quiz:
    return quiz_service.create_quiz(client, body)


@router.patch("/quizzes/{quiz_id}", response_model=Quiz)
def update_quiz(
    quiz_id: str,
    body: QuizUpdateRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> Quiz:
    return quiz_service.update_quiz(client, quiz_id, body)


@router.delete("/quizzes/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_quiz(
    quiz_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> None:
    quiz_service.delete_quiz(client, quiz_id)


@router.post("/jobs/session-reminders", response_model=SessionReminderJobResult)
def run_session_reminder_job(
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> SessionReminderJobResult:
    """Meant to be hit periodically by an external scheduler (e.g. Vercel Cron)
    rather than a user — see ADR-012. Idempotent: a session is only reminded once."""
    reminders_sent = notification_service.send_upcoming_session_reminders(admin_client)
    return SessionReminderJobResult(reminders_sent=reminders_sent)


@router.post("/jobs/quiz-expiry", response_model=QuizExpiryJobResult)
def run_quiz_expiry_job(
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> QuizExpiryJobResult:
    """Same shape as the session-reminder job above — meant for an external
    scheduler, not wired up automatically in this deployment (ADR-012/ADR-017).
    Marks past-deadline in-progress quiz attempts as expired; never invents
    answers the server was never sent."""
    expired = quiz_service.expire_abandoned_attempts(admin_client)
    return QuizExpiryJobResult(expired=expired)
