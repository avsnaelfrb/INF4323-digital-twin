"""Entrypoint backend Phase 1. Jalankan dari backend/: uv run uvicorn app.main:app --reload --port 8000."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from .schemas import DigitalTwinState
from .state import StateStore

store = StateStore()


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    store.start()
    try:
        yield
    finally:
        await store.stop()


app = FastAPI(title="Digital Twin Mini Smart Car API", lifespan=lifespan)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/state", response_model=DigitalTwinState)
def get_state() -> DigitalTwinState:
    return store.state
