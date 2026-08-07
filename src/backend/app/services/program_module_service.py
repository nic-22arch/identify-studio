from fastapi import HTTPException, status

from app.models.program_module import (
    Lesson,
    LessonRequest,
    LessonUpdateRequest,
    ProgramModule,
    ProgramModuleRequest,
)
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


def list_lessons(client: Client, module_id: str) -> list[Lesson]:
    response = (
        client.table("lessons")
        .select("*")
        .eq("module_id", module_id)
        .order("order_index")
        .execute()
    )
    return [Lesson(**row) for row in response.data]


def create_lesson(client: Client, module_id: str, body: LessonRequest) -> Lesson:
    response = (
        client.table("lessons")
        .insert(
            {
                "module_id": module_id,
                "title": body.title,
                "content_url": body.content_url,
                "order_index": body.order_index,
            }
        )
        .execute()
    )
    return Lesson(**response.data[0])


def update_lesson(client: Client, lesson_id: str, body: LessonUpdateRequest) -> Lesson:
    updates = {k: v for k, v in body.model_dump(exclude_none=True).items()}
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update.")
    response = client.table("lessons").update(updates).eq("id", lesson_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found.")
    return Lesson(**response.data[0])


def delete_lesson(client: Client, lesson_id: str) -> None:
    client.table("lessons").delete().eq("id", lesson_id).execute()
