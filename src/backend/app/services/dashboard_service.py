from fastapi import HTTPException, status

from app.models.dashboard import (
    DashboardResponse,
    Enrollment,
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
    modules = [EnrollmentModule(**row) for row in modules_response.data]

    enrollment = Enrollment(
        id=enrollment_row["id"],
        primary_pathway=enrollment_row["primary_pathway"],
        enrolled_at=str(enrollment_row["enrolled_at"]),
        modules=modules,
    )

    return DashboardResponse(
        result=result, enrollment=enrollment, progress_percentage=calculate_progress(modules)
    )
