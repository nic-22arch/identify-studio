from enum import StrEnum

from pydantic import BaseModel, Field, model_validator


class SHSTrack(StrEnum):
    """The six SHS elective programmes a student can be recommended into (#75)."""

    INVESTIGATOR = "investigator"
    THINKER = "thinker"
    ENTREPRENEUR = "entrepreneur"
    BUILDER = "builder"
    PRACTICAL_CREATOR = "practical_creator"
    ARTIST = "artist"


class SHSQuestionType(StrEnum):
    LIKERT = "likert"
    MULTIPLE_CHOICE = "multiple_choice"


class SHSQuestionOption(BaseModel):
    id: str
    label: str
    track_weights: dict[SHSTrack, float]


class SHSQuestion(BaseModel):
    id: str
    text: str
    question_type: SHSQuestionType = SHSQuestionType.LIKERT
    track_weights: dict[SHSTrack, float] = Field(default_factory=dict)
    options: list[SHSQuestionOption] | None = None

    @model_validator(mode="after")
    def _check_type_specific_fields(self) -> "SHSQuestion":
        if self.question_type == SHSQuestionType.LIKERT and not self.track_weights:
            raise ValueError("Likert questions require track_weights.")
        if self.question_type == SHSQuestionType.MULTIPLE_CHOICE and not self.options:
            raise ValueError("Multiple-choice questions require options.")
        return self


class SHSQuestionRequest(BaseModel):
    text: str
    question_type: SHSQuestionType = SHSQuestionType.LIKERT
    track_weights: dict[SHSTrack, float] = Field(default_factory=dict)
    options: list[SHSQuestionOption] | None = None


class SHSQuestionUpdateRequest(BaseModel):
    text: str | None = None
    question_type: SHSQuestionType | None = None
    track_weights: dict[SHSTrack, float] | None = None
    options: list[SHSQuestionOption] | None = None


class SHSAnswerSubmission(BaseModel):
    question_id: str
    response_value: float | None = Field(
        default=None, ge=1, le=5, description="Likert-scale response, 1-5 (LIKERT questions only)"
    )
    selected_option_id: str | None = Field(
        default=None, description="Chosen option id (MULTIPLE_CHOICE questions only)"
    )


class SHSSubmitAnswersRequest(BaseModel):
    answers: list[SHSAnswerSubmission]


class SHSTrackScore(BaseModel):
    track: SHSTrack
    percentage: float


class SHSAssessmentResult(BaseModel):
    attempt_id: str
    scores: list[SHSTrackScore]
    primary_track: SHSTrack
    secondary_strengths: list[SHSTrack]


class SHSSavedAnswer(BaseModel):
    question_id: str
    response_value: float | None = None
    selected_option_id: str | None = None


class SHSCurrentAttempt(BaseModel):
    attempt_id: str
    started_at: str
    answers: list[SHSSavedAnswer]
