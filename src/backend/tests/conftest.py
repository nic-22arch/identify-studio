import os
from types import SimpleNamespace

os.environ.setdefault("SUPABASE_URL", "https://dummy.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "dummy-anon-key")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "dummy-service-role-key")

import pytest
from fastapi.testclient import TestClient

from app.dependencies import get_supabase_admin_client, get_supabase_client
from app.main import app


class FakeAdmin:
    def __init__(self, auth: "FakeAuth") -> None:
        self._auth = auth

    def sign_out(self, jwt: str, scope: str = "global") -> None:
        self._auth.signed_out_tokens.append(jwt)


class FakeAuth:
    def __init__(self) -> None:
        self._users_by_email: dict[str, dict] = {}
        self._users_by_token: dict[str, dict] = {}
        self.signed_out_tokens: list[str] = []
        self.admin = FakeAdmin(self)

    def sign_up(self, credentials: dict) -> SimpleNamespace:
        email = credentials["email"]
        password = credentials["password"]
        metadata = dict(credentials["options"]["data"])
        if email in self._users_by_email:
            return SimpleNamespace(user=None, session=None)

        token = f"token-{email}"
        record = {
            "id": f"user-{len(self._users_by_email) + 1}",
            "email": email,
            "password": password,
            "user_metadata": metadata,
            "token": token,
        }
        self._users_by_email[email] = record
        self._users_by_token[token] = record
        return SimpleNamespace(
            user=SimpleNamespace(id=record["id"], email=email, user_metadata=metadata),
            session=SimpleNamespace(access_token=token),
        )

    def sign_in_with_password(self, credentials: dict) -> SimpleNamespace:
        email = credentials["email"]
        password = credentials["password"]
        record = self._users_by_email.get(email)
        if record is None or record["password"] != password:
            raise Exception("Invalid login credentials")
        return SimpleNamespace(
            user=SimpleNamespace(id=record["id"], email=email, user_metadata=record["user_metadata"]),
            session=SimpleNamespace(access_token=record["token"]),
        )

    def get_user(self, token: str) -> SimpleNamespace:
        record = self._users_by_token.get(token)
        if record is None:
            raise Exception("Invalid or expired token.")
        return SimpleNamespace(
            user=SimpleNamespace(
                id=record["id"], email=record["email"], user_metadata=record["user_metadata"]
            )
        )


class FakeSupabaseClient:
    def __init__(self) -> None:
        self.auth = FakeAuth()


@pytest.fixture
def fake_supabase_client() -> FakeSupabaseClient:
    return FakeSupabaseClient()


@pytest.fixture
def client(fake_supabase_client: FakeSupabaseClient):
    app.dependency_overrides[get_supabase_client] = lambda: fake_supabase_client
    app.dependency_overrides[get_supabase_admin_client] = lambda: fake_supabase_client
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
