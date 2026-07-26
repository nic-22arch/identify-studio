from app.models.assessment import AnswerSubmission, Pathway, Question
from app.services.scoring_service import score_assessment


def _question(id_: str, **weights: float) -> Question:
    return Question(id=id_, text=f"Question {id_}", pathway_weights=weights)


def test_score_assessment_picks_clear_winner():
    questions = [
        _question("q1", smet=1.0),
        _question("q2", movement=1.0),
    ]
    answers = [
        AnswerSubmission(question_id="q1", response_value=5),
        AnswerSubmission(question_id="q2", response_value=1),
    ]

    scores, primary, secondary = score_assessment(questions, answers)

    assert primary == Pathway.SMET
    smet_score = next(s for s in scores if s.pathway == Pathway.SMET)
    movement_score = next(s for s in scores if s.pathway == Pathway.MOVEMENT)
    assert smet_score.percentage == 100.0
    assert movement_score.percentage == 20.0
    assert Pathway.MOVEMENT not in secondary


def test_score_assessment_handles_tie_deterministically():
    questions = [
        _question("q1", smet=1.0),
        _question("q2", movement=1.0),
    ]
    answers = [
        AnswerSubmission(question_id="q1", response_value=5),
        AnswerSubmission(question_id="q2", response_value=5),
    ]

    scores, primary, secondary = score_assessment(questions, answers)

    assert primary == Pathway.SMET  # first pathway in enum order wins a tie
    assert Pathway.MOVEMENT in secondary


def test_score_assessment_reports_secondary_strengths_within_threshold():
    questions = [
        _question("q1", smet=1.0),
        _question("q2", music_creative_arts=1.0),
        _question("q3", movement=1.0),
    ]
    answers = [
        AnswerSubmission(question_id="q1", response_value=5),  # SMET 100%
        AnswerSubmission(question_id="q2", response_value=4.5),  # Music 90% -> within threshold
        AnswerSubmission(question_id="q3", response_value=1),  # Movement 20% -> not within threshold
    ]

    scores, primary, secondary = score_assessment(questions, answers)

    assert primary == Pathway.SMET
    assert secondary == [Pathway.MUSIC_CREATIVE_ARTS]
    assert Pathway.MOVEMENT not in secondary


def test_score_assessment_ignores_answers_for_unknown_questions():
    questions = [_question("q1", smet=1.0)]
    answers = [
        AnswerSubmission(question_id="q1", response_value=5),
        AnswerSubmission(question_id="does-not-exist", response_value=5),
    ]

    scores, primary, _secondary = score_assessment(questions, answers)

    assert primary == Pathway.SMET
    smet_score = next(s for s in scores if s.pathway == Pathway.SMET)
    assert smet_score.percentage == 100.0
