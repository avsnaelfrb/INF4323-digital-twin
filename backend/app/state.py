"""State in-memory. Simulasi berjalan sampai telemetry perangkat pertama masuk."""

import asyncio
from datetime import UTC, datetime

from .schemas import (
    ConnectionState,
    DigitalTwinState,
    HallEffectState,
    PhysicalState,
    SensorsState,
    TelemetryPayload,
    UltrasonicState,
    VehicleState,
    VirtualState,
)

DEVICE_ID = "mini-car-01"
TICK_SECONDS = 1.0
DETECT_THRESHOLD_CM = 40
STALE_AFTER_SECONDS = 5.0


def _now() -> datetime:
    return datetime.now(UTC)


class StateStore:
    def __init__(self) -> None:
        self._source = "simulation"
        self._distance = 120
        self._step = -12
        self._tick = 0
        self._last_seen: datetime | None = None
        self._task: asyncio.Task[None] | None = None
        self._state = self._build_simulation()

    @property
    def state(self) -> DigitalTwinState:
        return self._state

    def _build_simulation(self) -> DigitalTwinState:
        now = _now().isoformat()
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

    def _build_physical(self) -> DigitalTwinState:
        now = _now()
        stale = (
            self._last_seen is None
            or (now - self._last_seen).total_seconds() > STALE_AFTER_SECONDS
        )
        distance = None if stale else self._distance
        detected = None if distance is None else distance < DETECT_THRESHOLD_CM
        return DigitalTwinState(
            device_id=DEVICE_ID,
            timestamp=now.isoformat(),
            source="physical",
            connection=ConnectionState(
                status="disconnected" if stale else "connected",
                last_seen=self._last_seen.isoformat() if self._last_seen else None,
            ),
            physical=PhysicalState(
                # Belum ada kontrol motor, jadi kendaraan fisik selalu idle/stop.
                vehicle=VehicleState(status="idle", direction="stop"),
                sensors=SensorsState(
                    ultrasonic=UltrasonicState(
                        detected=detected,
                        distance_cm=None if distance is None else round(distance),
                    ),
                    # Sensor hall effect belum terpasang.
                    hall_effect=HallEffectState(rpm=None),
                ),
            ),
            virtual=VirtualState(obstacle_visible=bool(detected)),
        )

    def apply_telemetry(self, payload: TelemetryPayload) -> None:
        self._source = "physical"
        self._distance = payload.distance_cm
        self._last_seen = _now()
        self._state = self._build_physical()

    def tick(self) -> None:
        if self._source == "physical":
            self._state = self._build_physical()
            return
        self._tick += 1
        self._distance += self._step
        if self._distance <= 15 or self._distance >= 150:
            self._step = -self._step
        self._state = self._build_simulation()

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
