"""State in-memory. Simulasi berjalan sampai telemetry perangkat pertama masuk."""

import asyncio
from datetime import UTC, datetime

from .schemas import (
    ConnectionState,
    DigitalTwinState,
    Direction,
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
# Pola arah mode simulasi, 3 detik per langkah, supaya animasi kiri/kanan ikut terlihat.
SIM_DIRECTIONS: tuple[Direction, ...] = (
    "forward",
    "forward",
    "left",
    "forward",
    "right",
    "backward",
    "stop",
)
SIM_STEPS_PER_DIRECTION = 3
# Jarak simulasi mengikuti arah: maju mendekat, mundur menjauh (dunia dianggap diam).
SIM_APPROACH_CM = 12
SIM_MIN_CM = 15
SIM_MAX_CM = 150
SIM_CLEAR_CM = 70  # histeresis: setelah mentok, mundur sampai sejauh ini


def _now() -> datetime:
    return datetime.now(UTC)


class StateStore:
    def __init__(self) -> None:
        self._source = "simulation"
        self._distance = 120
        self._tick = 0
        self._blocked = False
        self._sim_direction: Direction = "stop"
        self._rpm: float | None = None
        self._rpm_left: float | None = None
        self._rpm_right: float | None = None
        self._status = "idle"
        self._direction = "stop"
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
        direction = self._sim_direction
        return DigitalTwinState(
            device_id=DEVICE_ID,
            timestamp=now,
            source="simulation",
            connection=ConnectionState(status="connected", last_seen=now),
            physical=PhysicalState(
                vehicle=VehicleState(
                    status="moving" if direction != "stop" else ("stopped" if detected else "idle"),
                    direction=direction,
                ),
                sensors=SensorsState(
                    ultrasonic=UltrasonicState(
                        detected=detected,
                        distance_cm=round(self._distance),
                    ),
                    hall_effect=HallEffectState(
                        rpm=rpm, rpm_left=rpm, rpm_right=rpm
                    ),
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
                vehicle=VehicleState(
                    status="idle" if stale else self._status,
                    direction="stop" if stale else self._direction,
                ),
                sensors=SensorsState(
                    ultrasonic=UltrasonicState(
                        detected=detected,
                        distance_cm=None if distance is None else round(distance),
                    ),
                    hall_effect=HallEffectState(
                        rpm=None if stale else self._rpm,
                        rpm_left=None if stale else self._rpm_left,
                        rpm_right=None if stale else self._rpm_right,
                    ),
                ),
            ),
            virtual=VirtualState(obstacle_visible=bool(detected)),
        )

    def apply_telemetry(self, payload: TelemetryPayload) -> None:
        self._source = "physical"
        self._distance = payload.distance_cm
        self._rpm = payload.rpm
        self._rpm_left = payload.rpm_left
        self._rpm_right = payload.rpm_right
        self._status = payload.status
        self._direction = payload.direction
        self._last_seen = _now()
        self._state = self._build_physical()

    def tick(self) -> None:
        if self._source == "physical":
            self._state = self._build_physical()
            return
        self._tick += 1
        # Dunia dianggap diam: maju mendekatkan objek, mundur menjauhkannya.
        if self._distance < DETECT_THRESHOLD_CM:
            self._blocked = True
        elif self._distance > SIM_CLEAR_CM:
            self._blocked = False
        index = self._tick // SIM_STEPS_PER_DIRECTION % len(SIM_DIRECTIONS)
        direction: Direction = SIM_DIRECTIONS[index]
        if self._blocked and direction == "forward":
            direction = "backward"  # ada objek di depan: mundur dulu, jangan menabrak
        if direction == "forward":
            self._distance -= SIM_APPROACH_CM
        elif direction == "backward":
            self._distance += SIM_APPROACH_CM
        self._distance = max(SIM_MIN_CM, min(SIM_MAX_CM, self._distance))
        self._sim_direction = direction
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
