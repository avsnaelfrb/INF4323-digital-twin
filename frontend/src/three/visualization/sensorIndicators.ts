import * as THREE from 'three'
import type { DigitalTwinState } from '../../types/digitalTwin'

const CM_TO_UNIT = 0.1
// Ultrasonik mengukur dari mulut sensor di bumper depan, bukan dari origin mobil.
const SENSOR_Z = -1.28
const DETECT = 0x22d3ee
const OBSTACLE = 0xf97316

export function createSensorIndicators() {
  const group = new THREE.Group()
  group.visible = false

  // Area deteksi ultrasonik: kerucut pendek di depan bumper, ilustrasi jangkauan, bukan objek.
  const beamGeometry = new THREE.CircleGeometry(1, 32, Math.PI / 2 - Math.PI / 6, Math.PI / 3)
  beamGeometry.rotateX(-Math.PI / 2)
  const beamMaterial = new THREE.MeshBasicMaterial({
    color: DETECT,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const beam = new THREE.Mesh(beamGeometry, beamMaterial)
  beam.position.y = 0.02
  group.add(beam)

  // Ilustrasi jarak hasil pembacaan ultrasonik, bukan rekonstruksi objek fisik.
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: OBSTACLE,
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
      color: OBSTACLE,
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
      color: OBSTACLE,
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
    ctx.fillStyle = '#fff7ed'
    ctx.strokeStyle = '#f97316'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.roundRect(6, 14, 244, 68, 20)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#c2410c'
    ctx.font = 'bold 44px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${distance} cm`, 128, 50)
    texture.needsUpdate = true
  }

  function update(state: DigitalTwinState, elapsed: number) {
    const distance = state.physical.sensors.ultrasonic.distance_cm
    const visible = distance !== null && state.connection.status === 'connected'
    group.visible = visible
    if (!visible || distance === null) return

    // Area deteksi selalu tampil selama sensor mengirim data; penanda objek hanya saat ambang terlampaui.
    const beamLength = Math.min(distance * CM_TO_UNIT, 6.4)
    beam.position.z = SENSOR_Z
    beam.scale.set(beamLength, 1, beamLength)
    beamMaterial.opacity = 0.12 + 0.04 * Math.sin(elapsed * 3)

    const obstacle = state.virtual.obstacle_visible
    ring.visible = obstacle
    panel.visible = obstacle
    label.visible = obstacle
    line.visible = obstacle
    if (!obstacle) return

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
