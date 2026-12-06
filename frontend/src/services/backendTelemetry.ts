import { reactive, readonly } from 'vue'
import type { DigitalTwinState } from '../types/digitalTwin'

const POLL_MS = 1000
const ENDPOINT = '/api/state'

// Sumber data Phase 1: HTTP polling ke backend. Diganti WebSocket pada Phase 5.
export function createBackendTwinSource() {
  const state = reactive<DigitalTwinState>({
    device_id: '',
    timestamp: '',
    source: 'simulation',
    connection: { status: 'reconnecting', last_seen: null },
    physical: {
      vehicle: { status: 'idle', direction: 'stop' },
      sensors: {
        ultrasonic: { detected: null, distance_cm: null },
        hall_effect: { rpm: null },
      },
    },
    virtual: { obstacle_visible: false },
  })

  let timer: ReturnType<typeof setInterval> | undefined
  let inFlight = false

  async function poll() {
    if (inFlight) return
    inFlight = true
    try {
      const response = await fetch(ENDPOINT)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      Object.assign(state, (await response.json()) as DigitalTwinState)
      state.connection.status = 'connected'
    } catch {
      state.connection.status = 'disconnected'
    } finally {
      inFlight = false
    }
  }

  function start() {
    if (timer !== undefined) return
    void poll()
    timer = setInterval(poll, POLL_MS)
  }

  function stop() {
    clearInterval(timer)
    timer = undefined
  }

  return { state: readonly(state), start, stop }
}
