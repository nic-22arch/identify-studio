"""Shared test fixtures.

The API talks to Supabase for both identity (``client.auth``) and data
(``client.table(...)``). Neither is available in CI, so this module provides an
in-memory stand-in for both, wired in through FastAPI dependency overrides.
That lets every endpoint be exercised end-to-end without a live project
(see docs/05-testing.md).
"""

import os
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

os.environ.setdefault("SUPABASE_URL", "https://dummy.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "dummy-anon-key")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "dummy-service-role-key")

import pytest
from fastapi.testclient import TestClient

from app.dependencies import get_supabase_admin_client, get_supabase_client
from app.main import app

# Column defaults mirroring supabase/schema.sql, so inserts made by the services
# come back with the same shape a real Postgres row would have.
TABLE_DEFAULTS: dict[str, dict] = {
    "assessment_attempts": {"status": "in_progress", "completed_at": None},
    "shs_assessment_attempts": {"status": "in_progress", "completed_at": None},
    "assessment_payments": {
        "status": "pending",
        "payment_method": "mtn_momo",
        "reviewed_at": None,
        "reviewed_by": None,
        "admin_note": None,
        "used_at": None,
        "used_attempt_id": None,
    },
    "enrollment_modules": {"status": "not_started"},
    "enrollment_lessons": {"status": "not_started"},
    "mentor_sessions": {
        "status": "scheduled",
        "venue": None,
        "duration_minutes": 60,
        "reminder_sent_at": None,
    },
    "program_modules": {"pathway": None},
    "lessons": {"content_url": None, "order_index": 0},
    "skills": {"pathway": None, "skill_type": None, "order_index": 0},
    "notifications": {"read_at": None},
    "assessment_results": {"secondary_strengths": []},
    "shs_assessment_results": {"secondary_strengths": []},
    "quizzes": {"instructions": None, "max_attempts": None},
    "quiz_submissions": {
        "attempt_number": 1,
        "status": "submitted",
        "score": None,
        "feedback": None,
        "graded_by": None,
        "started_at": None,
        "deadline_at": None,
        "graded_at": None,
    },
    "assignments": {"instructions": None, "rubric": None},
    "assignment_attachments": {"content_type": None},
    "assignment_submissions": {
        "status": "submitted",
        "score": None,
        "feedback": None,
        "graded_by": None,
        "graded_at": None,
    },
    "assignment_submission_attachments": {"content_type": None},
}

# Columns defaulting to now() in the schema.
TIMESTAMP_DEFAULTS: dict[str, list[str]] = {
    "questions": ["created_at"],
    "shs_questions": ["created_at"],
    "assessment_attempts": ["started_at"],
    "shs_assessment_attempts": ["started_at"],
    "assessment_payments": ["submitted_at"],
    "assessment_results": ["computed_at"],
    "shs_assessment_results": ["computed_at"],
    "enrollments": ["enrolled_at"],
    "parent_links": ["created_at"],
    "mentor_links": ["created_at"],
    "session_notes": ["created_at"],
    "notifications": ["created_at"],
    "quizzes": ["created_at"],
    "quiz_submissions": ["submitted_at"],
    "assignments": ["created_at"],
    "assignment_targets": ["created_at"],
    "assignment_attachments": ["uploaded_at"],
    "assignment_submissions": ["submitted_at"],
    "assignment_submission_attachments": ["uploaded_at"],
}

# Tables whose primary key is not a generated ``id`` column.
TABLES_WITHOUT_ID = {
    "assessment_answers",
    "assessment_results",
    "shs_assessment_answers",
    "shs_assessment_results",
}


def _sort_key(row: dict, column: str):
    """Order NULLs first, matching Postgres' default ASC ordering."""
    value = row.get(column)
    return (value is not None, value)


class FakeDatabase:
    """Minimal in-memory postgrest: rows per table plus generated keys."""

    def __init__(self) -> None:
        self.tables: dict[str, list[dict]] = {}
        self._counters: dict[str, int] = {}
        self._clock = datetime(2026, 8, 1, 9, 0, tzinfo=UTC)

    def rows(self, table: str) -> list[dict]:
        return self.tables.setdefault(table, [])

    def _next_id(self, table: str) -> str:
        self._counters[table] = self._counters.get(table, 0) + 1
        return f"{table}-{self._counters[table]}"

    def _now(self) -> str:
        """Monotonic clock so insertion order is also timestamp order."""
        self._clock += timedelta(seconds=1)
        return self._clock.isoformat()

    def insert(self, table: str, payload: dict | list[dict]) -> list[dict]:
        payload_rows = payload if isinstance(payload, list) else [payload]
        inserted = []
        for row in payload_rows:
            record: dict = dict(TABLE_DEFAULTS.get(table, {}))
            for column in TIMESTAMP_DEFAULTS.get(table, []):
                record[column] = self._now()
            if table not in TABLES_WITHOUT_ID:
                record["id"] = self._next_id(table)
            record.update(row)
            self.rows(table).append(record)
            inserted.append(dict(record))
        return inserted

    def upsert(self, table: str, payload: dict | list[dict], on_conflict: list[str]) -> list[dict]:
        payload_rows = payload if isinstance(payload, list) else [payload]
        result = []
        for row in payload_rows:
            existing = next(
                (r for r in self.rows(table) if all(r.get(col) == row.get(col) for col in on_conflict)),
                None,
            )
            if existing is not None:
                existing.update(row)
                result.append(dict(existing))
            else:
                result.extend(self.insert(table, row))
        return result


class FakeQuery:
    """Chainable query builder covering the postgrest calls the services make."""

    def __init__(self, db: FakeDatabase, table: str) -> None:
        self._db = db
        self._table = table
        self._operation = "select"
        self._columns = "*"
        self._payload: dict | list[dict] | None = None
        self._on_conflict: list[str] = []
        self._filters: list[tuple[str, str, object]] = []
        self._order: tuple[str, bool] | None = None
        self._limit: int | None = None

    def select(self, columns: str = "*") -> "FakeQuery":
        self._operation = "select"
        self._columns = columns
        return self

    def insert(self, payload: dict | list[dict]) -> "FakeQuery":
        self._operation = "insert"
        self._payload = payload
        return self

    def upsert(self, payload: dict | list[dict], on_conflict: str | None = None) -> "FakeQuery":
        self._operation = "upsert"
        self._payload = payload
        self._on_conflict = on_conflict.split(",") if on_conflict else []
        return self

    def update(self, values: dict) -> "FakeQuery":
        self._operation = "update"
        self._payload = values
        return self

    def delete(self) -> "FakeQuery":
        self._operation = "delete"
        return self

    def eq(self, column: str, value) -> "FakeQuery":
        self._filters.append(("eq", column, value))
        return self

    def in_(self, column: str, values) -> "FakeQuery":
        self._filters.append(("in", column, list(values)))
        return self

    def order(self, column: str, desc: bool = False) -> "FakeQuery":
        self._order = (column, desc)
        return self

    def limit(self, count: int) -> "FakeQuery":
        self._limit = count
        return self

    def _matches(self, row: dict) -> bool:
        for operator, column, value in self._filters:
            if operator == "eq" and row.get(column) != value:
                return False
            if operator == "in" and row.get(column) not in value:
                return False
        return True

    def _project(self, row: dict) -> dict:
        if self._columns.strip() == "*":
            return dict(row)
        columns = [column.strip() for column in self._columns.split(",")]
        return {column: row.get(column) for column in columns}

    def execute(self) -> SimpleNamespace:
        if self._operation == "insert":
            assert self._payload is not None
            return SimpleNamespace(data=self._db.insert(self._table, self._payload))

        if self._operation == "upsert":
            assert self._payload is not None
            return SimpleNamespace(data=self._db.upsert(self._table, self._payload, self._on_conflict))

        rows = self._db.rows(self._table)
        matched = [row for row in rows if self._matches(row)]

        if self._operation == "update":
            assert isinstance(self._payload, dict)
            for row in matched:
                row.update(self._payload)
            return SimpleNamespace(data=[dict(row) for row in matched])

        if self._operation == "delete":
            self._db.tables[self._table] = [row for row in rows if row not in matched]
            return SimpleNamespace(data=[dict(row) for row in matched])

        if self._order is not None:
            column, desc = self._order
            matched = sorted(matched, key=lambda row: _sort_key(row, column), reverse=desc)
        if self._limit is not None:
            matched = matched[: self._limit]
        return SimpleNamespace(data=[self._project(row) for row in matched])


class FakeAdmin:
    """Stand-in for ``client.auth.admin`` (service-role operations)."""

    def __init__(self, auth: "FakeAuth") -> None:
        self._auth = auth

    def sign_out(self, jwt: str, scope: str = "global") -> None:
        self._auth.signed_out_tokens.append(jwt)

    def list_users(self) -> list[SimpleNamespace]:
        return [_as_user(record) for record in self._auth.users_by_id.values()]

    def create_user(self, attributes: dict) -> SimpleNamespace:
        email = attributes["email"]
        if email in self._auth.users_by_email:
            raise Exception("A user with this email address has already been registered")
        record = self._auth.add_user(
            email=email,
            password=attributes.get("password", "generated-password"),
            metadata=dict(attributes.get("user_metadata", {})),
            app_metadata=dict(attributes.get("app_metadata", {})),
        )
        return SimpleNamespace(user=_as_user(record))

    def get_user_by_id(self, user_id: str) -> SimpleNamespace:
        record = self._auth.users_by_id.get(user_id)
        if record is None:
            raise Exception("User not found")
        return SimpleNamespace(user=_as_user(record))

    def update_user_by_id(self, user_id: str, attributes: dict) -> SimpleNamespace:
        record = self._auth.users_by_id.get(user_id)
        if record is None:
            raise Exception("User not found")
        if "user_metadata" in attributes:
            record["user_metadata"] = dict(attributes["user_metadata"])
        if "app_metadata" in attributes:
            record["app_metadata"] = dict(attributes["app_metadata"])
        if "password" in attributes:
            record["password"] = attributes["password"]
        if "ban_duration" in attributes:
            record["ban_duration"] = attributes["ban_duration"]
        return SimpleNamespace(user=_as_user(record))

    def delete_user(self, user_id: str, should_soft_delete: bool = False) -> None:
        record = self._auth.users_by_id.pop(user_id, None)
        if record is None:
            raise Exception("User not found")
        self._auth.users_by_email.pop(record["email"], None)
        self._auth.users_by_token.pop(record["token"], None)

    def invite_user_by_email(self, email: str, options: dict | None = None) -> SimpleNamespace:
        self._auth.invited_emails.append(email)
        record = self._auth.users_by_email.get(email)
        if record is None:
            record = self._auth.add_user(email=email, password="invited", metadata={})
        return SimpleNamespace(user=_as_user(record))


def _as_user(record: dict) -> SimpleNamespace:
    return SimpleNamespace(
        id=record["id"],
        email=record["email"],
        user_metadata=record["user_metadata"],
        app_metadata=record.get("app_metadata", {}),
        email_confirmed_at=record.get("email_confirmed_at"),
    )


class FakeAuth:
    def __init__(self) -> None:
        self.users_by_id: dict[str, dict] = {}
        self.users_by_email: dict[str, dict] = {}
        self.users_by_token: dict[str, dict] = {}
        self.signed_out_tokens: list[str] = []
        self.invited_emails: list[str] = []
        self.admin = FakeAdmin(self)

    def add_user(
        self,
        email: str,
        password: str,
        metadata: dict,
        email_confirmed: bool = True,
        app_metadata: dict | None = None,
    ) -> dict:
        """Create a user directly, bypassing `RegisterRequest`/`sign_up`. Defaults to
        already-confirmed so the existing role fixtures (student/mentor/admin/etc.)
        don't need touching â€” only `sign_up` (the real self-registration path)
        defaults to unconfirmed, matching a real fresh signup."""
        token = f"token-{email}"
        record = {
            "id": f"user-{len(self.users_by_id) + 1}",
            "email": email,
            "password": password,
            "user_metadata": metadata,
            "app_metadata": dict(app_metadata or {}),
            "token": token,
            "email_confirmed_at": "2026-01-01T00:00:00+00:00" if email_confirmed else None,
        }
        self.users_by_id[record["id"]] = record
        self.users_by_email[email] = record
        self.users_by_token[token] = record
        return record

    def confirm_email(self, user_id: str) -> None:
        """Test helper â€” simulates the user clicking Supabase's confirmation link."""
        self.users_by_id[user_id]["email_confirmed_at"] = "2026-01-01T00:00:00+00:00"

    def sign_up(self, credentials: dict) -> SimpleNamespace:
        email = credentials["email"]
        if email in self.users_by_email:
            return SimpleNamespace(user=None, session=None)

        record = self.add_user(
            email=email,
            password=credentials["password"],
            metadata=dict(credentials["options"]["data"]),
            email_confirmed=False,
        )
        return SimpleNamespace(
            user=_as_user(record),
            session=SimpleNamespace(access_token=record["token"]),
        )

    def sign_in_with_password(self, credentials: dict) -> SimpleNamespace:
        record = self.users_by_email.get(credentials["email"])
        if record is None or record["password"] != credentials["password"]:
            raise Exception("Invalid login credentials")
        return SimpleNamespace(
            user=_as_user(record),
            session=SimpleNamespace(access_token=record["token"]),
        )

    def get_user(self, token: str) -> SimpleNamespace:
        record = self.users_by_token.get(token)
        if record is None:
            raise Exception("Invalid or expired token.")
        return SimpleNamespace(user=_as_user(record))


class FakeBucketProxy:
    """Stand-in for a single-bucket handle (``client.storage.from_(id)``)."""

    def __init__(self, storage: "FakeStorage", bucket_id: str) -> None:
        self._storage = storage
        self._bucket_id = bucket_id

    def upload(self, path: str, file: bytes, file_options: dict | None = None) -> None:
        self._storage.uploads[f"{self._bucket_id}/{path}"] = file

    def get_public_url(self, path: str) -> str:
        return f"https://dummy.supabase.co/storage/v1/object/public/{self._bucket_id}/{path}"

    def create_signed_url(self, path: str, expires_in: int) -> dict:
        # Real supabase-py's SignedUrlResponse TypedDict carries both key
        # casings (signedURL/signedUrl) with the same value.
        url = (
            f"https://dummy.supabase.co/storage/v1/object/sign/"
            f"{self._bucket_id}/{path}?token=fake&expires_in={expires_in}"
        )
        return {"signedURL": url, "signedUrl": url}

    def remove(self, paths: list[str]) -> None:
        for path in paths:
            self._storage.uploads.pop(f"{self._bucket_id}/{path}", None)


class FakeStorage:
    """Stand-in for ``client.storage`` (Supabase Storage buckets)."""

    def __init__(self) -> None:
        self.uploads: dict[str, bytes] = {}
        self.buckets: list[str] = []

    def create_bucket(self, bucket_id: str, name: str | None = None, options: dict | None = None) -> dict:
        self.buckets.append(bucket_id)
        return {"name": bucket_id}

    def from_(self, bucket_id: str) -> FakeBucketProxy:
        return FakeBucketProxy(self, bucket_id)


class FakeRPCQuery:
    """Simulate the paid-assessment database function in local tests."""

    def __init__(self, db: FakeDatabase, name: str, params: dict) -> None:
        self._db = db
        self._name = name
        self._params = params

    def execute(self) -> SimpleNamespace:
        if self._name != "start_paid_assessment":
            raise NotImplementedError(f"Unsupported fake RPC: {self._name}")

        student_id = self._params["p_student_id"]
        assessment_type = self._params["p_assessment_type"]

        if assessment_type not in ("core", "shs"):
            raise Exception("Invalid assessment type")

        if assessment_type == "shs" and not any(
            row.get("student_id") == student_id
            and row.get("status") == "completed"
            for row in self._db.rows("assessment_attempts")
        ):
            raise Exception(
                "Complete the core IDENTIFY assessment before starting SHS"
            )

        # Resume an existing attempt before requiring another payment.
        table = (
            "assessment_attempts"
            if assessment_type == "core"
            else "shs_assessment_attempts"
        )
        existing_attempts = [
            row for row in self._db.rows(table)
            if row.get("student_id") == student_id
            and row.get("status") == "in_progress"
        ]

        if existing_attempts:
            attempt = existing_attempts[0]
            linked_payment = next(
                (
                    row for row in self._db.rows("assessment_payments")
                    if row.get("used_attempt_id") == attempt["id"]
                ),
                None,
            )

            if linked_payment is None:
                raise Exception(
                    "Existing in-progress attempt has no linked payment"
                )

            return SimpleNamespace(data={
                "attempt_id": attempt["id"],
                "payment_id": linked_payment["id"],
                "assessment_type": assessment_type,
            })

        eligible = [
            row for row in self._db.rows("assessment_payments")
            if row.get("student_id") == student_id
            and row.get("assessment_type") == assessment_type
            and row.get("status") == "approved"
            and row.get("used_at") is None
        ]
        eligible.sort(
            key=lambda row: (
                row.get("reviewed_at") or "",
                row.get("submitted_at") or "",
            ),
            reverse=True,
        )

        if not eligible:
            raise Exception("No approved unused payment is available")

        payment = eligible[0]
        table = (
            "assessment_attempts"
            if assessment_type == "core"
            else "shs_assessment_attempts"
        )
        attempt = self._db.insert(
            table,
            {"student_id": student_id, "status": "in_progress"},
        )[0]

        payment["used_at"] = self._db._now()
        payment["used_attempt_id"] = attempt["id"]

        return SimpleNamespace(data={
            "attempt_id": attempt["id"],
            "payment_id": payment["id"],
            "assessment_type": assessment_type,
        })


class FakeSupabaseClient:
    def __init__(self, db: FakeDatabase) -> None:
        self.auth = FakeAuth()
        self.storage = FakeStorage()
        self.db = db

    def table(self, name: str) -> FakeQuery:
        return FakeQuery(self.db, name)

    def rpc(self, name: str, params: dict) -> FakeRPCQuery:
        return FakeRPCQuery(self.db, name, params)


class Seeder:
    """Row factories so tests can arrange state without hand-writing dicts."""

    def __init__(self, db: FakeDatabase) -> None:
        self.db = db

    def approved_payment(
        self,
        student_id: str,
        assessment_type: str = "core",
        amount_g: str = "25.00",
    ) -> dict:
        """Create a verified, unused payment for assessment-flow tests."""
        return self.db.insert(
            "assessment_payments",
            {
                "student_id": student_id,
                "assessment_type": assessment_type,
                "amount_g": amount_g,
                "payment_method": "mtn_momo",
                "transaction_reference": (
                    f"TEST-{assessment_type}-{student_id}-"
                    f"{len(self.db.rows('assessment_payments')) + 1}"
                ),
                "status": "approved",
                "reviewed_at": self.db._now(),
                "reviewed_by": "test-admin",
            },
        )[0]

    def question(self, text: str = "Question", **pathway_weights: float) -> dict:
        return self.db.insert(
            "questions",
            {"text": text, "question_type": "likert", "pathway_weights": pathway_weights},
        )[0]

    def mc_question(self, text: str = "Question", **option_pathway: str) -> dict:
        """Builds a multiple-choice question with one option per `option_id=pathway` kwarg,
        e.g. `mc_question("Pick one", opt_a="smet", opt_b="creative_art")`."""
        options = [
            {"id": option_id, "label": option_id, "pathway_weights": {pathway: 1.0}}
            for option_id, pathway in option_pathway.items()
        ]
        return self.db.insert(
            "questions",
            {"text": text, "question_type": "multiple_choice", "pathway_weights": {}, "options": options},
        )[0]

    def program_module(
        self, module_name: str, module_type: str = "mandatory", pathway: str | None = None
    ) -> dict:
        return self.db.insert(
            "program_modules",
            {"module_name": module_name, "module_type": module_type, "pathway": pathway},
        )[0]

    def lesson(self, module_id: str, title: str = "Lesson", order_index: int = 0) -> dict:
        return self.db.insert(
            "lessons", {"module_id": module_id, "title": title, "order_index": order_index}
        )[0]

    def skill(
        self,
        skill_name: str = "Skill",
        pathway: str | None = None,
        skill_type: str | None = None,
        order_index: int = 0,
    ) -> dict:
        return self.db.insert(
            "skills",
            {
                "skill_name": skill_name,
                "pathway": pathway,
                "skill_type": skill_type,
                "order_index": order_index,
            },
        )[0]

    def attempt(self, student_id: str, status: str = "in_progress", **extra) -> dict:
        return self.db.insert(
            "assessment_attempts", {"student_id": student_id, "status": status, **extra}
        )[0]

    def answer(
        self,
        attempt_id: str,
        question_id: str,
        response_value: float | None = None,
        selected_option_id: str | None = None,
    ) -> dict:
        return self.db.insert(
            "assessment_answers",
            {
                "attempt_id": attempt_id,
                "question_id": question_id,
                "response_value": response_value,
                "selected_option_id": selected_option_id,
            },
        )[0]

    def shs_question(self, text: str = "Question", **track_weights: float) -> dict:
        return self.db.insert(
            "shs_questions",
            {"text": text, "question_type": "likert", "track_weights": track_weights},
        )[0]

    def shs_mc_question(self, text: str = "Question", **option_track: str) -> dict:
        options = [
            {"id": option_id, "label": option_id, "track_weights": {track: 1.0}}
            for option_id, track in option_track.items()
        ]
        return self.db.insert(
            "shs_questions",
            {"text": text, "question_type": "multiple_choice", "track_weights": {}, "options": options},
        )[0]

    def shs_attempt(self, student_id: str, status: str = "in_progress", **extra) -> dict:
        return self.db.insert(
            "shs_assessment_attempts", {"student_id": student_id, "status": status, **extra}
        )[0]

    def shs_answer(
        self,
        attempt_id: str,
        question_id: str,
        response_value: float | None = None,
        selected_option_id: str | None = None,
    ) -> dict:
        return self.db.insert(
            "shs_assessment_answers",
            {
                "attempt_id": attempt_id,
                "question_id": question_id,
                "response_value": response_value,
                "selected_option_id": selected_option_id,
            },
        )[0]

    def result(self, attempt_id: str, primary_pathway: str = "smet", **scores) -> dict:
        row = {
            "attempt_id": attempt_id,
            "smet_score": 0.0,
            "music_and_movement_score": 0.0,
            "academia_score": 0.0,
            "creative_art_score": 0.0,
            "primary_pathway": primary_pathway,
            "secondary_strengths": [],
        }
        row.update(scores)
        return self.db.insert("assessment_results", row)[0]

    def enrollment(
        self, student_id: str, attempt_id: str, primary_pathway: str = "smet"
    ) -> dict:
        return self.db.insert(
            "enrollments",
            {
                "student_id": student_id,
                "attempt_id": attempt_id,
                "primary_pathway": primary_pathway,
            },
        )[0]

    def enrollment_module(
        self,
        enrollment_id: str,
        module_name: str = "Public Speaking",
        module_type: str = "mandatory",
        status: str = "not_started",
    ) -> dict:
        return self.db.insert(
            "enrollment_modules",
            {
                "enrollment_id": enrollment_id,
                "module_name": module_name,
                "module_type": module_type,
                "status": status,
            },
        )[0]

    def enrollment_lesson(
        self,
        enrollment_module_id: str,
        title: str = "Lesson 1",
        lesson_id: str = "lessons-1",
        status: str = "not_started",
    ) -> dict:
        return self.db.insert(
            "enrollment_lessons",
            {
                "enrollment_module_id": enrollment_module_id,
                "lesson_id": lesson_id,
                "title": title,
                "status": status,
            },
        )[0]

    def mentor_session(
        self,
        mentor_id: str,
        student_id: str = "student-1",
        scheduled_at: str = "2026-08-10T10:00:00+00:00",
        venue: str | None = "Room A",
        status: str = "scheduled",
        duration_minutes: int = 60,
    ) -> dict:
        return self.db.insert(
            "mentor_sessions",
            {
                "mentor_id": mentor_id,
                "student_id": student_id,
                "scheduled_at": scheduled_at,
                "venue": venue,
                "status": status,
                "duration_minutes": duration_minutes,
            },
        )[0]

    def parent_link(self, parent_id: str, student_id: str) -> dict:
        return self.db.insert(
            "parent_links", {"parent_id": parent_id, "student_id": student_id}
        )[0]

    def mentor_link(self, mentor_id: str, student_id: str) -> dict:
        return self.db.insert(
            "mentor_links", {"mentor_id": mentor_id, "student_id": student_id}
        )[0]

    def quiz(
        self,
        lesson_id: str,
        title: str = "Quiz",
        instructions: str | None = None,
        questions: list[dict] | None = None,
        max_attempts: int | None = None,
    ) -> dict:
        return self.db.insert(
            "quizzes",
            {
                "lesson_id": lesson_id,
                "title": title,
                "instructions": instructions,
                "questions": questions if questions is not None else [],
                "max_attempts": max_attempts,
            },
        )[0]

    def quiz_submission(
        self,
        quiz_id: str,
        student_id: str,
        answers: dict | None = None,
        attempt_number: int = 1,
        **extra,
    ) -> dict:
        return self.db.insert(
            "quiz_submissions",
            {
                "quiz_id": quiz_id,
                "student_id": student_id,
                "answers": answers if answers is not None else {},
                "attempt_number": attempt_number,
                **extra,
            },
        )[0]

    def notification(
        self, user_id: str, event_type: str = "assessment_scored", message: str = "Ready", **extra
    ) -> dict:
        return self.db.insert(
            "notifications",
            {"user_id": user_id, "event_type": event_type, "message": message, **extra},
        )[0]

    def assignment(
        self,
        mentor_id: str,
        title: str = "Assignment",
        instructions: str | None = None,
        rubric: str | None = None,
        due_date: str = "2026-09-01T00:00:00+00:00",
    ) -> dict:
        return self.db.insert(
            "assignments",
            {
                "mentor_id": mentor_id,
                "title": title,
                "instructions": instructions,
                "rubric": rubric,
                "due_date": due_date,
            },
        )[0]

    def assignment_target(self, assignment_id: str, student_id: str) -> dict:
        return self.db.insert(
            "assignment_targets", {"assignment_id": assignment_id, "student_id": student_id}
        )[0]

    def assignment_attachment(
        self, assignment_id: str, file_name: str = "reading.pdf", **extra
    ) -> dict:
        return self.db.insert(
            "assignment_attachments",
            {
                "assignment_id": assignment_id,
                "file_path": f"{assignment_id}/{file_name}",
                "file_name": file_name,
                "content_type": "application/pdf",
                **extra,
            },
        )[0]

    def assignment_submission(self, assignment_id: str, student_id: str, **extra) -> dict:
        return self.db.insert(
            "assignment_submissions",
            {"assignment_id": assignment_id, "student_id": student_id, **extra},
        )[0]


@pytest.fixture
def db() -> FakeDatabase:
    return FakeDatabase()


@pytest.fixture
def seed(db: FakeDatabase) -> Seeder:
    return Seeder(db)


@pytest.fixture
def fake_supabase_client(db: FakeDatabase) -> FakeSupabaseClient:
    return FakeSupabaseClient(db)


@pytest.fixture
def client(fake_supabase_client: FakeSupabaseClient, monkeypatch):
    app.dependency_overrides[get_supabase_client] = lambda: fake_supabase_client
    app.dependency_overrides[get_supabase_admin_client] = lambda: fake_supabase_client
    # notification_service builds an admin client directly (not via FastAPI's
    # Depends, since notify() isn't request-scoped) â€” patch the same accessor
    # at the module level so it also resolves to the fake client in tests.
    monkeypatch.setattr(
        "app.dependencies.get_supabase_admin_client", lambda: fake_supabase_client
    )
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def make_user(fake_supabase_client: FakeSupabaseClient):
    """Create a user of any role and return their id plus auth headers."""

    def _make(
        role: str | None,
        full_name: str = "Test User",
        email: str | None = None,
        approved: bool = True,
        email_confirmed: bool = True,
    ):
        index = len(fake_supabase_client.auth.users_by_id) + 1
        email = email or f"{role or 'roleless'}{index}@example.com"
        metadata: dict = {"full_name": full_name, "approved": approved}
        if role is not None:
            metadata["role"] = role
        record = fake_supabase_client.auth.add_user(
            email=email,
            password="longenough",
            metadata=metadata,
            email_confirmed=email_confirmed,
            app_metadata={
                **({"role": role} if role is not None else {}),
                "approved": approved,
            },
        )
        return SimpleNamespace(
            id=record["id"],
            email=email,
            token=record["token"],
            headers={"Authorization": f"Bearer {record['token']}"},
        )

    return _make


@pytest.fixture
def student(make_user):
    return make_user("student", full_name="Ama Student")


@pytest.fixture
def parent(make_user):
    return make_user("parent", full_name="Kofi Parent")


@pytest.fixture
def mentor(make_user):
    return make_user("mentor", full_name="Esi Mentor")


@pytest.fixture
def admin(make_user):
    return make_user("admin", full_name="Yaw Admin")


@pytest.fixture
def pending_mentor(make_user):
    return make_user("mentor", full_name="Pending Mentor", approved=False)
