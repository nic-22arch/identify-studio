from app.models.shs_assessment import (
    SHSAnswerSubmission,
    SHSQuestion,
    SHSTrack,
    SHSTrackScore,
)
from app.services.scoring_service import (
    ScorableQuestion,
    ScoredAnswer,
    ScoredOption,
    score_weighted,
)


def score_shs_assessment(
    questions: list[SHSQuestion], answers: list[SHSAnswerSubmission]
) -> tuple[list[SHSTrackScore], SHSTrack, list[SHSTrack]]:
    """Same placeholder weighted-scoring rubric as the core assessment (see ADR-004 /
    scoring_service.score_weighted), scored against the six SHS tracks instead of the
    four core pathways."""
    scorable = [
        ScorableQuestion(
            id=question.id,
            question_type=question.question_type.value,
            weights=question.track_weights,
            options=(
                [ScoredOption(id=option.id, weights=option.track_weights) for option in question.options]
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

    percentages, primary, secondary = score_weighted(scorable, scored_answers, SHSTrack)

    scores = [SHSTrackScore(track=track, percentage=percentages[track]) for track in SHSTrack]
    return scores, primary, secondary
