def _enrolled_student(seed, student):
    attempt = seed.attempt(student.id, status="completed", completed_at="2026-08-05T10:00:00+00:00")
    seed.result(attempt["id"], primary_pathway="music_and_movement", music_and_movement_score=77.0)
    enrollment = seed.enrollment(student.id, attempt["id"], primary_pathway="music_and_movement")
    module = seed.enrollment_module(enrollment["id"], module_name="Rhythm Basics")
    return {"enrollment": enrollment, "module": module}


def test_admin_can_link_a_mentor_to_a_student(client, db, admin, mentor, student):
    response = client.post(
        "/api/v1/admin/mentor-links",
        json={"mentor_id": mentor.id, "student_id": student.id},
        headers=admin.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["mentor_id"] == mentor.id
    assert body["student_id"] == student.id
    assert len(db.rows("mentor_links")) == 1


def test_mentor_cannot_create_their_own_link(client, mentor, student):
    response = client.post(
        "/api/v1/admin/mentor-links",
        json={"mentor_id": mentor.id, "student_id": student.id},
        headers=mentor.headers,
    )

    assert response.status_code == 403


def test_creating_a_mentor_link_requires_authentication(client, mentor, student):
    response = client.post(
        "/api/v1/admin/mentor-links",
        json={"mentor_id": mentor.id, "student_id": student.id},
    )

    assert response.status_code == 401


def test_admin_lists_all_mentor_links(client, seed, admin, mentor, student):
    seed.mentor_link(mentor.id, student.id)

    response = client.get("/api/v1/admin/mentor-links", headers=admin.headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["mentor_id"] == mentor.id
    assert body[0]["student_id"] == student.id


def test_non_admin_cannot_list_mentor_links(client, mentor):
    response = client.get("/api/v1/admin/mentor-links", headers=mentor.headers)

    assert response.status_code == 403


def test_admin_reassigns_a_mentor_link_to_a_different_student(
    client, seed, admin, mentor, student, make_user
):
    link = seed.mentor_link(mentor.id, student.id)
    other_student = make_user("student")

    response = client.patch(
        f"/api/v1/admin/mentor-links/{link['id']}",
        json={"student_id": other_student.id},
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.json()["student_id"] == other_student.id


def test_admin_reassigning_unknown_mentor_link_returns_404(client, admin, student):
    response = client.patch(
        "/api/v1/admin/mentor-links/does-not-exist",
        json={"student_id": student.id},
        headers=admin.headers,
    )

    assert response.status_code == 404


def test_admin_deletes_a_mentor_link(client, db, seed, admin, mentor, student):
    link = seed.mentor_link(mentor.id, student.id)

    response = client.delete(f"/api/v1/admin/mentor-links/{link['id']}", headers=admin.headers)

    assert response.status_code == 204
    assert db.rows("mentor_links") == []


def test_mentor_lists_managed_students(client, seed, mentor, student):
    seed.mentor_link(mentor.id, student.id)

    response = client.get("/api/v1/mentor/students", headers=mentor.headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["student_id"] == student.id
    assert body[0]["linked_at"]


def test_mentor_with_no_links_gets_empty_list(client, mentor):
    response = client.get("/api/v1/mentor/students", headers=mentor.headers)

    assert response.status_code == 200
    assert response.json() == []


def test_mentor_does_not_see_another_mentors_links(client, seed, mentor, student, make_user):
    other_mentor = make_user("mentor")
    seed.mentor_link(other_mentor.id, student.id)

    response = client.get("/api/v1/mentor/students", headers=mentor.headers)

    assert response.json() == []


def test_mentor_views_a_managed_students_dashboard(client, seed, mentor, student):
    seed.mentor_link(mentor.id, student.id)
    _enrolled_student(seed, student)

    response = client.get(
        f"/api/v1/mentor/students/{student.id}/dashboard", headers=mentor.headers
    )

    assert response.status_code == 200
    body = response.json()
    assert body["result"]["primary_pathway"] == "music_and_movement"
    assert body["enrollment"]["modules"][0]["module_name"] == "Rhythm Basics"


def test_mentor_cannot_view_an_unlinked_students_dashboard(client, seed, mentor, student):
    _enrolled_student(seed, student)

    response = client.get(
        f"/api/v1/mentor/students/{student.id}/dashboard", headers=mentor.headers
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "This student is not linked to your account."


def test_mentor_dashboard_access_is_read_only(client, seed, mentor, student):
    seed.mentor_link(mentor.id, student.id)
    arranged = _enrolled_student(seed, student)

    response = client.patch(
        f"/api/v1/dashboard/modules/{arranged['module']['id']}",
        json={"status": "completed"},
        headers=mentor.headers,
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Not your module."


def test_mentor_dashboard_summary_reflects_seeded_data(client, seed, mentor, student, make_user):
    seed.mentor_link(mentor.id, student.id)
    other_student = make_user("student")
    seed.mentor_link(mentor.id, other_student.id)
    seed.mentor_session(mentor.id, student_id=student.id, scheduled_at="2030-01-01T10:00:00+00:00")
    seed.mentor_session(mentor.id, student_id=student.id, scheduled_at="2020-01-01T10:00:00+00:00")

    response = client.get("/api/v1/mentor/dashboard", headers=mentor.headers)

    assert response.status_code == 200
    body = response.json()
    assert body["managed_student_count"] == 2
    assert body["upcoming_session_count"] == 1
    assert body["pending_grading_count"] == 0
