"""Seeds the Skills Development catalog (core skills + per-pathway hard/soft skills)
into a real Supabase project.

Run once against a fresh `skills` table (after applying supabase/schema.sql):

    cd src/backend
    python -m scripts.seed_skills

Not idempotent — running it twice inserts the skills twice. If `skills` already has
rows, the script aborts; pass --force to seed anyway.

Content status: CORE_SKILLS and the `smet` / `music_and_movement` pathway lists below
are real client-supplied content (client outline, Aug 2026 — "STEM"/"Music" examples;
`music_and_movement` is the closest match to the client's "Music" pathway in the coded
Pathway enum, see docs/03-architecture.md ADR-005 for the unresolved pathway-naming
question). The `academia` and `creative_art` lists are Richmond's placeholder guesses,
pending the client's real skills mapping for those two pathways (same placeholder
convention as the ADR-004 scoring rubric). All of it goes through the same
admin-content service functions as the admin CRUD endpoints, so it's easy to
edit/replace via the API afterward without touching this script again.
"""

import sys

from app.dependencies import get_supabase_admin_client
from app.models.assessment import Pathway
from app.models.skill import SkillRequest, SkillType
from app.services import skill_service

CORE_SKILLS: list[str] = [
    "Public Speaking",
    "Professional Ethics",
    "Communication",
    "Teamwork",
    "Critical Thinking",
]

PATHWAY_SKILLS: dict[Pathway, dict[SkillType, list[str]]] = {
    Pathway.SMET: {
        SkillType.HARD: ["Coding", "Data analysis", "Scientific research"],
        SkillType.SOFT: ["Problem-solving", "Collaboration", "Communication"],
    },
    Pathway.MUSIC_AND_MOVEMENT: {
        SkillType.HARD: ["Music theory", "Performance", "Music technology"],
        SkillType.SOFT: ["Creativity", "Collaboration", "Confidence", "Stage communication"],
    },
    # Placeholder — not client-confirmed. Swap via the admin skills API once real content exists.
    Pathway.ACADEMIA: {
        SkillType.HARD: ["Research methods", "Academic writing", "Study skills"],
        SkillType.SOFT: ["Discipline", "Time management", "Communication"],
    },
    # Placeholder — not client-confirmed. Swap via the admin skills API once real content exists.
    Pathway.CREATIVE_ART: {
        SkillType.HARD: ["Design fundamentals", "Visual storytelling", "Craft techniques"],
        SkillType.SOFT: ["Creativity", "Self-expression", "Collaboration"],
    },
}


def main() -> None:
    force = "--force" in sys.argv
    client = get_supabase_admin_client()

    existing = skill_service.list_skills(client)
    if existing and not force:
        print(
            f"skills table already has {len(existing)} row(s) — aborting to avoid duplicates. "
            "Pass --force to seed anyway."
        )
        sys.exit(1)

    count = 0
    for order_index, name in enumerate(CORE_SKILLS):
        skill = skill_service.create_skill(
            client, SkillRequest(skill_name=name, order_index=order_index)
        )
        print(f"created core skill {skill.id}: {name}")
        count += 1

    for pathway, by_type in PATHWAY_SKILLS.items():
        for skill_type, names in by_type.items():
            for order_index, name in enumerate(names):
                skill = skill_service.create_skill(
                    client,
                    SkillRequest(
                        pathway=pathway, skill_type=skill_type, skill_name=name, order_index=order_index
                    ),
                )
                print(f"created {pathway.value}/{skill_type.value} skill {skill.id}: {name}")
                count += 1

    print(f"seeded {count} skills.")


if __name__ == "__main__":
    main()
