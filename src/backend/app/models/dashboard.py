from enum import StrEnum

from pydantic import BaseModel

from app.models.assessment import AssessmentResult


class ModuleType(StrEnum):
    PATHWAY = "pathway"
    MANDATORY = "mandatory"


class ModuleStatus(StrEnum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class EnrollmentLesson(BaseModel):
    id: str
    enrollment_module_id: str
    lesson_id: str
    title: str
    status: ModuleStatus


class EnrollmentModule(BaseModel):
    id: str
    module_name: str
    module_type: ModuleType
    status: ModuleStatus
    lessons: list[EnrollmentLesson] = []


class Enrollment(BaseModel):
    id: str
    primary_pathway: str
    enrolled_at: str
    modules: list[EnrollmentModule]


class DashboardResponse(BaseModel):
    result: AssessmentResult
    enrollment: Enrollment
    progress_percentage: float


class ModuleStatusUpdate(BaseModel):
    status: ModuleStatus


class LessonStatusUpdate(BaseModel):
    status: ModuleStatus
