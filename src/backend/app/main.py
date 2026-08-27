from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from postgrest.exceptions import APIError

from app.api.v1.router import router
from app.config import get_settings
from app.dependencies import get_supabase_admin_client
from app.services.assignment_service import ASSIGNMENT_BUCKET
from app.services.user_service import AVATAR_BUCKET

# Postgres RLS error code for "new row violates row-level security policy" /
# "permission denied for table" — surfaces as an unhandled postgrest APIError
# whenever a write is rejected by a policy the caller doesn't own (e.g. one
# student trying to write another's assessment answers). Map it to 403 rather
# than letting it bubble up as a 500.
_RLS_DENIED_CODES = {"42501"}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        get_supabase_admin_client().storage.create_bucket(AVATAR_BUCKET, options={"public": True})
    except Exception:
        pass  # bucket already exists, or Supabase isn't reachable in this environment
    try:
        # Private — unlike avatars, this holds schoolwork belonging to minors
        # (NFR-005); reads go through a short-lived signed URL, not a public one.
        get_supabase_admin_client().storage.create_bucket(
            ASSIGNMENT_BUCKET, options={"public": False}
        )
    except Exception:
        pass
    yield


app = FastAPI(
    title="Identify Studio Engine API",
    version="0.1.0",
    description="Backend API for the Identify Studio Engine academic diagnostic system",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(APIError)
async def postgrest_error_handler(_request: Request, exc: APIError) -> JSONResponse:
    if exc.code in _RLS_DENIED_CODES:
        return JSONResponse(
            status_code=status.HTTP_403_FORBIDDEN,
            content={"detail": "You don't have permission to do that."},
        )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal server error."},
    )


app.include_router(router)
