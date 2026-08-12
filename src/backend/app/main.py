from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import router
from app.config import get_settings
from app.dependencies import get_supabase_admin_client
from app.services.user_service import AVATAR_BUCKET


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        get_supabase_admin_client().storage.create_bucket(AVATAR_BUCKET, options={"public": True})
    except Exception:
        pass  # bucket already exists, or Supabase isn't reachable in this environment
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

app.include_router(router)
