def test_mentor_creates_an_assignment_with_targets(client, db, mentor, student, make_user):
    other_student = make_user("student")

    response = client.post(
        "/api/v1/mentor/assignments",
        json={
            "title": "Read Chapter 1",
            "instructions": "Read and summarize.",
            "rubric": "1 point per paragraph summarized.",
            "due_date": "2026-09-15T00:00:00+00:00",
            "student_ids": [student.id, other_student.id],
        },
        headers=mentor.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Read Chapter 1"
    assert body["mentor_id"] == mentor.id
    assert {t["student_id"] for t in body["targets"]} == {student.id, other_student.id}
    assert body["attachments"] == []
    assert len(db.rows("assignments")) == 1
    assert len(db.rows("assignment_targets")) == 2


def test_creating_an_assignment_with_no_targets_is_allowed(client, mentor):
    response = client.post(
        "/api/v1/mentor/assignments",
        json={"title": "Draft", "due_date": "2026-09-15T00:00:00+00:00", "student_ids": []},
        headers=mentor.headers,
    )

    assert response.status_code == 201
    assert response.json()["targets"] == []


def test_non_mentor_cannot_create_an_assignment(client, student):
    response = client.post(
        "/api/v1/mentor/assignments",
        json={"title": "Sneaky", "due_date": "2026-09-15T00:00:00+00:00", "student_ids": []},
        headers=student.headers,
    )

    assert response.status_code == 403


def test_mentor_lists_own_assignments_only(client, seed, mentor, make_user):
    other_mentor = make_user("mentor")
    seed.assignment(mentor.id, title="Mine")
    seed.assignment(other_mentor.id, title="Not mine")

    response = client.get("/api/v1/mentor/assignments", headers=mentor.headers)

    assert response.status_code == 200
    body = response.json()
    assert [a["title"] for a in body] == ["Mine"]


def test_mentor_gets_one_assignment_detail(client, seed, mentor, student):
    assignment = seed.assignment(mentor.id, title="Read Chapter 1")
    seed.assignment_target(assignment["id"], student.id)

    response = client.get(f"/api/v1/mentor/assignments/{assignment['id']}", headers=mentor.headers)

    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "Read Chapter 1"
    assert len(body["targets"]) == 1


def test_mentor_cannot_get_another_mentors_assignment(client, seed, mentor, make_user):
    other_mentor = make_user("mentor")
    assignment = seed.assignment(other_mentor.id)

    response = client.get(f"/api/v1/mentor/assignments/{assignment['id']}", headers=mentor.headers)

    assert response.status_code == 403


def test_getting_an_unknown_assignment_returns_404(client, mentor):
    response = client.get("/api/v1/mentor/assignments/does-not-exist", headers=mentor.headers)

    assert response.status_code == 404


def test_mentor_uploads_an_attachment(client, db, seed, mentor):
    assignment = seed.assignment(mentor.id)

    response = client.post(
        f"/api/v1/mentor/assignments/{assignment['id']}/attachments",
        headers=mentor.headers,
        files={"file": ("reading.pdf", b"%PDF-1.4 fake pdf bytes", "application/pdf")},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["file_name"] == "reading.pdf"
    assert body["url"]
    assert len(db.rows("assignment_attachments")) == 1


def test_mentor_cannot_upload_an_attachment_to_another_mentors_assignment(
    client, seed, mentor, make_user
):
    other_mentor = make_user("mentor")
    assignment = seed.assignment(other_mentor.id)

    response = client.post(
        f"/api/v1/mentor/assignments/{assignment['id']}/attachments",
        headers=mentor.headers,
        files={"file": ("reading.pdf", b"bytes", "application/pdf")},
    )

    assert response.status_code == 403


def test_mentor_deletes_an_attachment(client, db, seed, mentor):
    assignment = seed.assignment(mentor.id)
    attachment = seed.assignment_attachment(assignment["id"])

    response = client.delete(
        f"/api/v1/mentor/assignments/{assignment['id']}/attachments/{attachment['id']}",
        headers=mentor.headers,
    )

    assert response.status_code == 204
    assert db.rows("assignment_attachments") == []


def test_mentor_cannot_delete_another_mentors_attachment(client, seed, mentor, make_user):
    other_mentor = make_user("mentor")
    assignment = seed.assignment(other_mentor.id)
    attachment = seed.assignment_attachment(assignment["id"])

    response = client.delete(
        f"/api/v1/mentor/assignments/{assignment['id']}/attachments/{attachment['id']}",
        headers=mentor.headers,
    )

    assert response.status_code == 403


def test_deleting_an_unknown_attachment_returns_404(client, seed, mentor):
    assignment = seed.assignment(mentor.id)

    response = client.delete(
        f"/api/v1/mentor/assignments/{assignment['id']}/attachments/does-not-exist",
        headers=mentor.headers,
    )

    assert response.status_code == 404


def test_mentor_lists_submissions_for_own_assignment(client, seed, mentor, student):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)
    seed.assignment_submission(assignment["id"], student.id)

    response = client.get(
        f"/api/v1/mentor/assignments/{assignment['id']}/submissions", headers=mentor.headers
    )

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["student_id"] == student.id


def test_mentor_cannot_list_submissions_for_another_mentors_assignment(
    client, seed, mentor, make_user
):
    other_mentor = make_user("mentor")
    assignment = seed.assignment(other_mentor.id)

    response = client.get(
        f"/api/v1/mentor/assignments/{assignment['id']}/submissions", headers=mentor.headers
    )

    assert response.status_code == 403


def test_admin_lists_all_assignments_across_mentors(client, seed, admin, mentor, make_user):
    other_mentor = make_user("mentor")
    seed.assignment(mentor.id, title="A")
    seed.assignment(other_mentor.id, title="B")

    response = client.get("/api/v1/admin/assignments", headers=admin.headers)

    assert response.status_code == 200
    assert {a["title"] for a in response.json()} == {"A", "B"}


def test_admin_lists_assignments_filtered_by_mentor(client, seed, admin, mentor, make_user):
    other_mentor = make_user("mentor")
    seed.assignment(mentor.id, title="A")
    seed.assignment(other_mentor.id, title="B")

    response = client.get(f"/api/v1/admin/assignments?mentor_id={mentor.id}", headers=admin.headers)

    assert response.status_code == 200
    assert [a["title"] for a in response.json()] == ["A"]


def test_non_admin_cannot_list_all_assignments(client, mentor):
    response = client.get("/api/v1/admin/assignments", headers=mentor.headers)

    assert response.status_code == 403


# --- Part 8: student submission + grading ---


def test_student_sees_only_assignments_targeted_to_them(client, seed, student, mentor, make_user):
    other_student = make_user("student")
    targeted = seed.assignment(mentor.id, title="Targeted")
    seed.assignment_target(targeted["id"], student.id)
    not_targeted = seed.assignment(mentor.id, title="Not targeted")
    seed.assignment_target(not_targeted["id"], other_student.id)

    response = client.get("/api/v1/assignments/me", headers=student.headers)

    assert response.status_code == 200
    assert [a["title"] for a in response.json()] == ["Targeted"]


def test_student_can_get_a_targeted_assignment(client, seed, student, mentor):
    assignment = seed.assignment(mentor.id, title="Read Chapter 1")
    seed.assignment_target(assignment["id"], student.id)

    response = client.get(f"/api/v1/assignments/{assignment['id']}", headers=student.headers)

    assert response.status_code == 200
    assert response.json()["title"] == "Read Chapter 1"


def test_student_cannot_get_an_assignment_they_arent_targeted_for(client, seed, student, mentor):
    assignment = seed.assignment(mentor.id)

    response = client.get(f"/api/v1/assignments/{assignment['id']}", headers=student.headers)

    assert response.status_code == 403


def test_student_has_no_submission_before_submitting(client, seed, student, mentor):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)

    response = client.get(f"/api/v1/assignments/{assignment['id']}/submission", headers=student.headers)

    assert response.status_code == 200
    assert response.json() is None


def test_student_submits_a_targeted_assignment(client, db, seed, student, mentor):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)

    response = client.post(
        f"/api/v1/assignments/{assignment['id']}/submissions", headers=student.headers
    )

    assert response.status_code == 201
    body = response.json()
    assert body["student_id"] == student.id
    assert body["status"] == "submitted"
    assert len(db.rows("assignment_submissions")) == 1


def test_student_cannot_submit_an_assignment_they_arent_targeted_for(client, seed, student, mentor):
    assignment = seed.assignment(mentor.id)

    response = client.post(
        f"/api/v1/assignments/{assignment['id']}/submissions", headers=student.headers
    )

    assert response.status_code == 403


def test_student_can_resubmit_before_grading(client, db, seed, student, mentor):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)
    seed.assignment_submission(assignment["id"], student.id)

    response = client.post(
        f"/api/v1/assignments/{assignment['id']}/submissions", headers=student.headers
    )

    assert response.status_code == 201
    assert len(db.rows("assignment_submissions")) == 1


def test_student_cannot_resubmit_after_grading(client, seed, student, mentor):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)
    seed.assignment_submission(assignment["id"], student.id, status="graded")

    response = client.post(
        f"/api/v1/assignments/{assignment['id']}/submissions", headers=student.headers
    )

    assert response.status_code == 409


def test_student_uploads_a_submission_attachment(client, db, seed, student, mentor):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)
    submission = seed.assignment_submission(assignment["id"], student.id)

    response = client.post(
        f"/api/v1/assignments/submissions/{submission['id']}/attachments",
        headers=student.headers,
        files={"file": ("essay.pdf", b"my essay", "application/pdf")},
    )

    assert response.status_code == 201
    assert response.json()["file_name"] == "essay.pdf"
    assert len(db.rows("assignment_submission_attachments")) == 1


def test_student_cannot_upload_to_another_students_submission(client, seed, student, mentor, make_user):
    other_student = make_user("student")
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], other_student.id)
    submission = seed.assignment_submission(assignment["id"], other_student.id)

    response = client.post(
        f"/api/v1/assignments/submissions/{submission['id']}/attachments",
        headers=student.headers,
        files={"file": ("essay.pdf", b"my essay", "application/pdf")},
    )

    assert response.status_code == 403


def test_student_cannot_upload_after_grading(client, seed, student, mentor):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)
    submission = seed.assignment_submission(assignment["id"], student.id, status="graded")

    response = client.post(
        f"/api/v1/assignments/submissions/{submission['id']}/attachments",
        headers=student.headers,
        files={"file": ("essay.pdf", b"my essay", "application/pdf")},
    )

    assert response.status_code == 409


def test_student_lists_and_deletes_their_own_submission_attachment(client, db, seed, student, mentor):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)
    submission = seed.assignment_submission(assignment["id"], student.id)
    attachment = client.post(
        f"/api/v1/assignments/submissions/{submission['id']}/attachments",
        headers=student.headers,
        files={"file": ("essay.pdf", b"my essay", "application/pdf")},
    ).json()

    list_response = client.get(
        f"/api/v1/assignments/submissions/{submission['id']}/attachments", headers=student.headers
    )
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    delete_response = client.delete(
        f"/api/v1/assignments/submissions/{submission['id']}/attachments/{attachment['id']}",
        headers=student.headers,
    )
    assert delete_response.status_code == 204
    assert db.rows("assignment_submission_attachments") == []


def test_student_can_still_list_attachments_after_grading(client, seed, student, mentor):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)
    submission = seed.assignment_submission(assignment["id"], student.id)
    client.post(
        f"/api/v1/assignments/submissions/{submission['id']}/attachments",
        headers=student.headers,
        files={"file": ("essay.pdf", b"my essay", "application/pdf")},
    )

    client.post(
        f"/api/v1/mentor/assignment-submissions/{submission['id']}/grade",
        headers=mentor.headers,
        json={"score": 8},
    )

    response = client.get(
        f"/api/v1/assignments/submissions/{submission['id']}/attachments", headers=student.headers
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_mentor_grades_a_submission_and_student_is_notified(client, db, seed, mentor, student):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)
    submission = seed.assignment_submission(assignment["id"], student.id)

    response = client.post(
        f"/api/v1/mentor/assignment-submissions/{submission['id']}/grade",
        headers=mentor.headers,
        json={"score": 9.5, "feedback": "Nice work."},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "graded"
    assert body["score"] == 9.5

    notifications = [n for n in db.rows("notifications") if n["event_type"] == "assignment_graded"]
    assert len(notifications) == 1
    assert notifications[0]["user_id"] == student.id


def test_mentor_cannot_grade_a_submission_for_another_mentors_assignment(
    client, seed, mentor, student, make_user
):
    other_mentor = make_user("mentor")
    assignment = seed.assignment(other_mentor.id)
    seed.assignment_target(assignment["id"], student.id)
    submission = seed.assignment_submission(assignment["id"], student.id)

    response = client.post(
        f"/api/v1/mentor/assignment-submissions/{submission['id']}/grade",
        headers=mentor.headers,
        json={"score": 5},
    )

    assert response.status_code == 403


def test_mentor_lists_a_submissions_attachments(client, seed, mentor, student):
    assignment = seed.assignment(mentor.id)
    seed.assignment_target(assignment["id"], student.id)
    submission = seed.assignment_submission(assignment["id"], student.id)
    client.post(
        f"/api/v1/assignments/submissions/{submission['id']}/attachments",
        headers=student.headers,
        files={"file": ("essay.pdf", b"my essay", "application/pdf")},
    )

    response = client.get(
        f"/api/v1/mentor/assignment-submissions/{submission['id']}/attachments", headers=mentor.headers
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["file_name"] == "essay.pdf"
