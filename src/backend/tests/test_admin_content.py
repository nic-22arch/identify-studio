def test_admin_creates_a_question(client, db, admin):
    response = client.post(
        "/api/v1/admin/questions",
        json={"text": "I like solving puzzles", "pathway_weights": {"smet": 1.0, "academia": 0.5}},
        headers=admin.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["text"] == "I like solving puzzles"
    assert body["pathway_weights"] == {"smet": 1.0, "academia": 0.5}
    assert len(db.rows("questions")) == 1


def test_created_question_appears_in_the_assessment(client, admin):
    client.post(
        "/api/v1/admin/questions",
        json={"text": "I like solving puzzles", "pathway_weights": {"smet": 1.0}},
        headers=admin.headers,
    )

    questions = client.get("/api/v1/assessments/questions").json()
    assert [question["text"] for question in questions] == ["I like solving puzzles"]


def test_admin_creates_a_multiple_choice_question(client, db, admin):
    response = client.post(
        "/api/v1/admin/questions",
        json={
            "text": "Pick one",
            "question_type": "multiple_choice",
            "options": [
                {"id": "opt_smet", "label": "Build something", "pathway_weights": {"smet": 1.0}},
                {"id": "opt_art", "label": "Draw something", "pathway_weights": {"creative_art": 1.0}},
            ],
        },
        headers=admin.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["question_type"] == "multiple_choice"
    assert [option["id"] for option in body["options"]] == ["opt_smet", "opt_art"]
    assert len(db.rows("questions")) == 1


def test_creating_a_question_with_unknown_pathway_returns_422(client, admin):
    response = client.post(
        "/api/v1/admin/questions",
        json={"text": "Invalid", "pathway_weights": {"sports": 1.0}},
        headers=admin.headers,
    )

    assert response.status_code == 422


def test_admin_updates_question_text_only(client, db, admin, seed):
    question = seed.question("Old wording", smet=1.0)

    response = client.patch(
        f"/api/v1/admin/questions/{question['id']}",
        json={"text": "New wording"},
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.json()["text"] == "New wording"
    assert db.rows("questions")[0]["pathway_weights"] == {"smet": 1.0}


def test_admin_updates_question_weights(client, admin, seed):
    question = seed.question("Wording", smet=1.0)

    response = client.patch(
        f"/api/v1/admin/questions/{question['id']}",
        json={"pathway_weights": {"creative_art": 1.0}},
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.json()["pathway_weights"] == {"creative_art": 1.0}


def test_updating_a_question_with_no_fields_returns_400(client, admin, seed):
    question = seed.question("Wording", smet=1.0)

    response = client.patch(
        f"/api/v1/admin/questions/{question['id']}", json={}, headers=admin.headers
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "No fields to update."


def test_updating_unknown_question_returns_404(client, admin):
    response = client.patch(
        "/api/v1/admin/questions/does-not-exist",
        json={"text": "Ghost"},
        headers=admin.headers,
    )

    assert response.status_code == 404


def test_admin_lists_program_modules(client, admin, seed):
    seed.program_module("Public Speaking")
    seed.program_module("SMET Foundations", module_type="pathway", pathway="smet")

    response = client.get("/api/v1/admin/program-modules", headers=admin.headers)

    assert response.status_code == 200
    body = response.json()
    assert {module["module_name"] for module in body} == {
        "Public Speaking",
        "SMET Foundations",
    }


def test_admin_creates_a_mandatory_module(client, db, admin):
    response = client.post(
        "/api/v1/admin/program-modules",
        json={"module_name": "Emotional Intelligence", "module_type": "mandatory"},
        headers=admin.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["module_type"] == "mandatory"
    assert body["pathway"] is None
    assert len(db.rows("program_modules")) == 1


def test_admin_creates_a_pathway_module(client, admin):
    response = client.post(
        "/api/v1/admin/program-modules",
        json={"module_name": "Studio Art", "module_type": "pathway", "pathway": "creative_art"},
        headers=admin.headers,
    )

    assert response.status_code == 201
    assert response.json()["pathway"] == "creative_art"


def test_creating_a_module_with_invalid_type_returns_422(client, admin):
    response = client.post(
        "/api/v1/admin/program-modules",
        json={"module_name": "Bad", "module_type": "elective"},
        headers=admin.headers,
    )

    assert response.status_code == 422


def test_admin_updates_a_program_module(client, db, admin, seed):
    module = seed.program_module("Old Name")

    response = client.patch(
        f"/api/v1/admin/program-modules/{module['id']}",
        json={"module_name": "New Name", "module_type": "mandatory"},
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.json()["module_name"] == "New Name"
    assert db.rows("program_modules")[0]["module_name"] == "New Name"


def test_updating_unknown_program_module_returns_404(client, admin):
    response = client.patch(
        "/api/v1/admin/program-modules/does-not-exist",
        json={"module_name": "Ghost", "module_type": "mandatory"},
        headers=admin.headers,
    )

    assert response.status_code == 404


def test_admin_deletes_a_program_module(client, db, admin, seed):
    module = seed.program_module("Retired Module")

    response = client.delete(
        f"/api/v1/admin/program-modules/{module['id']}", headers=admin.headers
    )

    assert response.status_code == 204
    assert db.rows("program_modules") == []


def test_admin_lists_lessons_in_order(client, admin, seed):
    module = seed.program_module("Public Speaking")
    seed.lesson(module["id"], title="Third", order_index=2)
    seed.lesson(module["id"], title="First", order_index=0)
    seed.lesson(module["id"], title="Second", order_index=1)

    response = client.get(
        f"/api/v1/admin/program-modules/{module['id']}/lessons", headers=admin.headers
    )

    assert response.status_code == 200
    assert [lesson["title"] for lesson in response.json()] == ["First", "Second", "Third"]


def test_lessons_of_another_module_are_not_listed(client, admin, seed):
    module = seed.program_module("Public Speaking")
    other_module = seed.program_module("Professional Ethics")
    seed.lesson(module["id"], title="Mine")
    seed.lesson(other_module["id"], title="Theirs")

    response = client.get(
        f"/api/v1/admin/program-modules/{module['id']}/lessons", headers=admin.headers
    )

    assert [lesson["title"] for lesson in response.json()] == ["Mine"]


def test_admin_creates_a_lesson(client, db, admin, seed):
    module = seed.program_module("Public Speaking")

    response = client.post(
        f"/api/v1/admin/program-modules/{module['id']}/lessons",
        json={
            "title": "Speaking 101",
            "content_url": "https://example.com/lesson-1",
            "order_index": 1,
        },
        headers=admin.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Speaking 101"
    assert body["module_id"] == module["id"]
    assert body["content_url"] == "https://example.com/lesson-1"
    assert len(db.rows("lessons")) == 1


def test_admin_updates_a_lesson(client, db, admin, seed):
    module = seed.program_module("Public Speaking")
    lesson = seed.lesson(module["id"], title="Old Title", order_index=0)

    response = client.patch(
        f"/api/v1/admin/lessons/{lesson['id']}",
        json={"title": "New Title", "order_index": 3},
        headers=admin.headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "New Title"
    assert body["order_index"] == 3
    assert db.rows("lessons")[0]["title"] == "New Title"


def test_updating_a_lesson_with_no_fields_returns_400(client, admin, seed):
    module = seed.program_module("Public Speaking")
    lesson = seed.lesson(module["id"])

    response = client.patch(
        f"/api/v1/admin/lessons/{lesson['id']}", json={}, headers=admin.headers
    )

    assert response.status_code == 400


def test_updating_unknown_lesson_returns_404(client, admin):
    response = client.patch(
        "/api/v1/admin/lessons/does-not-exist",
        json={"title": "Ghost"},
        headers=admin.headers,
    )

    assert response.status_code == 404


def test_admin_deletes_a_lesson(client, db, admin, seed):
    module = seed.program_module("Public Speaking")
    lesson = seed.lesson(module["id"])

    response = client.delete(f"/api/v1/admin/lessons/{lesson['id']}", headers=admin.headers)

    assert response.status_code == 204
    assert db.rows("lessons") == []


def test_mentor_cannot_manage_content(client, mentor):
    response = client.post(
        "/api/v1/admin/program-modules",
        json={"module_name": "Sneaky", "module_type": "mandatory"},
        headers=mentor.headers,
    )

    assert response.status_code == 403


def test_student_cannot_create_questions(client, student):
    response = client.post(
        "/api/v1/admin/questions",
        json={"text": "Sneaky", "pathway_weights": {"smet": 1.0}},
        headers=student.headers,
    )

    assert response.status_code == 403


def test_admin_lists_skills(client, admin, seed):
    seed.skill("Teamwork")
    seed.skill("Coding", pathway="smet", skill_type="hard")

    response = client.get("/api/v1/admin/skills", headers=admin.headers)

    assert response.status_code == 200
    assert {skill["skill_name"] for skill in response.json()} == {"Teamwork", "Coding"}


def test_admin_creates_a_core_skill(client, db, admin):
    response = client.post(
        "/api/v1/admin/skills",
        json={"skill_name": "Teamwork"},
        headers=admin.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["skill_name"] == "Teamwork"
    assert body["pathway"] is None
    assert body["skill_type"] is None
    assert len(db.rows("skills")) == 1


def test_admin_creates_a_pathway_skill_with_hard_type(client, admin):
    response = client.post(
        "/api/v1/admin/skills",
        json={"skill_name": "Coding", "pathway": "smet", "skill_type": "hard"},
        headers=admin.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["pathway"] == "smet"
    assert body["skill_type"] == "hard"


def test_creating_a_pathway_skill_without_type_returns_422(client, admin):
    response = client.post(
        "/api/v1/admin/skills",
        json={"skill_name": "Coding", "pathway": "smet"},
        headers=admin.headers,
    )

    assert response.status_code == 422


def test_creating_a_skill_with_invalid_skill_type_returns_422(client, admin):
    response = client.post(
        "/api/v1/admin/skills",
        json={"skill_name": "Coding", "pathway": "smet", "skill_type": "medium"},
        headers=admin.headers,
    )

    assert response.status_code == 422


def test_admin_updates_a_skill(client, db, admin, seed):
    skill = seed.skill("Old Name")

    response = client.patch(
        f"/api/v1/admin/skills/{skill['id']}",
        json={"skill_name": "New Name"},
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.json()["skill_name"] == "New Name"
    assert db.rows("skills")[0]["skill_name"] == "New Name"


def test_updating_unknown_skill_returns_404(client, admin):
    response = client.patch(
        "/api/v1/admin/skills/does-not-exist",
        json={"skill_name": "Ghost"},
        headers=admin.headers,
    )

    assert response.status_code == 404


def test_admin_deletes_a_skill(client, db, admin, seed):
    skill = seed.skill("Retired Skill")

    response = client.delete(f"/api/v1/admin/skills/{skill['id']}", headers=admin.headers)

    assert response.status_code == 204
    assert db.rows("skills") == []


def test_mentor_cannot_manage_skills(client, mentor):
    response = client.post(
        "/api/v1/admin/skills",
        json={"skill_name": "Sneaky"},
        headers=mentor.headers,
    )

    assert response.status_code == 403


def test_student_cannot_create_skills(client, student):
    response = client.post(
        "/api/v1/admin/skills",
        json={"skill_name": "Sneaky"},
        headers=student.headers,
    )

    assert response.status_code == 403


def test_admin_views_a_students_dashboard(client, admin, seed, student):
    attempt = seed.attempt(student.id, status="completed", completed_at="2026-08-05T10:00:00+00:00")
    seed.result(attempt["id"], primary_pathway="music_and_movement", music_and_movement_score=77.0)
    enrollment = seed.enrollment(student.id, attempt["id"], primary_pathway="music_and_movement")
    seed.enrollment_module(enrollment["id"], module_name="Rhythm Basics")

    response = client.get(
        f"/api/v1/admin/students/{student.id}/dashboard", headers=admin.headers
    )

    assert response.status_code == 200
    body = response.json()
    assert body["result"]["primary_pathway"] == "music_and_movement"
    assert body["enrollment"]["modules"][0]["module_name"] == "Rhythm Basics"


def test_non_admin_cannot_view_a_students_dashboard_via_admin_route(client, mentor, seed, student):
    seed.attempt(student.id, status="completed", completed_at="2026-08-05T10:00:00+00:00")

    response = client.get(
        f"/api/v1/admin/students/{student.id}/dashboard", headers=mentor.headers
    )

    assert response.status_code == 403


def test_admin_overrides_an_assessment_result(client, admin, seed, student):
    attempt = seed.attempt(student.id, status="completed")
    seed.result(attempt["id"], primary_pathway="smet", smet_score=50.0, academia_score=20.0)

    response = client.patch(
        f"/api/v1/admin/assessment-results/{attempt['id']}",
        json={
            "scores": {"smet": 90.0, "academia": 10.0},
            "primary_pathway": "smet",
            "secondary_strengths": ["academia"],
        },
        headers=admin.headers,
    )

    assert response.status_code == 200
    body = response.json()
    scores_by_pathway = {s["pathway"]: s["percentage"] for s in body["scores"]}
    assert scores_by_pathway["smet"] == 90.0
    assert scores_by_pathway["academia"] == 10.0
    assert body["secondary_strengths"] == ["academia"]


def test_overriding_an_unknown_attempts_result_returns_404(client, admin):
    response = client.patch(
        "/api/v1/admin/assessment-results/does-not-exist",
        json={"primary_pathway": "smet"},
        headers=admin.headers,
    )

    assert response.status_code == 404


def test_overriding_a_result_with_no_fields_returns_400(client, admin, seed, student):
    attempt = seed.attempt(student.id, status="completed")
    seed.result(attempt["id"])

    response = client.patch(
        f"/api/v1/admin/assessment-results/{attempt['id']}",
        json={},
        headers=admin.headers,
    )

    assert response.status_code == 400


def test_overriding_a_result_does_not_touch_enrollment_modules(client, db, admin, seed, student):
    attempt = seed.attempt(student.id, status="completed")
    seed.result(attempt["id"], primary_pathway="smet")
    enrollment = seed.enrollment(student.id, attempt["id"], primary_pathway="smet")
    seed.enrollment_module(enrollment["id"], module_name="Untouched Module")

    client.patch(
        f"/api/v1/admin/assessment-results/{attempt['id']}",
        json={"primary_pathway": "academia"},
        headers=admin.headers,
    )

    assert db.rows("enrollments")[0]["primary_pathway"] == "smet"
    assert db.rows("enrollment_modules")[0]["module_name"] == "Untouched Module"


def test_non_admin_cannot_override_an_assessment_result(client, mentor, seed, student):
    attempt = seed.attempt(student.id, status="completed")
    seed.result(attempt["id"])

    response = client.patch(
        f"/api/v1/admin/assessment-results/{attempt['id']}",
        json={"primary_pathway": "academia"},
        headers=mentor.headers,
    )

    assert response.status_code == 403
