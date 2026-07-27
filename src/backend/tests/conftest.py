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
        self._users: dict[str, str] = {}
        self.signed_out_tokens: list[str] = []
        self.admin = FakeAdmin(self)

    def sign_up(self, credentials: dict) -> SimpleNamespace:
        email = credentials["email"]
        password = credentials["password"]
        full_name = credentials["options"]["data"]["full_name"]
        if email in self._users:
            return SimpleNamespace(user=None, session=None)
        self._users[email] = password
        user = SimpleNamespace(id="user-1", email=email, user_metadata={"full_name": full_name})
        session = SimpleNamespace(access_token="fake-access-token")
        return SimpleNamespace(user=user, session=session)

    def sign_in_with_password(self, credentials: dict) -> SimpleNamespace:
        email = credentials["email"]
        password = credentials["password"]
        if self._users.get(email) != password:
            raise Exception("Invalid login credentials")
        user = SimpleNamespace(id="user-1", email=email, user_metadata={"full_name": "Test User"})
        session = SimpleNamespace(access_token="fake-access-token")
        return SimpleNamespace(user=user, session=session)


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
