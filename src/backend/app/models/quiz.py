from enum import StrEnum
from typing import Literal

from pydantic import BaseModel


class QuizQuestionOption(BaseModel):
    id: str
    label: str


class QuizQuestion(BaseModel):
    id: str
    prompt: str
    question_type: Literal["short_answer", "multiple_choice"]
    options: list[QuizQuestionOption] | None = None


class QuizRequest(BaseModel):
    lesson_id: str
    title: str
    instructions: str | None = None
    questions: list[QuizQuestion] = []
    max_attempts: int | None = None


class QuizUpdateRequest(BaseModel):
    title: str | None = None
    instructions: str | None = None
    questions: list[QuizQuestion] | None = None
    max_attempts: int | None = None


class Quiz(BaseModel):
    id: str
    lesson_id: str
    title: str
    instructions: str | None = None
    questions: list[QuizQuestion]
    max_attempts: int | None = None
    created_at: str


class SubmitQuizRequest(BaseModel):
    answers: dict[str, str]


class GradeSubmissionRequest(BaseModel):
    score: float
    feedback: str | None = None


class SubmissionStatus(StrEnum):
    SUBMITTED = "submitted"
    GRADED = "graded"


class QuizSubmission(BaseModel):
    id: str
    quiz_id: str
    student_id: str
    attempt_number: int
    answers: dict[str, str]
    status: SubmissionStatus
    score: float | None = None
    feedback: str | None = None
    graded_by: str | None = None
    submitted_at: str
    graded_at: str | None = None
