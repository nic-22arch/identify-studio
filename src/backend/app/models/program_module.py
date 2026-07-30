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
