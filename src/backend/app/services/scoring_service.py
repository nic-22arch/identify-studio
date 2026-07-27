from app.models.assessment import AnswerSubmission, Pathway, PathwayScore, Question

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
        for pathway, weight in question.pathway_weights.items():
            raw_totals[pathway] += answer.response_value * weight
            max_totals[pathway] += MAX_RESPONSE_VALUE * weight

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
