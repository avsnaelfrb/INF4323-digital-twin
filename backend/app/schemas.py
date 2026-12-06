"""Kontrak state Digital Twin (PROJECT.md §7).

Pasangan frontend: frontend/src/types/digitalTwin.ts — ubah keduanya bersamaan.
"""

from typing import Literal

from pydantic import BaseModel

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
