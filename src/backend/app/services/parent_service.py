from fastapi import HTTPException, status

from app.models.parent import LinkedStudent
from supabase import Client


def create_link(client: Client, parent_id: str, student_id: str) -> dict:
    response = (
        client.table("parent_links")
        .insert({"parent_id": parent_id, "student_id": student_id})
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Could not create parent link."
        )
    return response.data[0]


def list_linked_students(client: Client, parent_id: str) -> list[LinkedStudent]:
    response = client.table("parent_links").select("*").eq("parent_id", parent_id).execute()
    return [
        LinkedStudent(student_id=row["student_id"], linked_at=str(row["created_at"]))
        for row in response.data
    ]


def assert_parent_linked_to_student(client: Client, parent_id: str, student_id: str) -> None:
    response = (
        client.table("parent_links")
        .select("id")
        .eq("parent_id", parent_id)
        .eq("student_id", student_id)
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This student is not linked to your account.",
        )
