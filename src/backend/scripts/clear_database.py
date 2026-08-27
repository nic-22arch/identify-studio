"""Clears transactional/test data out of a real Supabase project ahead of deployment.

This talks to whatever project `src/backend/.env` points at — there is no separate
"test" project, so it is the live/shared one. NOT run automatically by anything;
review the dry-run output carefully before ever passing --confirm.

Tables are split into three buckets:

- TRANSACTIONAL (cleared whenever --confirm is passed): assessment attempts/
  answers/results, enrollments, mentor sessions/notes, parent/mentor links,
  notifications, quiz submissions, assignments + their targets/attachments/
  submissions, and the parallel SHS assessment tables. This is the stuff that
  accumulates from people using/testing the app.
- CATALOG (kept unless --include-catalog is passed): questions, shs_questions,
  program_modules, lessons, skills, quizzes — admin-authored content. A fresh
  deploy usually still wants this content in place, not wiped, so it's opt-in.
- USERS / STORAGE (each its own opt-in flag): auth.users accounts, and files in
  the `assignment-files` / `avatars` storage buckets. Both are separate systems
  from the Postgres tables above and are left alone unless asked for.

Deletion goes child-before-parent by hand (Postgres FKs here mostly aren't
ON DELETE CASCADE — see supabase/schema.sql) so nothing hits a foreign-key error
partway through.

Usage (from src/backend):

    python -m scripts.clear_database                        # dry run — row counts only, deletes nothing
    python -m scripts.clear_database --confirm               # clears TRANSACTIONAL tables
    python -m scripts.clear_database --confirm --include-catalog
    python -m scripts.clear_database --confirm --include-users     # also deletes every login
    python -m scripts.clear_database --confirm --include-storage   # also deletes every uploaded file
"""

import argparse

from postgrest.exceptions import APIError

from app.config import get_settings
from app.dependencies import get_supabase_admin_client

NIL_UUID = "00000000-0000-0000-0000-000000000000"

# PostgREST's "table/view not found in schema cache" code — happens when
# supabase/schema.sql hasn't been applied to this project yet for a given
# table (schema.sql and the live project can drift; see AI_USAGE_LOG/memory).
_TABLE_NOT_FOUND = "PGRST205"

# (table, not-null column) — child-before-parent order so no delete is blocked
# by a foreign key still pointing at it.
TRANSACTIONAL_TABLES: list[tuple[str, str]] = [
    ("assessment_answers", "question_id"),
    ("assessment_results", "attempt_id"),
    ("enrollment_lessons", "id"),
    ("enrollment_modules", "id"),
    ("enrollments", "id"),
    ("assessment_attempts", "id"),
    ("session_notes", "id"),
    ("mentor_sessions", "id"),
    ("mentor_links", "id"),
    ("parent_links", "id"),
    ("notifications", "id"),
    ("quiz_submissions", "id"),
    ("assignment_submission_attachments", "id"),
    ("assignment_submissions", "id"),
    ("assignment_attachments", "id"),
    ("assignment_targets", "id"),
    ("assignments", "id"),
    ("shs_assessment_answers", "question_id"),
    ("shs_assessment_results", "attempt_id"),
    ("shs_assessment_attempts", "id"),
]

CATALOG_TABLES: list[tuple[str, str]] = [
    ("quizzes", "id"),
    ("lessons", "id"),
    ("program_modules", "id"),
    ("skills", "id"),
    ("questions", "id"),
    ("shs_questions", "id"),
]

STORAGE_BUCKETS = ["assignment-files", "avatars"]


def _count(client, table: str) -> int | None:
    """Returns None if the table doesn't exist on this project yet."""
    try:
        response = client.table(table).select("*", count="exact").limit(1).execute()
    except APIError as exc:
        if exc.code == _TABLE_NOT_FOUND:
            return None
        raise
    return response.count or 0


def _delete_all(client, table: str, not_null_column: str) -> int | None:
    """Returns None if the table doesn't exist on this project yet."""
    try:
        response = client.table(table).delete().neq(not_null_column, NIL_UUID).execute()
    except APIError as exc:
        if exc.code == _TABLE_NOT_FOUND:
            return None
        raise
    return len(response.data)


def _list_all_users(client) -> list:
    users = []
    page = 1
    while True:
        batch = client.auth.admin.list_users(page=page, per_page=200)
        if not batch:
            break
        users.extend(batch)
        page += 1
    return users


def _clear_storage_bucket(client, bucket: str) -> int:
    files = client.storage.from_(bucket).list()
    paths = [f["name"] for f in files]
    if paths:
        client.storage.from_(bucket).remove(paths)
    return len(paths)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Clear test/transactional data from the configured Supabase project.",
    )
    parser.add_argument(
        "--confirm", action="store_true",
        help="Actually delete. Without this flag, only a dry-run row count is printed.",
    )
    parser.add_argument(
        "--include-catalog", action="store_true",
        help="Also clear admin-authored content (questions, quizzes, program modules, lessons, skills).",
    )
    parser.add_argument(
        "--include-users", action="store_true",
        help="Also delete every Supabase Auth user. Irreversible — wipes every login.",
    )
    parser.add_argument(
        "--include-storage", action="store_true",
        help="Also delete every file in the assignment-files and avatars storage buckets.",
    )
    args = parser.parse_args()

    settings = get_settings()
    client = get_supabase_admin_client()

    tables = list(TRANSACTIONAL_TABLES)
    if args.include_catalog:
        tables += CATALOG_TABLES

    print(f"Target project: {settings.supabase_url}")
    print()

    if not args.confirm:
        print("DRY RUN (pass --confirm to actually delete). Current row counts:")
        for table, _ in tables:
            count = _count(client, table)
            label = str(count) if count is not None else "table not found — schema not applied yet"
            print(f"  {table}: {label}")
        if args.include_users:
            print(f"  auth.users: {len(_list_all_users(client))}")
        if args.include_storage:
            for bucket in STORAGE_BUCKETS:
                print(f"  storage/{bucket}: {len(client.storage.from_(bucket).list())} file(s)")
        return

    print("Deleting...")
    for table, column in tables:
        deleted = _delete_all(client, table, column)
        label = f"deleted {deleted} row(s)" if deleted is not None else "table not found — schema not applied yet, skipped"
        print(f"  {table}: {label}")

    if args.include_storage:
        for bucket in STORAGE_BUCKETS:
            removed = _clear_storage_bucket(client, bucket)
            print(f"  storage/{bucket}: removed {removed} file(s)")

    if args.include_users:
        users = _list_all_users(client)
        for user in users:
            client.auth.admin.delete_user(user.id)
        print(f"  auth.users: deleted {len(users)} user(s)")

    print("Done.")


if __name__ == "__main__":
    main()
