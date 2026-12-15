"""Entrypoint backend. Jalankan dari backend/: uv run uvicorn app.main:app --reload --port 8000."""

import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import aiomqtt
from fastapi import FastAPI, HTTPException

from .mqtt import MqttIngest, publish_command
from .schemas import CommandPayload, DigitalTwinState
from .state import StateStore

store = StateStore()
ingest = MqttIngest(store)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    store.start()
    mqtt_task = asyncio.create_task(ingest.run())
    try:
        yield
    finally:
        mqtt_task.cancel()
        try:
            await mqtt_task
        except asyncio.CancelledError:
            pass
        await store.stop()


app = FastAPI(title="Digital Twin Mini Smart Car API", lifespan=lifespan)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/state", response_model=DigitalTwinState)
def get_state() -> DigitalTwinState:
    return store.state


@app.post("/api/command")
async def send_command(command: CommandPayload) -> dict[str, str]:
    try:
        await publish_command(command.direction)
    except aiomqtt.MqttError as exc:
        raise HTTPException(status_code=503, detail="Broker MQTT tidak tersedia") from exc
    return {"direction": command.direction}
