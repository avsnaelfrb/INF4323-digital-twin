<script setup lang="ts">
import { computed, ref } from 'vue'
import TwinScene from './components/TwinScene.vue'
import { useDigitalTwin } from './composables/useDigitalTwin'
import { sendCommand } from './services/backendCommand'
import type { ConnectionStatus, Direction, VehicleStatus } from './types/digitalTwin'

const { state } = useDigitalTwin()
const panelOpen = ref(true)

const connectionLabel: Record<ConnectionStatus, string> = {
  connected: 'Terhubung',
  disconnected: 'Terputus',
  reconnecting: 'Menyambung ulang',
}
const vehicleLabel: Record<VehicleStatus, string> = {
  idle: 'Diam',
  moving: 'Bergerak',
  stopped: 'Berhenti',
}
const directionLabel: Record<Direction, string> = {
  forward: 'Maju',
  backward: 'Mundur',
  left: 'Kiri',
  right: 'Kanan',
  stop: 'Berhenti',
}

const ultrasonic = computed(() => state.physical.sensors.ultrasonic)
const hallEffect = computed(() => state.physical.sensors.hall_effect)
const distanceLabel = computed(() =>
  ultrasonic.value.distance_cm === null ? '—' : `${ultrasonic.value.distance_cm} cm`,
)
function rpmLabel(rpm: number | null) {
  return rpm === null ? '—' : `${rpm} RPM`
}
const lastUpdate = computed(() =>
  state.timestamp ? new Date(state.timestamp).toLocaleTimeString('id-ID') : '—',
)

const driveButtons: Array<{ direction: Direction; label: string; area: string }> = [
  { direction: 'forward', label: 'Maju', area: 'up' },
  { direction: 'left', label: 'Kiri', area: 'left' },
  { direction: 'stop', label: 'Stop', area: 'stop' },
  { direction: 'right', label: 'Kanan', area: 'right' },
  { direction: 'backward', label: 'Mundur', area: 'down' },
]
const commandError = ref('')
// Kontrol hanya bermakna kalau ada perangkat fisik yang terhubung.
const canDrive = computed(
  () => state.source === 'physical' && state.connection.status === 'connected',
)

async function drive(direction: Direction) {
  commandError.value = ''
  try {
    await sendCommand(direction)
  } catch {
    commandError.value = 'Perintah gagal dikirim. Cek backend dan broker MQTT.'
  }
}
</script>

<template>
  <main class="app-shell">
    <TwinScene />

    <header class="hud-top">
      <div class="hud-title">
        <h1>Digital Twin — Mini Smart Car</h1>
      </div>
      <div class="badges">
        <span class="badge mode">{{ state.source === 'simulation' ? 'Mode simulasi' : 'Mode fisik' }}</span>
        <span class="badge" :class="`conn-${state.connection.status}`">
          {{ connectionLabel[state.connection.status] }}
        </span>
        <button
          type="button"
          class="panel-toggle"
          :aria-expanded="panelOpen"
          aria-controls="hud-panel"
          :aria-label="panelOpen ? 'Sembunyikan panel' : 'Tampilkan panel'"
          @click="panelOpen = !panelOpen"
        >
          {{ panelOpen ? 'Sembunyikan panel' : 'Tampilkan panel' }}
        </button>
      </div>
    </header>

    <aside v-show="panelOpen" id="hud-panel" class="hud-panel">
      <article class="card">
        <h2>Kendaraan</h2>
        <p class="value">{{ vehicleLabel[state.physical.vehicle.status] }}</p>
        <p class="muted">Arah: {{ directionLabel[state.physical.vehicle.direction] }}</p>
      </article>

      <article class="card">
        <h2>Ultrasonik</h2>
        <p class="value">{{ ultrasonic.distance_cm === null ? '—' : `${ultrasonic.distance_cm} cm` }}</p>
        <p class="muted">
          {{
            ultrasonic.detected === null
              ? 'Belum ada data'
              : ultrasonic.detected
                ? 'Objek terdeteksi'
                : 'Tidak ada objek'
          }}
        </p>
      </article>

      <article class="card">
        <h2>Hall effect</h2>
        <div class="rpm-row">
          <span>Roda kiri</span>
          <strong>{{ rpmLabel(hallEffect.rpm_left) }}</strong>
        </div>
        <div class="rpm-row">
          <span>Roda kanan</span>
          <strong>{{ rpmLabel(hallEffect.rpm_right) }}</strong>
        </div>
        <p class="muted">Rata-rata: {{ rpmLabel(hallEffect.rpm) }} · dari magnet di roda</p>
      </article>

      <article class="card">
        <h2>Kontrol</h2>
        <div class="drive-pad">
          <button
            v-for="item in driveButtons"
            :key="item.direction"
            type="button"
            class="drive-button"
            :class="[`pad-${item.area}`, { active: state.physical.vehicle.direction === item.direction }]"
            :disabled="!canDrive"
            @click="drive(item.direction)"
          >
            {{ item.label }}
          </button>
        </div>
        <p v-if="commandError" class="muted drive-error">{{ commandError }}</p>
        <p v-else-if="!canDrive" class="muted">Kontrol aktif setelah data perangkat masuk.</p>
        <p v-else class="muted">Motor berhenti otomatis setelah 8 detik tanpa perintah baru.</p>
      </article>

      <div class="panel-meta">
        <span>Perangkat: {{ state.device_id }}</span>
        <span>Terakhir diperbarui: {{ lastUpdate }}</span>
      </div>
    </aside>

    <div class="scene-readout" aria-hidden="true">
      <span class="readout-label">Ultrasonik</span>
      <strong class="readout-value">{{ distanceLabel }}</strong>
      <span class="readout-note">Ilustrasi jarak, bukan posisi objek</span>
    </div>
  </main>
</template>
