def _enrolled_student(seed, student, *, module_statuses=("not_started",)):
    """Arrange a completed assessment + enrollment for a student (FR-005/007)."""
    attempt = seed.attempt(student.id, status="completed", completed_at="2026-08-05T10:00:00+00:00")
    seed.result(attempt["id"], primary_pathway="smet", smet_score=88.0)
    enrollment = seed.enrollment(student.id, attempt["id"], primary_pathway="smet")
    modules = [
        seed.enrollment_module(enrollment["id"], module_name=f"Module {index}", status=status)
        for index, status in enumerate(module_statuses)
    ]
    return {"attempt": attempt, "enrollment": enrollment, "modules": modules}


def test_dashboard_requires_authentication(client):
    assert client.get("/api/v1/dashboard").status_code == 401


def test_dashboard_without_completed_assessment_returns_404(client, student):
    response = client.get("/api/v1/dashboard", headers=student.headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "No completed assessment found for this student."


def test_dashboard_returns_result_enrollment_and_progress(client, seed, student):
    arranged = _enrolled_student(
        seed, student, module_statuses=("completed", "in_progress", "not_started", "completed")
    )
    seed.enrollment_lesson(arranged["modules"][0]["id"], title="Speaking 101", status="completed")
    seed.enrollment_lesson(arranged["modules"][0]["id"], title="Speaking 102")

    response = client.get("/api/v1/dashboard", headers=student.headers)

    assert response.status_code == 200
    body = response.json()
    assert body["result"]["primary_pathway"] == "smet"
    assert body["enrollment"]["primary_pathway"] == "smet"
    assert len(body["enrollment"]["modules"]) == 4
    assert body["progress_percentage"] == 50.0

    first_module = body["enrollment"]["modules"][0]
    assert [lesson["title"] for lesson in first_module["lessons"]] == [
        "Speaking 101",
        "Speaking 102",
    ]
    assert first_module["lessons"][0]["status"] == "completed"


def test_dashboard_scores_come_from_the_persisted_result(client, seed, student):
    _enrolled_student(seed, student)

    body = client.get("/api/v1/dashboard", headers=student.headers).json()

    scores = {score["pathway"]: score["percentage"] for score in body["result"]["scores"]}
    assert scores["smet"] == 88.0
    assert scores["academia"] == 0.0


def test_dashboard_uses_the_most_recently_completed_attempt(client, seed, student):
    old_attempt = seed.attempt(
        student.id, status="completed", completed_at="2026-08-01T10:00:00+00:00"
    )
    seed.result(old_attempt["id"], primary_pathway="academia")
    old_enrollment = seed.enrollment(student.id, old_attempt["id"], primary_pathway="academia")
    seed.enrollment_module(old_enrollment["id"], module_name="Old Module")

    new_attempt = seed.attempt(
        student.id, status="completed", completed_at="2026-08-09T10:00:00+00:00"
    )
    seed.result(new_attempt["id"], primary_pathway="creative_art")
    new_enrollment = seed.enrollment(student.id, new_attempt["id"], primary_pathway="creative_art")
    seed.enrollment_module(new_enrollment["id"], module_name="New Module")

    body = client.get("/api/v1/dashboard", headers=student.headers).json()

    assert body["result"]["attempt_id"] == new_attempt["id"]
    assert body["enrollment"]["primary_pathway"] == "creative_art"
    assert body["enrollment"]["modules"][0]["module_name"] == "New Module"


def test_dashboard_ignores_another_students_enrollment(client, seed, student, make_user):
    other_student = make_user("student")
    _enrolled_student(seed, other_student)

    response = client.get("/api/v1/dashboard", headers=student.headers)

    assert response.status_code == 404


def test_dashboard_without_enrollment_returns_404(client, seed, student):
    attempt = seed.attempt(student.id, status="completed", completed_at="2026-08-05T10:00:00+00:00")
    seed.result(attempt["id"])

    response = client.get("/api/v1/dashboard", headers=student.headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "No enrollment found for this assessment."


def test_update_module_status_persists_change(client, db, seed, student):
    arranged = _enrolled_student(seed, student)
    module_id = arranged["modules"][0]["id"]

    response = client.patch(
        f"/api/v1/dashboard/modules/{module_id}",
        json={"status": "completed"},
        headers=student.headers,
    )

    assert response.status_code == 200
    assert response.json()["status"] == "completed"
    assert db.rows("enrollment_modules")[0]["status"] == "completed"


def test_update_module_status_moves_progress_percentage(client, seed, student):
    arranged = _enrolled_student(seed, student, module_statuses=("not_started", "not_started"))

    client.patch(
        f"/api/v1/dashboard/modules/{arranged['modules'][0]['id']}",
        json={"status": "completed"},
        headers=student.headers,
    )

    body = client.get("/api/v1/dashboard", headers=student.headers).json()
    assert body["progress_percentage"] == 50.0


def test_update_module_status_of_another_student_returns_403(
    client, seed, student, make_user
):
    other_student = make_user("student")
    arranged = _enrolled_student(seed, other_student)

    response = client.patch(
        f"/api/v1/dashboard/modules/{arranged['modules'][0]['id']}",
        json={"status": "completed"},
        headers=student.headers,
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Not your module."


def test_update_unknown_module_returns_404(client, student):
    response = client.patch(
        "/api/v1/dashboard/modules/does-not-exist",
        json={"status": "completed"},
        headers=student.headers,
    )

    assert response.status_code == 404


def test_update_module_status_rejects_invalid_status(client, seed, student):
    arranged = _enrolled_student(seed, student)

    response = client.patch(
        f"/api/v1/dashboard/modules/{arranged['modules'][0]['id']}",
        json={"status": "finished"},
        headers=student.headers,
    )

    assert response.status_code == 422


def test_update_lesson_status_persists_change(client, db, seed, student):
    arranged = _enrolled_student(seed, student)
    lesson = seed.enrollment_lesson(arranged["modules"][0]["id"], title="Speaking 101")

    response = client.patch(
        f"/api/v1/dashboard/lessons/{lesson['id']}",
        json={"status": "in_progress"},
        headers=student.headers,
    )

    assert response.status_code == 200
    assert response.json()["status"] == "in_progress"
    assert db.rows("enrollment_lessons")[0]["status"] == "in_progress"


def test_update_lesson_status_of_another_student_returns_403(
    client, seed, student, make_user
):
    other_student = make_user("student")
    arranged = _enrolled_student(seed, other_student)
    lesson = seed.enrollment_lesson(arranged["modules"][0]["id"])

    response = client.patch(
        f"/api/v1/dashboard/lessons/{lesson['id']}",
        json={"status": "completed"},
        headers=student.headers,
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Not your lesson."


def test_update_unknown_lesson_returns_404(client, student):
    response = client.patch(
        "/api/v1/dashboard/lessons/does-not-exist",
        json={"status": "completed"},
        headers=student.headers,
    )

    assert response.status_code == 404
