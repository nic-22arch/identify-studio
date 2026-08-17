-- Skills Development content (client request, Aug 2026). Core skills are
-- pathway-agnostic (pathway = null, skill_type = null); pathway skills are
-- split into hard/soft per the client's framing. Admin-editable, same pattern
-- as program_modules/lessons (ADR-010).

create table if not exists skills (
    id uuid primary key default gen_random_uuid(),
    pathway text, -- null for core (pathway-agnostic) skills
    skill_type text check (skill_type in ('hard', 'soft')), -- null for core skills
    skill_name text not null,
    order_index int not null default 0,
    constraint skills_pathway_requires_type check (
        (pathway is null and skill_type is null) or (pathway is not null and skill_type is not null)
    )
);
