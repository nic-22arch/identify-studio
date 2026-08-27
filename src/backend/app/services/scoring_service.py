from dataclasses import dataclass
from enum import Enum

from app.models.assessment import AnswerSubmission, Pathway, PathwayScore, Question

MAX_RESPONSE_VALUE = 5.0
SECONDARY_STRENGTH_THRESHOLD = 15.0


@dataclass
class ScoredOption[CategoryT: Enum]:
    id: str
    weights: dict[CategoryT, float]


@dataclass
class ScorableQuestion[CategoryT: Enum]:
    """Domain-agnostic view of a scoring question — the shape `score_weighted` needs,
    independent of which Pydantic model (Question, SHSQuestion, ...) it came from."""

    id: str
    question_type: str
    weights: dict[CategoryT, float]
    options: list[ScoredOption[CategoryT]] | None


@dataclass
class ScoredAnswer:
    question_id: str
    response_value: float | None
    selected_option_id: str | None


def score_weighted[CategoryT: Enum](
    questions: list[ScorableQuestion[CategoryT]],
    answers: list[ScoredAnswer],
    categories: type[CategoryT],
) -> tuple[dict[CategoryT, float], CategoryT, list[CategoryT]]:
    """Placeholder weighted-scoring rubric (see ADR-004) pending the client's real
    IDENTIFY Studio rules. Shared by the core Pathway scoring and the SHS Course
    Pathway scoring (#75) — same algorithm, different category enum, so this stays
    generic over `categories` rather than being duplicated per domain."""
    questions_by_id = {question.id: question for question in questions}
    raw_totals = dict.fromkeys(categories, 0.0)
    max_totals = dict.fromkeys(categories, 0.0)

    for answer in answers:
        question = questions_by_id.get(answer.question_id)
        if question is None:
            continue
        if question.question_type == "likert":
            _score_likert_answer(question, answer, raw_totals, max_totals)
        else:
            _score_multiple_choice_answer(question, answer, raw_totals, max_totals)

    percentages = {
        category: round(raw_totals[category] / max_totals[category] * 100, 1)
        if max_totals[category] > 0
        else 0.0
        for category in categories
    }

    primary = max(percentages, key=lambda category: percentages[category])
    secondary = [
        category
        for category in categories
        if category != primary
        and percentages[primary] - percentages[category] <= SECONDARY_STRENGTH_THRESHOLD
    ]

    return percentages, primary, secondary


def _score_likert_answer[CategoryT: Enum](
    question: ScorableQuestion[CategoryT],
    answer: ScoredAnswer,
    raw_totals: dict[CategoryT, float],
    max_totals: dict[CategoryT, float],
) -> None:
    if answer.response_value is None:
        return
    for category, weight in question.weights.items():
        raw_totals[category] += answer.response_value * weight
        max_totals[category] += MAX_RESPONSE_VALUE * weight


def _score_multiple_choice_answer[CategoryT: Enum](
    question: ScorableQuestion[CategoryT],
    answer: ScoredAnswer,
    raw_totals: dict[CategoryT, float],
    max_totals: dict[CategoryT, float],
) -> None:
    """Treats the chosen option like a max-intensity (5/5) Likert response for its weights, so MC
    and Likert questions stay on the same raw/max scale within one mixed-format attempt."""
    if not question.options:
        return
    selected = next((option for option in question.options if option.id == answer.selected_option_id), None)
    if selected is None:
        return
    categories_in_play = {category for option in question.options for category in option.weights}
    for category in categories_in_play:
        raw_totals[category] += MAX_RESPONSE_VALUE * selected.weights.get(category, 0.0)
        max_totals[category] += MAX_RESPONSE_VALUE * max(
            option.weights.get(category, 0.0) for option in question.options
        )


def score_assessment(
    questions: list[Question], answers: list[AnswerSubmission]
) -> tuple[list[PathwayScore], Pathway, list[Pathway]]:
    scorable = [
        ScorableQuestion(
            id=question.id,
            question_type=question.question_type.value,
            weights=question.pathway_weights,
            options=(
                [ScoredOption(id=option.id, weights=option.pathway_weights) for option in question.options]
                if question.options
                else None
            ),
        )
        for question in questions
    ]
    scored_answers = [
        ScoredAnswer(answer.question_id, answer.response_value, answer.selected_option_id)
        for answer in answers
    ]

    percentages, primary, secondary = score_weighted(scorable, scored_answers, Pathway)

    scores = [PathwayScore(pathway=pathway, percentage=percentages[pathway]) for pathway in Pathway]
    return scores, primary, secondary
