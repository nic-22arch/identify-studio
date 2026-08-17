from fastapi import APIRouter, Depends

from app.dependencies import get_supabase_client
from app.models.assessment import Pathway
from app.models.skill import SkillsDevelopmentResponse
from app.services import skill_service
from supabase import Client

router = APIRouter(prefix="/skills", tags=["skills"])


@router.get("/{pathway}", response_model=SkillsDevelopmentResponse)
def get_skills_for_pathway(
    pathway: Pathway,
    client: Client = Depends(get_supabase_client),
) -> SkillsDevelopmentResponse:
    return skill_service.get_skills_for_pathway(client, pathway)
