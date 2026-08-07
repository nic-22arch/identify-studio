from enum import StrEnum

from pydantic import BaseModel, Field


class Pathway(StrEnum):
    SMET = "smet"
    MUSIC_AND_MOVEMENT = "music_and_movement"
    ACADEMIA = "academia"
    CREATIVE_ART = "creative_art"


class Question(BaseModel):
    id: str
    text: str
    pathway_weights: dict[Pathway, float]


class QuestionRequest(BaseModel):
    text: str
    pathway_weights: dict[Pathway, float]


class QuestionUpdateRequest(BaseModel):
    text: str | None = None
    pathway_weights: dict[Pathway, float] | None = None


class AnswerSubmission(BaseModel):
    question_id: str
    response_value: float = Field(ge=1, le=5, description="Likert-scale response, 1-5")


class SubmitAnswersRequest(BaseModel):
    answers: list[AnswerSubmission]


class PathwayScore(BaseModel):
    pathway: Pathway
    percentage: float


class AssessmentResult(BaseModel):
    attempt_id: str
    scores: list[PathwayScore]
    primary_pathway: Pathway
    secondary_strengths: list[Pathway]


class SavedAnswer(BaseModel):
    question_id: str
    response_value: float


class CurrentAttempt(BaseModel):
    attempt_id: str
    started_at: str
    answers: list[SavedAnswer]
