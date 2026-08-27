from app.models.shs_assessment import (
    SHSAnswerSubmission,
    SHSQuestion,
    SHSQuestionOption,
    SHSQuestionType,
    SHSTrack,
)
from app.services.shs_scoring_service import score_shs_assessment


def _question(id_: str, **weights: float) -> SHSQuestion:
    return SHSQuestion(id=id_, text=f"Question {id_}", track_weights=weights)


def _mc_question(id_: str, **option_track: str) -> SHSQuestion:
    options = [
        SHSQuestionOption(id=option_id, label=option_id, track_weights={track: 1.0})
        for option_id, track in option_track.items()
    ]
    return SHSQuestion(
        id=id_, text=f"Question {id_}", question_type=SHSQuestionType.MULTIPLE_CHOICE, options=options
    )


def test_score_shs_assessment_picks_clear_winner():
    questions = [
        _question("q1", investigator=1.0),
        _question("q2", artist=1.0),
    ]
    answers = [
        SHSAnswerSubmission(question_id="q1", response_value=5),
        SHSAnswerSubmission(question_id="q2", response_value=1),
    ]

    scores, primary, secondary = score_shs_assessment(questions, answers)

    assert primary == SHSTrack.INVESTIGATOR
    investigator_score = next(s for s in scores if s.track == SHSTrack.INVESTIGATOR)
    artist_score = next(s for s in scores if s.track == SHSTrack.ARTIST)
    assert investigator_score.percentage == 100.0
    assert artist_score.percentage == 20.0
    assert SHSTrack.ARTIST not in secondary


def test_score_shs_assessment_scores_a_multiple_choice_only_attempt():
    questions = [
        _mc_question("q1", opt_investigator="investigator", opt_artist="artist"),
        _mc_question("q2", opt_investigator="investigator", opt_artist="artist"),
    ]
    answers = [
        SHSAnswerSubmission(question_id="q1", selected_option_id="opt_investigator"),
        SHSAnswerSubmission(question_id="q2", selected_option_id="opt_investigator"),
    ]

    scores, primary, _secondary = score_shs_assessment(questions, answers)

    assert primary == SHSTrack.INVESTIGATOR
    investigator_score = next(s for s in scores if s.track == SHSTrack.INVESTIGATOR)
    assert investigator_score.percentage == 100.0


def test_score_shs_assessment_covers_all_six_tracks():
    questions = [_question("q1", investigator=1.0)]
    answers = [SHSAnswerSubmission(question_id="q1", response_value=5)]

    scores, _primary, _secondary = score_shs_assessment(questions, answers)

    assert {score.track for score in scores} == set(SHSTrack)
