from fastapi import HTTPException, status

from app.models.parent import AssignedMentor, LinkedStudent, ParentLink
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


def list_all_links(client: Client) -> list[ParentLink]:
    response = client.table("parent_links").select("*").execute()
    return [ParentLink(**row) for row in response.data]


def update_link(client: Client, link_id: str, student_id: str) -> ParentLink:
    response = (
        client.table("parent_links")
        .update({"student_id": student_id})
        .eq("id", link_id)
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parent link not found.")
    return ParentLink(**response.data[0])


def delete_link(client: Client, link_id: str) -> None:
    client.table("parent_links").delete().eq("id", link_id).execute()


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


def get_assigned_mentor(
    client: Client, admin_client: Client, parent_id: str, student_id: str
) -> AssignedMentor:
    assert_parent_linked_to_student(client, parent_id, student_id)

    # mentor_links has no RLS allowlist entry for a linked parent (only the
    # mentor themselves or an admin can select), so this has to go through
    # the service-role client even though ownership was already verified above.
    link_response = (
        admin_client.table("mentor_links")
        .select("mentor_id")
        .eq("student_id", student_id)
        .execute()
    )
    if not link_response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This student doesn't have a mentor assigned yet.",
        )
    mentor_id = link_response.data[0]["mentor_id"]

    try:
        user_response = admin_client.auth.admin.get_user_by_id(mentor_id)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    metadata = user_response.user.user_metadata or {}
    return AssignedMentor(
        id=mentor_id, full_name=metadata.get("full_name"), email=user_response.user.email
    )
