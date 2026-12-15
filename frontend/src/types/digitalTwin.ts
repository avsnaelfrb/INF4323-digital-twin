// Kontrak state Digital Twin. Sumber kebenaran: PROJECT.md §7.
// Pisahkan physical (laporan perangkat), virtual (visualisasi), dan connection (kesehatan link).
export type SourceMode = 'simulation' | 'physical'
export type ConnectionStatus = 'connected' | 'disconnected' | 'reconnecting'
export type VehicleStatus = 'idle' | 'moving' | 'stopped'
export type Direction = 'forward' | 'backward' | 'left' | 'right' | 'stop'

export interface ConnectionState {
  status: ConnectionStatus
  last_seen: string | null
}

export interface PhysicalState {
  vehicle: {
    status: VehicleStatus
    direction: Direction
  }
  sensors: {
    // null = data belum tersedia, jangan dianggap 0/false.
    ultrasonic: {
      detected: boolean | null
      distance_cm: number | null
    }
    hall_effect: {
      rpm: number | null
      rpm_left: number | null
      rpm_right: number | null
    }
  }
}

export interface VirtualState {
  obstacle_visible: boolean
}

export interface DigitalTwinState {
  device_id: string
  timestamp: string
  source: SourceMode
  connection: ConnectionState
  physical: PhysicalState
  virtual: VirtualState
}
