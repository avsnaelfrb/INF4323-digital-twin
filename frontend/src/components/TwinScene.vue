<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useDigitalTwin } from '../composables/useDigitalTwin'
import { init } from '../three/scene'

const { state } = useDigitalTwin()
const canvas = ref<HTMLCanvasElement | null>(null)
let scene: ReturnType<typeof init> | undefined

onMounted(() => {
  if (!canvas.value) return
  scene = init(canvas.value)
  scene.update(state)
})

watch(() => state, (s) => scene?.update(s), { deep: true })

onBeforeUnmount(() => {
  scene?.dispose()
  scene = undefined
})
</script>

<template>
  <div class="scene-container">
    <canvas ref="canvas" aria-label="Visualisasi 3D kendaraan digital twin"></canvas>
  </div>
</template>
