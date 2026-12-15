"""Kontrak state Digital Twin (PROJECT.md §7).

Pasangan frontend: frontend/src/types/digitalTwin.ts — ubah keduanya bersamaan.
"""

from typing import Literal

from pydantic import BaseModel, Field

SourceMode = Literal["simulation", "physical"]
ConnectionStatus = Literal["connected", "disconnected", "reconnecting"]
VehicleStatus = Literal["idle", "moving", "stopped"]
Direction = Literal["forward", "backward", "left", "right", "stop"]


class ConnectionState(BaseModel):
    status: ConnectionStatus
    last_seen: str | None


class VehicleState(BaseModel):
    status: VehicleStatus
    direction: Direction


class UltrasonicState(BaseModel):
    # None = data belum tersedia, jangan dianggap 0/false.
    detected: bool | None
    distance_cm: int | None


class HallEffectState(BaseModel):
    # None = data belum tersedia, jangan dianggap 0.
    rpm: float | None
    rpm_left: float | None
    rpm_right: float | None


class SensorsState(BaseModel):
    ultrasonic: UltrasonicState
    hall_effect: HallEffectState


class PhysicalState(BaseModel):
    vehicle: VehicleState
    sensors: SensorsState


class VirtualState(BaseModel):
    obstacle_visible: bool


class DigitalTwinState(BaseModel):
    device_id: str
    timestamp: str
    source: SourceMode
    connection: ConnectionState
    physical: PhysicalState
    virtual: VirtualState


class TelemetryPayload(BaseModel):
    """Payload dari ESP8266 (mini-car/telemetry). Nilai di luar jangkauan dikirim null."""

    device_id: str
    distance_cm: int | None = Field(default=None, ge=2, le=400)
    # Field tambahan dari firmware; payload lama tanpa field ini tetap valid.
    rpm: float | None = Field(default=None, ge=0)
    rpm_left: float | None = Field(default=None, ge=0)
    rpm_right: float | None = Field(default=None, ge=0)
    status: VehicleStatus = "idle"
    direction: Direction = "stop"


class CommandPayload(BaseModel):
    """Perintah arah dari dashboard (mini-car/command)."""

    direction: Direction
