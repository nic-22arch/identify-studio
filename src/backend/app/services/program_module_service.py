from fastapi import HTTPException, status

from app.models.program_module import ProgramModule, ProgramModuleRequest
from supabase import Client


def _row_from(body: ProgramModuleRequest) -> dict:
    return {
        "pathway": body.pathway.value if body.pathway else None,
        "module_name": body.module_name,
        "module_type": body.module_type.value,
    }


def list_program_modules(client: Client) -> list[ProgramModule]:
    response = client.table("program_modules").select("*").execute()
    return [ProgramModule(**row) for row in response.data]


def create_program_module(client: Client, body: ProgramModuleRequest) -> ProgramModule:
    response = client.table("program_modules").insert(_row_from(body)).execute()
    return ProgramModule(**response.data[0])


def update_program_module(client: Client, module_id: str, body: ProgramModuleRequest) -> ProgramModule:
    response = client.table("program_modules").update(_row_from(body)).eq("id", module_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Program module not found.")
    return ProgramModule(**response.data[0])


def delete_program_module(client: Client, module_id: str) -> None:
    client.table("program_modules").delete().eq("id", module_id).execute()
