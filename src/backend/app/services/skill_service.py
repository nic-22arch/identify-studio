from fastapi import HTTPException, status

from app.models.assessment import Pathway
from app.models.skill import Skill, SkillRequest, SkillsDevelopmentResponse, SkillType
from supabase import Client


def _row_from(body: SkillRequest) -> dict:
    return {
        "pathway": body.pathway.value if body.pathway else None,
        "skill_type": body.skill_type.value if body.skill_type else None,
        "skill_name": body.skill_name,
        "order_index": body.order_index,
    }


def list_skills(client: Client) -> list[Skill]:
    response = client.table("skills").select("*").order("order_index").execute()
    return [Skill(**row) for row in response.data]


def create_skill(client: Client, body: SkillRequest) -> Skill:
    response = client.table("skills").insert(_row_from(body)).execute()
    return Skill(**response.data[0])


def update_skill(client: Client, skill_id: str, body: SkillRequest) -> Skill:
    response = client.table("skills").update(_row_from(body)).eq("id", skill_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found.")
    return Skill(**response.data[0])


def delete_skill(client: Client, skill_id: str) -> None:
    client.table("skills").delete().eq("id", skill_id).execute()


def get_skills_for_pathway(client: Client, pathway: Pathway) -> SkillsDevelopmentResponse:
    response = client.table("skills").select("*").order("order_index").execute()
    rows = [Skill(**row) for row in response.data]

    return SkillsDevelopmentResponse(
        core_skills=[row for row in rows if row.pathway is None],
        hard_skills=[row for row in rows if row.pathway == pathway and row.skill_type == SkillType.HARD],
        soft_skills=[row for row in rows if row.pathway == pathway and row.skill_type == SkillType.SOFT],
    )
