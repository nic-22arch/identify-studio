def _enrolled_student(seed, student):
    attempt = seed.attempt(student.id, status="completed", completed_at="2026-08-05T10:00:00+00:00")
    seed.result(attempt["id"], primary_pathway="music_and_movement", music_and_movement_score=77.0)
    enrollment = seed.enrollment(student.id, attempt["id"], primary_pathway="music_and_movement")
    module = seed.enrollment_module(enrollment["id"], module_name="Rhythm Basics")
    return {"enrollment": enrollment, "module": module}


def test_admin_can_link_a_parent_to_a_student(client, db, admin, parent, student):
    response = client.post(
        "/api/v1/admin/parent-links",
        json={"parent_id": parent.id, "student_id": student.id},
        headers=admin.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["parent_id"] == parent.id
    assert body["student_id"] == student.id
    assert len(db.rows("parent_links")) == 1


def test_parent_cannot_create_their_own_link(client, parent, student):
    response = client.post(
        "/api/v1/admin/parent-links",
        json={"parent_id": parent.id, "student_id": student.id},
        headers=parent.headers,
    )

    assert response.status_code == 403


def test_creating_a_link_requires_authentication(client, parent, student):
    response = client.post(
        "/api/v1/admin/parent-links",
        json={"parent_id": parent.id, "student_id": student.id},
    )

    assert response.status_code == 401


def test_admin_lists_all_parent_links(client, seed, admin, parent, student):
    seed.parent_link(parent.id, student.id)

    response = client.get("/api/v1/admin/parent-links", headers=admin.headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["parent_id"] == parent.id
    assert body[0]["student_id"] == student.id


def test_non_admin_cannot_list_parent_links(client, parent):
    response = client.get("/api/v1/admin/parent-links", headers=parent.headers)

    assert response.status_code == 403


def test_admin_reassigns_a_parent_link_to_a_different_student(
    client, seed, admin, parent, student, make_user
):
    link = seed.parent_link(parent.id, student.id)
    other_student = make_user("student")

    response = client.patch(
        f"/api/v1/admin/parent-links/{link['id']}",
        json={"student_id": other_student.id},
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.json()["student_id"] == other_student.id


def test_admin_reassigning_unknown_parent_link_returns_404(client, admin, student):
    response = client.patch(
        "/api/v1/admin/parent-links/does-not-exist",
        json={"student_id": student.id},
        headers=admin.headers,
    )

    assert response.status_code == 404


def test_admin_deletes_a_parent_link(client, db, seed, admin, parent, student):
    link = seed.parent_link(parent.id, student.id)

    response = client.delete(f"/api/v1/admin/parent-links/{link['id']}", headers=admin.headers)

    assert response.status_code == 204
    assert db.rows("parent_links") == []


def test_parent_lists_linked_students(client, seed, parent, student):
    seed.parent_link(parent.id, student.id)

    response = client.get("/api/v1/parent/students", headers=parent.headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["student_id"] == student.id
    assert body[0]["linked_at"]


def test_parent_with_no_links_gets_empty_list(client, parent):
    response = client.get("/api/v1/parent/students", headers=parent.headers)

    assert response.status_code == 200
    assert response.json() == []


def test_parent_does_not_see_another_parents_links(client, seed, parent, student, make_user):
    other_parent = make_user("parent")
    seed.parent_link(other_parent.id, student.id)

    response = client.get("/api/v1/parent/students", headers=parent.headers)

    assert response.json() == []


def test_parent_views_linked_students_dashboard(client, seed, parent, student):
    seed.parent_link(parent.id, student.id)
    _enrolled_student(seed, student)

    response = client.get(
        f"/api/v1/parent/students/{student.id}/dashboard", headers=parent.headers
    )

    assert response.status_code == 200
    body = response.json()
    assert body["result"]["primary_pathway"] == "music_and_movement"
    assert body["enrollment"]["modules"][0]["module_name"] == "Rhythm Basics"


def test_parent_cannot_view_an_unlinked_students_dashboard(client, seed, parent, student):
    _enrolled_student(seed, student)

    response = client.get(
        f"/api/v1/parent/students/{student.id}/dashboard", headers=parent.headers
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "This student is not linked to your account."


def test_parent_sees_the_assigned_mentor(client, seed, parent, student, mentor):
    seed.parent_link(parent.id, student.id)
    seed.mentor_link(mentor.id, student.id)

    response = client.get(
        f"/api/v1/parent/students/{student.id}/mentor", headers=parent.headers
    )

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == mentor.id
    assert body["email"] == mentor.email
    assert body["full_name"] == "Esi Mentor"


def test_parent_sees_404_when_no_mentor_assigned_yet(client, seed, parent, student):
    seed.parent_link(parent.id, student.id)

    response = client.get(
        f"/api/v1/parent/students/{student.id}/mentor", headers=parent.headers
    )

    assert response.status_code == 404


def test_parent_cannot_see_mentor_for_an_unlinked_student(client, seed, parent, student, mentor):
    seed.mentor_link(mentor.id, student.id)

    response = client.get(
        f"/api/v1/parent/students/{student.id}/mentor", headers=parent.headers
    )

    assert response.status_code == 403


def test_parent_access_is_read_only(client, seed, parent, student):
    """US-004: a linked parent sees progress but cannot edit any of it."""
    seed.parent_link(parent.id, student.id)
    arranged = _enrolled_student(seed, student)

    response = client.patch(
        f"/api/v1/dashboard/modules/{arranged['module']['id']}",
        json={"status": "completed"},
        headers=parent.headers,
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Not your module."
