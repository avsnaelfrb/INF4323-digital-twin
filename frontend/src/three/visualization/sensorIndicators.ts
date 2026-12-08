import * as THREE from 'three'
import type { DigitalTwinState } from '../../types/digitalTwin'

const CM_TO_UNIT = 0.1
// Ultrasonik mengukur dari mulut sensor di bumper depan, bukan dari origin mobil.
const SENSOR_Z = -1.28
const ALERT = 0xef4444

export function createSensorIndicators() {
  const group = new THREE.Group()
  group.visible = false

  // Ilustrasi jarak hasil pembacaan ultrasonik, bukan rekonstruksi objek fisik.
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: ALERT,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 48), ringMaterial)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.03
  group.add(ring)

  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 1.05),
    new THREE.MeshBasicMaterial({
      color: ALERT,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  )
  panel.position.y = 0.55
  group.add(panel)

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const context2d = canvas.getContext('2d')
  if (!context2d) throw new Error('Canvas 2D tidak tersedia')
  const context: CanvasRenderingContext2D = context2d

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }),
  )
  label.scale.set(1.15, 0.43, 1)
  label.position.y = 1.35
  group.add(label)

  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      color: ALERT,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  )
  line.rotation.x = -Math.PI / 2
  line.position.y = 0.025
  group.add(line)

  let drawnDistance = -1

  function drawLabel(ctx: CanvasRenderingContext2D, distance: number) {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#fff5f5'
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.roundRect(6, 14, 244, 68, 20)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#b91c1c'
    ctx.font = 'bold 44px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${distance} cm`, 128, 50)
    texture.needsUpdate = true
  }

  function update(state: DigitalTwinState, elapsed: number) {
    const distance = state.physical.sensors.ultrasonic.distance_cm
    const visible =
      distance !== null &&
      state.virtual.obstacle_visible &&
      state.connection.status === 'connected'
    group.visible = visible
    if (!visible || distance === null) return

    const z = SENSOR_Z - distance * CM_TO_UNIT
    ring.position.z = z
    panel.position.z = z
    label.position.z = z

    const pulse = Math.sin(elapsed * 4)
    ring.scale.setScalar(1 + 0.06 * pulse)
    ringMaterial.opacity = 0.6 + 0.15 * pulse

    const length = Math.max(SENSOR_Z - z, 0.1)
    line.scale.set(0.05, length, 1)
    line.position.z = (SENSOR_Z + z) / 2

    if (distance !== drawnDistance) {
      drawLabel(context, distance)
      drawnDistance = distance
    }
  }

  return { group, update }
}
