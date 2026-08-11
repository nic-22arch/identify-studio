from app.models.assessment import (
    AnswerSubmission,
    Pathway,
    PathwayScore,
    Question,
    QuestionType,
)

MAX_RESPONSE_VALUE = 5.0
SECONDARY_STRENGTH_THRESHOLD = 15.0


def score_assessment(
    questions: list[Question], answers: list[AnswerSubmission]
) -> tuple[list[PathwayScore], Pathway, list[Pathway]]:
    """Placeholder weighted-scoring rubric (see ADR-004) pending the client's real IDENTIFY Studio rules."""
    questions_by_id = {question.id: question for question in questions}
    raw_totals = dict.fromkeys(Pathway, 0.0)
    max_totals = dict.fromkeys(Pathway, 0.0)

    for answer in answers:
        question = questions_by_id.get(answer.question_id)
        if question is None:
            continue
        if question.question_type == QuestionType.LIKERT:
            _score_likert_answer(question, answer, raw_totals, max_totals)
        else:
            _score_multiple_choice_answer(question, answer, raw_totals, max_totals)

    scores = [
        PathwayScore(
            pathway=pathway,
            percentage=round(raw_totals[pathway] / max_totals[pathway] * 100, 1)
            if max_totals[pathway] > 0
            else 0.0,
        )
        for pathway in Pathway
    ]

    primary = max(scores, key=lambda score: score.percentage)
    secondary = [
        score.pathway
        for score in scores
        if score.pathway != primary.pathway
        and primary.percentage - score.percentage <= SECONDARY_STRENGTH_THRESHOLD
    ]

    return scores, primary.pathway, secondary


def _score_likert_answer(
    question: Question,
    answer: AnswerSubmission,
    raw_totals: dict[Pathway, float],
    max_totals: dict[Pathway, float],
) -> None:
    if answer.response_value is None:
        return
    for pathway, weight in question.pathway_weights.items():
        raw_totals[pathway] += answer.response_value * weight
        max_totals[pathway] += MAX_RESPONSE_VALUE * weight


def _score_multiple_choice_answer(
    question: Question,
    answer: AnswerSubmission,
    raw_totals: dict[Pathway, float],
    max_totals: dict[Pathway, float],
) -> None:
    """Treats the chosen option like a max-intensity (5/5) Likert response for its weights, so MC
    and Likert questions stay on the same raw/max scale within one mixed-format attempt."""
    if not question.options:
        return
    selected = next(
        (option for option in question.options if option.id == answer.selected_option_id), None
    )
    if selected is None:
        return
    pathways_in_play = {pathway for option in question.options for pathway in option.pathway_weights}
    for pathway in pathways_in_play:
        raw_totals[pathway] += MAX_RESPONSE_VALUE * selected.pathway_weights.get(pathway, 0.0)
        max_totals[pathway] += MAX_RESPONSE_VALUE * max(
            option.pathway_weights.get(pathway, 0.0) for option in question.options
        )
