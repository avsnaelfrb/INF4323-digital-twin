import { reactive, readonly } from 'vue'
import type { DigitalTwinState } from '../types/digitalTwin'

const TICK_MS = 1000
const DETECT_THRESHOLD_CM = 40

// Sumber data simulasi: bentuk state sama dengan nanti dari backend.
export function createMockTwinSource(deviceId = 'mini-car-01') {
  const state = reactive<DigitalTwinState>({
    device_id: deviceId,
    timestamp: '',
    source: 'simulation',
    connection: { status: 'connected', last_seen: null },
    physical: {
      vehicle: { status: 'idle', direction: 'stop' },
      sensors: {
        ultrasonic: { detected: null, distance_cm: null },
        pir: { motion_detected: null },
      },
    },
    virtual: { obstacle_visible: false, motion_indicator_visible: false },
  })

  let timer: ReturnType<typeof setInterval> | undefined
  let distance = 120
  let step = -12
  let tick = 0

  function update() {
    tick += 1
    distance += step
    if (distance <= 15 || distance >= 150) step = -step

    const detected = distance < DETECT_THRESHOLD_CM
    const motion = tick % 10 >= 6
    const now = new Date().toISOString()

    state.timestamp = now
    state.connection.status = 'connected'
    state.connection.last_seen = now
    state.physical.vehicle.status = detected ? 'stopped' : 'moving'
    state.physical.vehicle.direction = detected ? 'stop' : 'forward'
    state.physical.sensors.ultrasonic.distance_cm = Math.round(distance)
    state.physical.sensors.ultrasonic.detected = detected
    state.physical.sensors.pir.motion_detected = motion
    state.virtual.obstacle_visible = detected
    state.virtual.motion_indicator_visible = motion
  }

  function start() {
    if (timer !== undefined) return
    update()
    timer = setInterval(update, TICK_MS)
  }

  function stop() {
    clearInterval(timer)
    timer = undefined
  }

  return { state: readonly(state), start, stop }
}
