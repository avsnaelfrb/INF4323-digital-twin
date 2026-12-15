"""Subscriber MQTT: telemetry perangkat -> StateStore (PROJECT.md §5.3)."""

import asyncio
import logging
import os

import aiomqtt
from pydantic import ValidationError

from .schemas import TelemetryPayload
from .state import StateStore

logger = logging.getLogger("uvicorn.error")

MQTT_HOST = os.getenv("MQTT_HOST", "127.0.0.1")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
TELEMETRY_TOPIC = "mini-car/telemetry"
COMMAND_TOPIC = "mini-car/command"
RECONNECT_SECONDS = 2.0


async def publish_command(direction: str) -> None:
    """Kirim perintah arah ke perangkat. Koneksi dibuat per perintah (frekuensi rendah)."""
    async with aiomqtt.Client(hostname=MQTT_HOST, port=MQTT_PORT) as client:
        await client.publish(COMMAND_TOPIC, payload=direction, qos=1)


class MqttIngest:
    def __init__(self, store: StateStore) -> None:
        self._store = store

    async def run(self) -> None:
        while True:
            try:
                async with aiomqtt.Client(
                    hostname=MQTT_HOST, port=MQTT_PORT
                ) as client:
                    await client.subscribe(TELEMETRY_TOPIC)
                    logger.info(
                        "MQTT terhubung ke %s:%s, topik %s",
                        MQTT_HOST,
                        MQTT_PORT,
                        TELEMETRY_TOPIC,
                    )
                    async for message in client.messages:
                        self._handle(message.payload)
            except aiomqtt.MqttError as exc:
                logger.warning(
                    "MQTT terputus (%s), coba lagi dalam %.0f detik",
                    exc,
                    RECONNECT_SECONDS,
                )
                await asyncio.sleep(RECONNECT_SECONDS)

    def _handle(self, payload: str | bytes) -> None:
        try:
            telemetry = TelemetryPayload.model_validate_json(payload)
        except ValidationError:
            logger.warning("Payload telemetry tidak valid: %r", payload)
            return
        self._store.apply_telemetry(telemetry)
