from fastapi import HTTPException, status

from app.models.dashboard import (
    DashboardResponse,
    Enrollment,
    EnrollmentLesson,
    EnrollmentModule,
    ModuleStatus,
)
from app.services import assessment_service
from supabase import Client


def calculate_progress(modules: list[EnrollmentModule]) -> float:
    if not modules:
        return 0.0
    completed = sum(1 for module in modules if module.status == ModuleStatus.COMPLETED)
    return round(completed / len(modules) * 100, 1)


def update_module_status(
    client: Client,
    student_id: str,
    enrollment_module_id: str,
    new_status: ModuleStatus,
) -> EnrollmentModule:
    module_response = (
        client.table("enrollment_modules").select("*").eq("id", enrollment_module_id).execute()
    )
    if not module_response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found.")

    enrollment_response = (
        client.table("enrollments")
        .select("student_id")
        .eq("id", module_response.data[0]["enrollment_id"])
        .execute()
    )
    if not enrollment_response.data or enrollment_response.data[0]["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your module.")

    updated = (
        client.table("enrollment_modules")
        .update({"status": new_status.value})
        .eq("id", enrollment_module_id)
        .execute()
    )
    return EnrollmentModule(**updated.data[0])


def update_lesson_status(
    client: Client,
    student_id: str,
    enrollment_lesson_id: str,
    new_status: ModuleStatus,
) -> EnrollmentLesson:
    lesson_response = (
        client.table("enrollment_lessons").select("*").eq("id", enrollment_lesson_id).execute()
    )
    if not lesson_response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found.")

    enrollment_module_id = lesson_response.data[0]["enrollment_module_id"]
    module_response = (
        client.table("enrollment_modules")
        .select("enrollment_id")
        .eq("id", enrollment_module_id)
        .execute()
    )
    enrollment_response = (
        client.table("enrollments")
        .select("student_id")
        .eq("id", module_response.data[0]["enrollment_id"])
        .execute()
    )
    if not enrollment_response.data or enrollment_response.data[0]["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your lesson.")

    updated = (
        client.table("enrollment_lessons")
        .update({"status": new_status.value})
        .eq("id", enrollment_lesson_id)
        .execute()
    )
    return EnrollmentLesson(**updated.data[0])


def get_dashboard(client: Client, student_id: str) -> DashboardResponse:
    attempt_response = (
        client.table("assessment_attempts")
        .select("*")
        .eq("student_id", student_id)
        .eq("status", "completed")
        .order("completed_at", desc=True)
        .limit(1)
        .execute()
    )
    if not attempt_response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No completed assessment found for this student.",
        )
    attempt_id = attempt_response.data[0]["id"]
    result = assessment_service.get_result(client, attempt_id)

    enrollment_response = client.table("enrollments").select("*").eq("attempt_id", attempt_id).execute()
    if not enrollment_response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No enrollment found for this assessment.",
        )
    enrollment_row = enrollment_response.data[0]

    modules_response = (
        client.table("enrollment_modules")
        .select("*")
        .eq("enrollment_id", enrollment_row["id"])
        .execute()
    )
    module_ids = [row["id"] for row in modules_response.data]
    lessons_by_module: dict[str, list[EnrollmentLesson]] = {}
    if module_ids:
        lessons_response = (
            client.table("enrollment_lessons")
            .select("*")
            .in_("enrollment_module_id", module_ids)
            .execute()
        )
        for row in lessons_response.data:
            lessons_by_module.setdefault(row["enrollment_module_id"], []).append(
                EnrollmentLesson(**row)
            )
    modules = [
        EnrollmentModule(**row, lessons=lessons_by_module.get(row["id"], []))
        for row in modules_response.data
    ]

    enrollment = Enrollment(
        id=enrollment_row["id"],
        primary_pathway=enrollment_row["primary_pathway"],
        enrolled_at=str(enrollment_row["enrolled_at"]),
        modules=modules,
    )

    return DashboardResponse(
        result=result, enrollment=enrollment, progress_percentage=calculate_progress(modules)
    )
