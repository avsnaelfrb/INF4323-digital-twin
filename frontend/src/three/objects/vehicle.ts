import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ConnectionStatus, DigitalTwinState, Direction } from '../../types/digitalTwin'

const BODY = 0x2563eb
const GLASS = 0x93c5fd
const TRIM = 0x334155
const TIRE = 0x1f2937
const HUB = 0xcbd5e1

const FORWARD_SPEED = 1.2 // unit per detik
const REVERSE_SPEED = 0.8
const TURN_RATE = 1.6 // radian per detik, berputar di tempat seperti firmware
const ARENA_RADIUS = 5.6

const LED_COLORS: Record<ConnectionStatus, number> = {
  connected: 0x22c55e,
  reconnecting: 0xf59e0b,
  disconnected: 0xef4444,
}

// Model sederhana; mobil menghadap -Z. Posisi di scene murni animasi visual,
// bukan odometri: firmware tidak melaporkan posisi.
export function createVehicle() {
  const group = new THREE.Group()

  const body = new THREE.Mesh(
    new RoundedBoxGeometry(1.6, 0.42, 2.4, 4, 0.08),
    new THREE.MeshStandardMaterial({ color: BODY, metalness: 0.25, roughness: 0.4 }),
  )
  body.position.y = 0.45
  group.add(body)

  const bumperMaterial = new THREE.MeshStandardMaterial({ color: TRIM, roughness: 0.6 })
  for (const z of [-1.24, 1.24]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.1), bumperMaterial)
    bumper.position.set(0, 0.34, z)
    group.add(bumper)
  }

  const cabin = new THREE.Mesh(
    new RoundedBoxGeometry(1.15, 0.42, 1.05, 4, 0.08),
    new THREE.MeshStandardMaterial({
      color: GLASS,
      metalness: 0.4,
      roughness: 0.15,
      transparent: true,
      opacity: 0.55,
    }),
  )
  cabin.position.set(0, 0.82, 0.2)
  group.add(cabin)

  const roof = new THREE.Mesh(
    new RoundedBoxGeometry(1.05, 0.06, 0.95, 3, 0.03),
    new THREE.MeshStandardMaterial({ color: BODY, metalness: 0.25, roughness: 0.4 }),
  )
  roof.position.set(0, 1.04, 0.2)
  group.add(roof)

  const tireGeometry = new THREE.CylinderGeometry(0.26, 0.26, 0.16, 24)
  const hubGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.17, 16)
  const tireMaterial = new THREE.MeshStandardMaterial({ color: TIRE, roughness: 0.85 })
  const hubMaterial = new THREE.MeshStandardMaterial({ color: HUB, metalness: 0.6, roughness: 0.3 })
  for (const x of [-0.88, 0.88]) {
    for (const z of [-0.75, 0.75]) {
      const tire = new THREE.Mesh(tireGeometry, tireMaterial)
      tire.rotation.z = Math.PI / 2
      tire.position.set(x, 0.26, z)
      group.add(tire)

      const hub = new THREE.Mesh(hubGeometry, hubMaterial)
      hub.rotation.z = Math.PI / 2
      hub.position.set(x, 0.26, z)
      group.add(hub)
    }
  }

  const headlightMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff7cc,
    emissive: 0xfff7cc,
    emissiveIntensity: 1.2,
  })
  const taillightMaterial = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.8,
  })
  for (const x of [-0.52, 0.52]) {
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.06), headlightMaterial)
    headlight.position.set(x, 0.52, -1.22)
    group.add(headlight)

    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.06), taillightMaterial)
    taillight.position.set(x, 0.52, 1.22)
    group.add(taillight)
  }

  // Dua "mata" ini posisi sensor ultrasonik di bumper depan.
  const sensorMaterial = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  for (const x of [-0.2, 0.2]) {
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 16), sensorMaterial)
    eye.rotation.x = Math.PI / 2
    eye.position.set(x, 0.44, -1.28)
    group.add(eye)
  }

  const ledMaterial = new THREE.MeshStandardMaterial({
    color: LED_COLORS.connected,
    emissive: LED_COLORS.connected,
    emissiveIntensity: 1.4,
  })
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), ledMaterial)
  led.position.set(0, 1.12, 0.2)
  group.add(led)

  group.traverse((object) => {
    if (object instanceof THREE.Mesh) object.castShadow = true
  })

  let direction: Direction = 'stop'
  // Nilai dihaluskan supaya perpindahan terlihat seperti motor, bukan teleport.
  let speed = 0
  let turn = 0
  let heading = 0
  let poseX = 0
  let poseZ = 0

  function advance(dt: number) {
    const targetSpeed =
      direction === 'forward' ? FORWARD_SPEED : direction === 'backward' ? -REVERSE_SPEED : 0
    const targetTurn = direction === 'left' ? TURN_RATE : direction === 'right' ? -TURN_RATE : 0
    const blend = Math.min(1, dt * 8)

    speed += (targetSpeed - speed) * blend
    turn += (targetTurn - turn) * blend

    heading += turn * dt
    poseX -= Math.sin(heading) * speed * dt
    poseZ -= Math.cos(heading) * speed * dt

    const radius = Math.hypot(poseX, poseZ)
    if (radius > ARENA_RADIUS) {
      poseX *= ARENA_RADIUS / radius
      poseZ *= ARENA_RADIUS / radius
    }

    group.position.set(poseX, 0, poseZ)
    group.rotation.y = heading
  }

  function update(state: DigitalTwinState) {
    const color = LED_COLORS[state.connection.status]
    ledMaterial.color.setHex(color)
    ledMaterial.emissive.setHex(color)
    direction = state.physical.vehicle.direction
  }

  return { group, update, advance }
}
