def _seed_catalog(seed):
    """Two mandatory modules (FR-006) plus one module per pathway (FR-005)."""
    public_speaking = seed.program_module("Public Speaking")
    ethics = seed.program_module("Professional Ethics")
    smet = seed.program_module("SMET Foundations", module_type="pathway", pathway="smet")
    art = seed.program_module("Studio Art", module_type="pathway", pathway="creative_art")
    seed.lesson(public_speaking["id"], title="Speaking 101", order_index=0)
    seed.lesson(smet["id"], title="Intro to Robotics", order_index=0)
    return {"mandatory": [public_speaking, ethics], "smet": smet, "creative_art": art}


def _complete_smet_assessment(client, seed, student) -> str:
    """Run a student through the full flow and return the attempt id."""
    smet_question = seed.question("I enjoy building things", smet=1.0)
    art_question = seed.question("I enjoy drawing", creative_art=1.0)
    seed.approved_payment(student.id, "core")

    attempt_id = client.post("/api/v1/assessments", headers=student.headers).json()["id"]
    client.post(
        f"/api/v1/assessments/{attempt_id}/answers",
        json={
            "answers": [
                {"question_id": smet_question["id"], "response_value": 5},
                {"question_id": art_question["id"], "response_value": 1},
            ]
        },
    )
    return attempt_id


def test_get_questions_returns_seeded_questions(client, seed):
    seed.question("I enjoy building things", smet=1.0)
    seed.question("I enjoy drawing", creative_art=1.0)

    response = client.get("/api/v1/assessments/questions")

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 2
    assert body[0]["text"] == "I enjoy building things"
    assert body[0]["pathway_weights"] == {"smet": 1.0}


def test_get_questions_with_empty_bank_returns_empty_list(client):
    response = client.get("/api/v1/assessments/questions")
    assert response.status_code == 200
    assert response.json() == []


def test_start_assessment_requires_authentication(client):
    assert client.post("/api/v1/assessments").status_code == 401


def test_start_assessment_creates_in_progress_attempt(client, db, seed, student):
    seed.approved_payment(student.id, "core")
    response = client.post("/api/v1/assessments", headers=student.headers)

    assert response.status_code == 201
    body = response.json()
    assert body["student_id"] == student.id
    assert body["status"] == "in_progress"
    assert db.rows("assessment_attempts")[0]["id"] == body["id"]


def test_current_attempt_without_one_returns_404(client, student):
    response = client.get("/api/v1/assessments/current", headers=student.headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "No in-progress assessment to resume."


def test_current_attempt_returns_saved_answers_so_student_can_resume(
    client, seed, student
):
    question = seed.question("I enjoy building things", smet=1.0)
    attempt = seed.attempt(student.id)
    seed.answer(attempt["id"], question["id"], 4)

    response = client.get("/api/v1/assessments/current", headers=student.headers)

    assert response.status_code == 200
    body = response.json()
    assert body["attempt_id"] == attempt["id"]
    assert body["answers"] == [
        {"question_id": question["id"], "response_value": 4.0, "selected_option_id": None}
    ]


def test_current_attempt_ignores_completed_attempts(client, seed, student):
    seed.attempt(student.id, status="completed")

    response = client.get("/api/v1/assessments/current", headers=student.headers)

    assert response.status_code == 404


def test_current_attempt_ignores_another_students_attempt(client, seed, student, make_user):
    other_student = make_user("student")
    seed.attempt(other_student.id)

    response = client.get("/api/v1/assessments/current", headers=student.headers)

    assert response.status_code == 404


def test_submit_answers_persists_responses(client, db, seed, student):
    question = seed.question("I enjoy building things", smet=1.0)
    attempt = seed.attempt(student.id)

    response = client.post(
        f"/api/v1/assessments/{attempt['id']}/answers",
        json={"answers": [{"question_id": question["id"], "response_value": 3}]},
    )

    assert response.status_code == 204
    assert db.rows("assessment_answers") == [
        {
            "attempt_id": attempt["id"],
            "question_id": question["id"],
            "response_value": 3.0,
            "selected_option_id": None,
        }
    ]


def test_resubmitting_an_answer_replaces_it_instead_of_duplicating(client, db, seed, student):
    question = seed.question("I enjoy building things", smet=1.0)
    attempt = seed.attempt(student.id)

    client.post(
        f"/api/v1/assessments/{attempt['id']}/answers",
        json={"answers": [{"question_id": question["id"], "response_value": 2}]},
    )
    response = client.post(
        f"/api/v1/assessments/{attempt['id']}/answers",
        json={"answers": [{"question_id": question["id"], "response_value": 5}]},
    )

    assert response.status_code == 204
    assert db.rows("assessment_answers") == [
        {
            "attempt_id": attempt["id"],
            "question_id": question["id"],
            "response_value": 5.0,
            "selected_option_id": None,
        }
    ]


def test_submit_answers_rejects_out_of_range_response_value(client, seed, student):
    question = seed.question("I enjoy building things", smet=1.0)
    attempt = seed.attempt(student.id)

    response = client.post(
        f"/api/v1/assessments/{attempt['id']}/answers",
        json={"answers": [{"question_id": question["id"], "response_value": 9}]},
    )

    assert response.status_code == 422


def test_submit_answers_persists_a_multiple_choice_response(client, db, seed, student):
    question = seed.mc_question("Pick one", opt_smet="smet", opt_art="creative_art")
    attempt = seed.attempt(student.id)

    response = client.post(
        f"/api/v1/assessments/{attempt['id']}/answers",
        json={"answers": [{"question_id": question["id"], "selected_option_id": "opt_smet"}]},
    )

    assert response.status_code == 204
    assert db.rows("assessment_answers") == [
        {
            "attempt_id": attempt["id"],
            "question_id": question["id"],
            "response_value": None,
            "selected_option_id": "opt_smet",
        }
    ]


def test_submit_answers_rejects_likert_answer_missing_response_value(client, seed, student):
    question = seed.question("I enjoy building things", smet=1.0)
    attempt = seed.attempt(student.id)

    response = client.post(
        f"/api/v1/assessments/{attempt['id']}/answers",
        json={"answers": [{"question_id": question["id"]}]},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == f"Question {question['id']} requires response_value."


def test_submit_answers_rejects_multiple_choice_answer_missing_selected_option(
    client, seed, student
):
    question = seed.mc_question("Pick one", opt_smet="smet", opt_art="creative_art")
    attempt = seed.attempt(student.id)

    response = client.post(
        f"/api/v1/assessments/{attempt['id']}/answers",
        json={"answers": [{"question_id": question["id"]}]},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == f"Question {question['id']} requires selected_option_id."


def test_submit_assessment_scores_and_returns_primary_pathway(client, seed, student):
    _seed_catalog(seed)
    attempt_id = _complete_smet_assessment(client, seed, student)

    response = client.post(f"/api/v1/assessments/{attempt_id}/submit")

    assert response.status_code == 200
    body = response.json()
    assert body["primary_pathway"] == "smet"
    scores = {score["pathway"]: score["percentage"] for score in body["scores"]}
    assert scores == {
        "smet": 100.0,
        "creative_art": 20.0,
        "music_and_movement": 0.0,
        "academia": 0.0,
    }
    assert "creative_art" not in body["secondary_strengths"]


def test_submit_assessment_marks_attempt_completed(client, db, seed, student):
    _seed_catalog(seed)
    attempt_id = _complete_smet_assessment(client, seed, student)

    client.post(f"/api/v1/assessments/{attempt_id}/submit")

    attempt = next(row for row in db.rows("assessment_attempts") if row["id"] == attempt_id)
    assert attempt["status"] == "completed"
    assert attempt["completed_at"] is not None


def test_submit_assessment_enrolls_student_in_pathway_and_mandatory_modules(
    client, db, seed, student
):
    _seed_catalog(seed)
    attempt_id = _complete_smet_assessment(client, seed, student)

    client.post(f"/api/v1/assessments/{attempt_id}/submit")

    enrollment = db.rows("enrollments")[0]
    assert enrollment["student_id"] == student.id
    assert enrollment["attempt_id"] == attempt_id
    assert enrollment["primary_pathway"] == "smet"

    enrolled_names = {row["module_name"] for row in db.rows("enrollment_modules")}
    assert enrolled_names == {"Public Speaking", "Professional Ethics", "SMET Foundations"}
    assert "Studio Art" not in enrolled_names


def test_submit_assessment_enrolls_lessons_under_their_modules(client, db, seed, student):
    _seed_catalog(seed)
    attempt_id = _complete_smet_assessment(client, seed, student)

    client.post(f"/api/v1/assessments/{attempt_id}/submit")

    lessons = db.rows("enrollment_lessons")
    assert {lesson["title"] for lesson in lessons} == {"Speaking 101", "Intro to Robotics"}
    assert all(lesson["status"] == "not_started" for lesson in lessons)

    modules_by_id = {module["id"]: module for module in db.rows("enrollment_modules")}
    robotics = next(lesson for lesson in lessons if lesson["title"] == "Intro to Robotics")
    assert modules_by_id[robotics["enrollment_module_id"]]["module_name"] == "SMET Foundations"


def test_submit_assessment_notifies_student(client, db, seed, student):
    _seed_catalog(seed)
    attempt_id = _complete_smet_assessment(client, seed, student)

    client.post(f"/api/v1/assessments/{attempt_id}/submit")

    notifications = db.rows("notifications")
    assert {row["event_type"] for row in notifications} == {
        "enrollment_created",
        "assessment_scored",
    }
    assert all(row["user_id"] == student.id for row in notifications)
    scored = next(row for row in notifications if row["event_type"] == "assessment_scored")
    assert "smet" in scored["message"]


def test_submit_assessment_without_answers_returns_400(client, seed, student):
    attempt = seed.attempt(student.id)

    response = client.post(f"/api/v1/assessments/{attempt['id']}/submit")

    assert response.status_code == 400
    assert response.json()["detail"] == "No answers submitted for this attempt."


def test_submit_assessment_for_unknown_attempt_returns_404(client):
    response = client.post("/api/v1/assessments/does-not-exist/submit")

    assert response.status_code == 404
    assert response.json()["detail"] == "Assessment attempt not found."


def test_submit_assessment_works_without_a_module_catalog(client, db, seed, student):
    """An empty catalog still enrolls the student — just with no modules yet."""
    attempt_id = _complete_smet_assessment(client, seed, student)

    response = client.post(f"/api/v1/assessments/{attempt_id}/submit")

    assert response.status_code == 200
    assert len(db.rows("enrollments")) == 1
    assert db.rows("enrollment_modules") == []


def test_get_result_returns_persisted_scores(client, seed, student):
    _seed_catalog(seed)
    attempt_id = _complete_smet_assessment(client, seed, student)
    client.post(f"/api/v1/assessments/{attempt_id}/submit")

    response = client.get(f"/api/v1/assessments/{attempt_id}/result")

    assert response.status_code == 200
    body = response.json()
    assert body["attempt_id"] == attempt_id
    assert body["primary_pathway"] == "smet"
    scores = {score["pathway"]: score["percentage"] for score in body["scores"]}
    assert scores["smet"] == 100.0


def test_get_result_before_submission_returns_404(client, seed, student):
    attempt = seed.attempt(student.id)

    response = client.get(f"/api/v1/assessments/{attempt['id']}/result")

    assert response.status_code == 404
    assert response.json()["detail"] == "No result found for this attempt."
