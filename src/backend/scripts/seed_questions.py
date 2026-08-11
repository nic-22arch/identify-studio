"""Seeds the 10 IDENTIFY Assessment onboarding questions into a real Supabase project.

Run once against a fresh `questions` table (after applying supabase/schema.sql):

    cd src/backend
    python -m scripts.seed_questions

Not idempotent — running it twice inserts the questions twice. If `questions` already has
rows, the script aborts; pass --force to seed anyway.

This content is a placeholder rubric (see docs/03-architecture.md ADR-004) pending the
client's real "IDENTIFY Studio" question set — it goes through the same admin-content
service functions as the admin CRUD endpoints, so it's easy to edit/replace via the API
afterward without touching this script again.
"""

import sys

from app.dependencies import get_supabase_admin_client
from app.models.assessment import Pathway, QuestionOption, QuestionType
from app.services import assessment_service

LIKERT_QUESTIONS: list[tuple[str, dict[Pathway, float]]] = [
    (
        "I enjoy figuring out how things work — experimenting, building, coding, or solving "
        "technical/logical problems.",
        {Pathway.SMET: 1.0},
    ),
    (
        "I feel most alive when I'm moving — dancing, playing an instrument, or being "
        "physically active in sports.",
        {Pathway.MUSIC_AND_MOVEMENT: 1.0},
    ),
    (
        "I love expressing myself visually or dramatically — through drawing, design, acting, "
        "or creative writing.",
        {Pathway.CREATIVE_ART: 1.0},
    ),
    (
        "I care about doing well in my studies and enjoy reading, researching, or debating "
        "ideas deeply.",
        {Pathway.ACADEMIA: 1.0},
    ),
    (
        "When I hit a difficult problem, I keep trying different approaches carefully until I "
        "work it out, rather than giving up or rushing.",
        {Pathway.SMET: 0.6, Pathway.ACADEMIA: 0.6},
    ),
    (
        "I feel most 'myself' when I'm performing, creating, or being physically expressive in "
        "front of others.",
        {Pathway.MUSIC_AND_MOVEMENT: 0.6, Pathway.CREATIVE_ART: 0.6},
    ),
]

MULTIPLE_CHOICE_QUESTIONS: list[tuple[str, list[tuple[str, Pathway]]]] = [
    (
        "If you had a free afternoon with no plans, what would you most want to do?",
        [
            ("Build, code, or take something apart to see how it works", Pathway.SMET),
            ("Dance, play an instrument, or play a sport", Pathway.MUSIC_AND_MOVEMENT),
            ("Draw, paint, act, or write a story", Pathway.CREATIVE_ART),
            ("Read a book or dive deep into a topic that interests me", Pathway.ACADEMIA),
        ],
    ),
    (
        "In a group project, what role do you naturally take on?",
        [
            ("The one who solves the technical or logistical problems", Pathway.SMET),
            ("The one who keeps everyone's energy and rhythm up", Pathway.MUSIC_AND_MOVEMENT),
            ("The one who makes it look, sound, or feel creative", Pathway.CREATIVE_ART),
            ("The one who researches and writes it up properly", Pathway.ACADEMIA),
        ],
    ),
    (
        "Which of these would you be proudest to show someone?",
        [
            ("A gadget, app, or experiment I built", Pathway.SMET),
            ("A sports achievement, a dance, or a song I performed", Pathway.MUSIC_AND_MOVEMENT),
            ("A painting, sculpture, film, or piece I created", Pathway.CREATIVE_ART),
            ("A top grade, essay, or debate I won", Pathway.ACADEMIA),
        ],
    ),
    (
        "After a long, stressful day, what helps you recharge most?",
        [
            ("Tinkering with or learning about something technical", Pathway.SMET),
            ("Moving my body, or listening to/making music", Pathway.MUSIC_AND_MOVEMENT),
            ("Drawing, journaling, or making something with my hands", Pathway.CREATIVE_ART),
            ("Reading quietly, or planning and reflecting", Pathway.ACADEMIA),
        ],
    ),
]


def _mc_options(choices: list[tuple[str, Pathway]]) -> list[QuestionOption]:
    return [
        QuestionOption(id=f"opt_{index}", label=label, pathway_weights={pathway: 1.0})
        for index, (label, pathway) in enumerate(choices)
    ]


def main() -> None:
    force = "--force" in sys.argv
    client = get_supabase_admin_client()

    existing = assessment_service.list_questions(client)
    if existing and not force:
        print(
            f"questions table already has {len(existing)} row(s) — aborting to avoid duplicates. "
            "Pass --force to seed anyway."
        )
        sys.exit(1)

    for text, weights in LIKERT_QUESTIONS:
        question = assessment_service.create_question(
            client, text, QuestionType.LIKERT, weights, None
        )
        print(f"created likert question {question.id}: {text[:60]}...")

    for text, choices in MULTIPLE_CHOICE_QUESTIONS:
        question = assessment_service.create_question(
            client, text, QuestionType.MULTIPLE_CHOICE, {}, _mc_options(choices)
        )
        print(f"created multiple_choice question {question.id}: {text[:60]}...")

    print(f"seeded {len(LIKERT_QUESTIONS) + len(MULTIPLE_CHOICE_QUESTIONS)} questions.")


if __name__ == "__main__":
    main()
