def test_admin_dashboard_returns_correct_user_counts_by_role(client, admin, student, mentor):
    response = client.get("/api/v1/admin/dashboard", headers=admin.headers)

    assert response.status_code == 200
    body = response.json()
    assert body["user_counts_by_role"]["admin"] == 1
    assert body["user_counts_by_role"]["student"] == 1
    assert body["user_counts_by_role"]["mentor"] == 1


def test_admin_dashboard_returns_pending_grading_count(client, admin, seed, student):
    module = seed.program_module("Rhythm Basics")
    lesson = seed.lesson(module["id"])
    quiz = seed.quiz(lesson["id"])
    seed.quiz_submission(quiz["id"], student.id, status="submitted")
    seed.quiz_submission(quiz["id"], student.id, attempt_number=2, status="graded", score=5.0)

    response = client.get("/api/v1/admin/dashboard", headers=admin.headers)

    assert response.status_code == 200
    assert response.json()["pending_quiz_grading"] == 1


def test_admin_dashboard_returns_upcoming_session_count(client, admin, mentor, student, seed):
    seed.mentor_session(mentor.id, student_id=student.id, scheduled_at="2030-01-01T10:00:00+00:00")
    seed.mentor_session(mentor.id, student_id=student.id, scheduled_at="2020-01-01T10:00:00+00:00")

    response = client.get("/api/v1/admin/dashboard", headers=admin.headers)

    assert response.status_code == 200
    body = response.json()
    assert body["total_sessions"] == 2
    assert body["upcoming_sessions"] == 1


def test_non_admin_cannot_view_admin_dashboard(client, mentor):
    response = client.get("/api/v1/admin/dashboard", headers=mentor.headers)

    assert response.status_code == 403
