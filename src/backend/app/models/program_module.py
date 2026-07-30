from pydantic import BaseModel

from app.models.assessment import Pathway
from app.models.dashboard import ModuleType


class ProgramModuleRequest(BaseModel):
    pathway: Pathway | None = None
    module_name: str
    module_type: ModuleType


class ProgramModule(BaseModel):
    id: str
    pathway: Pathway | None = None
    module_name: str
    module_type: ModuleType


class LessonRequest(BaseModel):
    title: str
    content_url: str | None = None
    order_index: int = 0


class LessonUpdateRequest(BaseModel):
    title: str | None = None
    content_url: str | None = None
    order_index: int | None = None


class Lesson(BaseModel):
    id: str
    module_id: str
    title: str
    content_url: str | None = None
    order_index: int
