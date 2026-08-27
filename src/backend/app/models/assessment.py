from enum import StrEnum

from pydantic import BaseModel, Field, model_validator


class Pathway(StrEnum):
    SMET = "smet"
    MUSIC_AND_MOVEMENT = "music_and_movement"
    ACADEMIA = "academia"
    CREATIVE_ART = "creative_art"


class QuestionType(StrEnum):
    LIKERT = "likert"
    MULTIPLE_CHOICE = "multiple_choice"


class QuestionOption(BaseModel):
    id: str
    label: str
    pathway_weights: dict[Pathway, float]


class Question(BaseModel):
    id: str
    text: str
    question_type: QuestionType = QuestionType.LIKERT
    pathway_weights: dict[Pathway, float] = Field(default_factory=dict)
    options: list[QuestionOption] | None = None

    @model_validator(mode="after")
    def _check_type_specific_fields(self) -> "Question":
        if self.question_type == QuestionType.LIKERT and not self.pathway_weights:
            raise ValueError("Likert questions require pathway_weights.")
        if self.question_type == QuestionType.MULTIPLE_CHOICE and not self.options:
            raise ValueError("Multiple-choice questions require options.")
        return self


class QuestionRequest(BaseModel):
    text: str
    question_type: QuestionType = QuestionType.LIKERT
    pathway_weights: dict[Pathway, float] = Field(default_factory=dict)
    options: list[QuestionOption] | None = None


class QuestionUpdateRequest(BaseModel):
    text: str | None = None
    question_type: QuestionType | None = None
    pathway_weights: dict[Pathway, float] | None = None
    options: list[QuestionOption] | None = None


class QuestionImportRowError(BaseModel):
    row: int
    message: str


class QuestionImportResult(BaseModel):
    created: int
    errors: list[QuestionImportRowError]


class AnswerSubmission(BaseModel):
    question_id: str
    response_value: float | None = Field(
        default=None, ge=1, le=5, description="Likert-scale response, 1-5 (LIKERT questions only)"
    )
    selected_option_id: str | None = Field(
        default=None, description="Chosen option id (MULTIPLE_CHOICE questions only)"
    )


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


class AssessmentResultOverrideRequest(BaseModel):
    scores: dict[Pathway, float] | None = None
    primary_pathway: Pathway | None = None
    secondary_strengths: list[Pathway] | None = None


class SavedAnswer(BaseModel):
    question_id: str
    response_value: float | None = None
    selected_option_id: str | None = None


class CurrentAttempt(BaseModel):
    attempt_id: str
    started_at: str
    answers: list[SavedAnswer]
