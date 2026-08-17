def test_get_skills_for_pathway_returns_core_and_pathway_skills(client, seed):
    seed.skill("Public Speaking")
    seed.skill("Teamwork")
    seed.skill("Coding", pathway="smet", skill_type="hard")
    seed.skill("Problem-solving", pathway="smet", skill_type="soft")
    seed.skill("Music theory", pathway="music_and_movement", skill_type="hard")

    response = client.get("/api/v1/skills/smet")

    assert response.status_code == 200
    body = response.json()
    assert {skill["skill_name"] for skill in body["core_skills"]} == {"Public Speaking", "Teamwork"}
    assert [skill["skill_name"] for skill in body["hard_skills"]] == ["Coding"]
    assert [skill["skill_name"] for skill in body["soft_skills"]] == ["Problem-solving"]


def test_get_skills_orders_by_order_index(client, seed):
    seed.skill("Second", pathway="smet", skill_type="hard", order_index=1)
    seed.skill("First", pathway="smet", skill_type="hard", order_index=0)

    response = client.get("/api/v1/skills/smet")

    assert [skill["skill_name"] for skill in response.json()["hard_skills"]] == ["First", "Second"]


def test_get_skills_for_invalid_pathway_returns_422(client):
    response = client.get("/api/v1/skills/sports")

    assert response.status_code == 422


def test_get_skills_for_pathway_with_no_seeded_skills_returns_empty_lists(client, seed):
    seed.skill("Teamwork")

    response = client.get("/api/v1/skills/academia")

    assert response.status_code == 200
    body = response.json()
    assert [skill["skill_name"] for skill in body["core_skills"]] == ["Teamwork"]
    assert body["hard_skills"] == []
    assert body["soft_skills"] == []
