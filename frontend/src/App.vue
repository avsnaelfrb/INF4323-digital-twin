<script setup lang="ts">
import { computed, ref } from 'vue'
import TwinScene from './components/TwinScene.vue'
import { useDigitalTwin } from './composables/useDigitalTwin'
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
const pir = computed(() => state.physical.sensors.pir)
const lastUpdate = computed(() =>
  state.timestamp ? new Date(state.timestamp).toLocaleTimeString('id-ID') : '—',
)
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
        <h2>PIR</h2>
        <p class="value">
          {{
            pir.motion_detected === null
              ? '—'
              : pir.motion_detected
                ? 'Gerakan terdeteksi'
                : 'Tidak ada gerakan'
          }}
        </p>
        <p class="muted">Sensor gerak, bukan posisi objek.</p>
      </article>

      <div class="panel-meta">
        <span>Perangkat: {{ state.device_id }}</span>
        <span>Terakhir diperbarui: {{ lastUpdate }}</span>
      </div>
    </aside>
  </main>
</template>
