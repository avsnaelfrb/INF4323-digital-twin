import { onBeforeUnmount, onMounted } from 'vue'
import { createBackendTwinSource } from '../services/backendTelemetry'

const source = createBackendTwinSource()
let consumers = 0

export function useDigitalTwin() {
  // Beberapa komponen memakai state yang sama; sumber hanya berhenti saat yang terakhir unmount.
  onMounted(() => {
    consumers += 1
    source.start()
  })
  onBeforeUnmount(() => {
    consumers = Math.max(0, consumers - 1)
    if (consumers === 0) source.stop()
  })
  return { state: source.state }
}
