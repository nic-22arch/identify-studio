from enum import StrEnum

from pydantic import BaseModel, model_validator

from app.models.assessment import Pathway


class SkillType(StrEnum):
    HARD = "hard"
    SOFT = "soft"


class SkillRequest(BaseModel):
    pathway: Pathway | None = None
    skill_type: SkillType | None = None
    skill_name: str
    order_index: int = 0

    @model_validator(mode="after")
    def _check_pathway_and_type_are_paired(self) -> "SkillRequest":
        if (self.pathway is None) != (self.skill_type is None):
            raise ValueError("pathway and skill_type must be both set (pathway skill) or both omitted (core skill).")
        return self


class Skill(BaseModel):
    id: str
    pathway: Pathway | None = None
    skill_type: SkillType | None = None
    skill_name: str
    order_index: int


class SkillsDevelopmentResponse(BaseModel):
    core_skills: list[Skill]
    hard_skills: list[Skill]
    soft_skills: list[Skill]
