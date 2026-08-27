"""Seeds the 10 SHS Course Pathway questions into a real Supabase project (#75).

Run once against a fresh `shs_questions` table (after applying supabase/schema.sql or the
20260825150000_add_shs_assessment.sql migration):

    cd src/backend
    python -m scripts.seed_shs_questions

Not idempotent — running it twice inserts the questions twice. If `shs_questions` already
has rows, the script aborts; pass --force to seed anyway.

Content and track_weights are the client-confirmed question set, trimmed from their original
30-question draft down to the ones that each test something distinct (see PR description).
Weights are a placeholder mapping (one obvious primary track per item, see ADR-004's posture)
pending client sign-off on the scoring formula itself — easy to adjust afterward via
PATCH /admin/shs-questions/{id}.
"""

import sys

from app.dependencies import get_supabase_admin_client
from app.models.shs_assessment import SHSQuestionOption, SHSQuestionType, SHSTrack
from app.services import shs_assessment_service

LIKERT_QUESTIONS: list[tuple[str, dict[SHSTrack, float]]] = [
    (
        "I enjoy practical activities where I can use my hands to create or accomplish "
        "something.",
        {SHSTrack.BUILDER: 0.6, SHSTrack.PRACTICAL_CREATOR: 0.6},
    ),
    (
        "I enjoy learning about food, nutrition, clothing, textiles, home management or "
        "hospitality.",
        {SHSTrack.PRACTICAL_CREATOR: 1.0},
    ),
    (
        "I enjoy expressing my ideas through writing, speaking, discussion or debate.",
        {SHSTrack.THINKER: 1.0},
    ),
    (
        "I enjoy expressing my ideas through drawing, design, colour, images or other visual "
        "forms.",
        {SHSTrack.ARTIST: 1.0},
    ),
]

# Each choice list is in A-F order, matching the six SHS tracks.
_TRACK_ORDER = [
    SHSTrack.INVESTIGATOR,
    SHSTrack.THINKER,
    SHSTrack.ENTREPRENEUR,
    SHSTrack.BUILDER,
    SHSTrack.PRACTICAL_CREATOR,
    SHSTrack.ARTIST,
]

MULTIPLE_CHOICE_QUESTIONS: list[tuple[str, list[str]]] = [
    (
        "You have a completely free afternoon. What would you rather do?",
        [
            "Solve puzzles, investigate something, or conduct an experiment",
            "Read, debate, or discuss an interesting social issue",
            "Plan a small business idea and see whether it could make money",
            "Build, repair, or make something with your hands",
            "Cook, bake, sew, decorate, or make something useful for the home",
            "Draw, paint, design, photograph, or create something artistic",
        ],
    ),
    (
        "You are given a problem you've never seen before. What do you naturally do?",
        [
            "Break it down logically and look for patterns",
            "Research different perspectives and information",
            "Think about resources, costs and possible opportunities",
            "Try different practical solutions",
            "Think about how the solution would work in everyday life",
            "Think of a creative or unusual approach",
        ],
    ),
    (
        "Which type of information do you enjoy working with most?",
        [
            "Numbers, graphs and scientific data",
            "Words, historical information and people's opinions",
            "Money, prices and business records",
            "Measurements, diagrams and technical instructions",
            "Recipes, measurements, materials and practical instructions",
            "Images, colours, shapes and designs",
        ],
    ),
    (
        "Which type of task would you rather receive?",
        [
            "Calculate and interpret data from an experiment",
            "Write an essay about an important issue",
            "Prepare a financial plan",
            "Follow a technical drawing to construct something",
            "Follow a recipe or textile pattern to create something",
            "Create an original visual concept without being given a fixed design",
        ],
    ),
    (
        "Which statement sounds most like you?",
        [
            "I want to understand how things work.",
            "I want to understand people and society.",
            "I want to create opportunities and manage resources.",
            "I want to build, fix and make things work.",
            "I want to create useful things that improve everyday life.",
            "I want to create things that express ideas and emotions.",
        ],
    ),
    (
        "If you could spend an entire school term doing only ONE of these projects, which "
        "would you choose?",
        [
            "The Investigator — Investigate a scientific question, collect data and present "
            "your findings.",
            "The Thinker — Research a social issue, debate different viewpoints and write a "
            "detailed report.",
            "The Entrepreneur — Create a product, develop a business plan, manage money and "
            "try to make a profit.",
            "The Builder — Design, build, repair or improve a useful physical object.",
            "The Practical Creator — Plan meals, explore nutrition, create clothing/textile "
            "products and solve practical household problems.",
            "The Artist — Develop an original visual concept and turn it into artwork, "
            "design or a creative project.",
        ],
    ),
]


def _mc_options(choices: list[str]) -> list[SHSQuestionOption]:
    return [
        SHSQuestionOption(id=f"opt_{index}", label=label, track_weights={track: 1.0})
        for index, (label, track) in enumerate(zip(choices, _TRACK_ORDER, strict=True))
    ]


def main() -> None:
    force = "--force" in sys.argv
    client = get_supabase_admin_client()

    existing = shs_assessment_service.list_questions(client)
    if existing and not force:
        print(
            f"shs_questions table already has {len(existing)} row(s) — aborting to avoid "
            "duplicates. Pass --force to seed anyway."
        )
        sys.exit(1)

    for text, weights in LIKERT_QUESTIONS:
        question = shs_assessment_service.create_question(
            client, text, SHSQuestionType.LIKERT, weights, None
        )
        print(f"created likert question {question.id}: {text[:60]}...")

    for text, choices in MULTIPLE_CHOICE_QUESTIONS:
        question = shs_assessment_service.create_question(
            client, text, SHSQuestionType.MULTIPLE_CHOICE, {}, _mc_options(choices)
        )
        print(f"created multiple_choice question {question.id}: {text[:60]}...")

    print(f"seeded {len(LIKERT_QUESTIONS) + len(MULTIPLE_CHOICE_QUESTIONS)} SHS questions.")


if __name__ == "__main__":
    main()
