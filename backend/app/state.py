"""State in-memory + generator data simulasi. Tidak ada perangkat fisik pada Phase 1."""

import asyncio
from datetime import UTC, datetime

from .schemas import (
    ConnectionState,
    DigitalTwinState,
    HallEffectState,
    PhysicalState,
    SensorsState,
    UltrasonicState,
    VehicleState,
    VirtualState,
)

DEVICE_ID = "mini-car-01"
TICK_SECONDS = 1.0
DETECT_THRESHOLD_CM = 40


class StateStore:
    def __init__(self) -> None:
        self._distance = 120
        self._step = -12
        self._tick = 0
        self._task: asyncio.Task[None] | None = None
        self._state = self._build()

    @property
    def state(self) -> DigitalTwinState:
        return self._state

    def _build(self) -> DigitalTwinState:
        now = datetime.now(UTC).isoformat()
        detected = self._distance < DETECT_THRESHOLD_CM
        rpm = 0.0 if detected else float(40 + (self._tick % 5) * 10)
        return DigitalTwinState(
            device_id=DEVICE_ID,
            timestamp=now,
            source="simulation",
            connection=ConnectionState(status="connected", last_seen=now),
            physical=PhysicalState(
                vehicle=VehicleState(
                    status="stopped" if detected else "moving",
                    direction="stop" if detected else "forward",
                ),
                sensors=SensorsState(
                    ultrasonic=UltrasonicState(
                        detected=detected,
                        distance_cm=round(self._distance),
                    ),
                    hall_effect=HallEffectState(rpm=rpm),
                ),
            ),
            virtual=VirtualState(obstacle_visible=detected),
        )

    def tick(self) -> None:
        self._tick += 1
        self._distance += self._step
        if self._distance <= 15 or self._distance >= 150:
            self._step = -self._step
        self._state = self._build()

    async def _run(self) -> None:
        while True:
            await asyncio.sleep(TICK_SECONDS)
            self.tick()

    def start(self) -> None:
        if self._task is None:
            self._task = asyncio.create_task(self._run())

    async def stop(self) -> None:
        if self._task is None:
            return
        self._task.cancel()
        try:
            await self._task
        except asyncio.CancelledError:
            pass
        self._task = None
