from app.models.assessment import (
    AnswerSubmission,
    Pathway,
    Question,
    QuestionOption,
    QuestionType,
)
from app.services.scoring_service import score_assessment


def _question(id_: str, **weights: float) -> Question:
    return Question(id=id_, text=f"Question {id_}", pathway_weights=weights)


def _mc_question(id_: str, **option_pathway: str) -> Question:
    """One option per `option_id=pathway` kwarg, each weighted 1.0 to its pathway."""
    options = [
        QuestionOption(id=option_id, label=option_id, pathway_weights={pathway: 1.0})
        for option_id, pathway in option_pathway.items()
    ]
    return Question(
        id=id_, text=f"Question {id_}", question_type=QuestionType.MULTIPLE_CHOICE, options=options
    )


def test_score_assessment_picks_clear_winner():
    questions = [
        _question("q1", smet=1.0),
        _question("q2", creative_art=1.0),
    ]
    answers = [
        AnswerSubmission(question_id="q1", response_value=5),
        AnswerSubmission(question_id="q2", response_value=1),
    ]

    scores, primary, secondary = score_assessment(questions, answers)

    assert primary == Pathway.SMET
    smet_score = next(s for s in scores if s.pathway == Pathway.SMET)
    creative_art_score = next(s for s in scores if s.pathway == Pathway.CREATIVE_ART)
    assert smet_score.percentage == 100.0
    assert creative_art_score.percentage == 20.0
    assert Pathway.CREATIVE_ART not in secondary


def test_score_assessment_handles_tie_deterministically():
    questions = [
        _question("q1", smet=1.0),
        _question("q2", creative_art=1.0),
    ]
    answers = [
        AnswerSubmission(question_id="q1", response_value=5),
        AnswerSubmission(question_id="q2", response_value=5),
    ]

    scores, primary, secondary = score_assessment(questions, answers)

    assert primary == Pathway.SMET  # first pathway in enum order wins a tie
    assert Pathway.CREATIVE_ART in secondary


def test_score_assessment_reports_secondary_strengths_within_threshold():
    questions = [
        _question("q1", smet=1.0),
        _question("q2", music_and_movement=1.0),
        _question("q3", creative_art=1.0),
    ]
    answers = [
        AnswerSubmission(question_id="q1", response_value=5),  # SMET 100%
        AnswerSubmission(question_id="q2", response_value=4.5),  # Music/Movement 90% -> within threshold
        AnswerSubmission(question_id="q3", response_value=1),  # Creative Art 20% -> not within threshold
    ]

    scores, primary, secondary = score_assessment(questions, answers)

    assert primary == Pathway.SMET
    assert secondary == [Pathway.MUSIC_AND_MOVEMENT]
    assert Pathway.CREATIVE_ART not in secondary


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


def test_score_assessment_scores_a_multiple_choice_only_attempt():
    questions = [
        _mc_question("q1", opt_smet="smet", opt_art="creative_art"),
        _mc_question("q2", opt_smet="smet", opt_art="creative_art"),
    ]
    answers = [
        AnswerSubmission(question_id="q1", selected_option_id="opt_smet"),
        AnswerSubmission(question_id="q2", selected_option_id="opt_smet"),
    ]

    scores, primary, _secondary = score_assessment(questions, answers)

    assert primary == Pathway.SMET
    smet_score = next(s for s in scores if s.pathway == Pathway.SMET)
    art_score = next(s for s in scores if s.pathway == Pathway.CREATIVE_ART)
    assert smet_score.percentage == 100.0
    assert art_score.percentage == 0.0


def test_score_assessment_mixes_likert_and_multiple_choice_questions():
    questions = [
        _question("q1", smet=1.0),
        _mc_question("q2", opt_smet="smet", opt_art="creative_art"),
    ]
    answers = [
        AnswerSubmission(question_id="q1", response_value=5),
        AnswerSubmission(question_id="q2", selected_option_id="opt_smet"),
    ]

    scores, primary, _secondary = score_assessment(questions, answers)

    assert primary == Pathway.SMET
    smet_score = next(s for s in scores if s.pathway == Pathway.SMET)
    assert smet_score.percentage == 100.0


def test_score_assessment_ignores_multiple_choice_answers_with_unknown_option():
    questions = [_mc_question("q1", opt_smet="smet", opt_art="creative_art")]
    answers = [AnswerSubmission(question_id="q1", selected_option_id="does-not-exist")]

    scores, primary, _secondary = score_assessment(questions, answers)

    assert all(score.percentage == 0.0 for score in scores)
    assert primary == Pathway.SMET  # first pathway in enum order wins when everything is 0
