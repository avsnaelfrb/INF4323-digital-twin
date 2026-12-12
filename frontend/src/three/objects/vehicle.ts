import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ConnectionStatus, DigitalTwinState, Direction } from '../../types/digitalTwin'

const GRAPHITE = 0x333b45
const GRAPHITE_DARK = 0x1f252d
const CYAN = 0x22d3ee
const RUBBER = 0x14171c
const METAL = 0x9aa4b2
const TAILLIGHT = 0xc81e1e

const LED_COLORS: Record<ConnectionStatus, number> = {
  connected: 0x22c55e,
  reconnecting: 0xf59e0b,
  disconnected: 0xef4444,
}

const FORWARD_SPEED = 1.2 // unit per detik
const REVERSE_SPEED = 0.8
const TURN_RATE = 1.6 // radian per detik, berputar di tempat seperti firmware
const ARENA_RADIUS = 5.6

// Robot mini tanpa kabin: chassis persegi, ban tebal, panel elektronik di atas.
// Posisi di scene murni animasi visual, bukan odometri: firmware tidak melaporkan posisi.
export function createVehicle() {
  const group = new THREE.Group()

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: GRAPHITE,
    metalness: 0.45,
    roughness: 0.7,
  })
  const darkMaterial = new THREE.MeshStandardMaterial({
    color: GRAPHITE_DARK,
    metalness: 0.5,
    roughness: 0.65,
  })
  const metalMaterial = new THREE.MeshStandardMaterial({
    color: METAL,
    metalness: 0.8,
    roughness: 0.35,
  })
  const rubberMaterial = new THREE.MeshStandardMaterial({
    color: RUBBER,
    metalness: 0,
    roughness: 1,
  })
  const cyanMaterial = new THREE.MeshStandardMaterial({
    color: CYAN,
    emissive: CYAN,
    emissiveIntensity: 0.9,
    metalness: 0.2,
    roughness: 0.4,
  })
  const taillightMaterial = new THREE.MeshStandardMaterial({
    color: TAILLIGHT,
    emissive: TAILLIGHT,
    emissiveIntensity: 0.8,
    metalness: 0.2,
    roughness: 0.5,
  })

  function addBox(
    width: number,
    height: number,
    depth: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
    mesh.position.set(x, y, z)
    group.add(mesh)
    return mesh
  }

  // Chassis persegi ringkas.
  const chassis = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.26, 2.2, 3, 0.05), bodyMaterial)
  chassis.position.y = 0.46
  group.add(chassis)

  // Rangka samping dan bumper.
  for (const x of [-0.82, 0.82]) addBox(0.08, 0.14, 1.6, darkMaterial, x, 0.36, 0)
  for (const z of [-1.16, 1.16]) addBox(1.44, 0.12, 0.1, darkMaterial, 0, 0.36, z)
  // Depan ditandai cyan, belakang merah: dua ujung langsung bisa dibedakan.
  addBox(0.5, 0.03, 0.03, cyanMaterial, 0, 0.43, -1.2)
  for (const x of [-0.45, 0.45]) addBox(0.34, 0.07, 0.04, taillightMaterial, x, 0.36, 1.22)
  addBox(0.86, 0.16, 0.03, darkMaterial, 0, 0.5, 1.115)
  for (const y of [0.46, 0.5, 0.54]) addBox(0.74, 0.015, 0.02, metalMaterial, 0, y, 1.13)
  addBox(0.1, 0.06, 0.06, metalMaterial, 0.58, 0.5, 1.12)

  // Panel elektronik di atas chassis.
  const deck = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.08, 1.7, 3, 0.03), darkMaterial)
  deck.position.set(0, 0.62, 0.1)
  group.add(deck)
  for (const x of [-0.68, 0.68]) addBox(0.03, 0.04, 1.7, cyanMaterial, x, 0.63, 0.1)

  // Komponen: paket baterai, board logika, dua modul driver.
  addBox(0.62, 0.12, 0.42, darkMaterial, 0, 0.72, 0.5)
  addBox(0.44, 0.06, 0.34, metalMaterial, 0, 0.69, -0.28)
  for (const x of [-0.32, 0.32]) addBox(0.22, 0.1, 0.24, darkMaterial, x, 0.71, 0.02)

  // Antena dan lampu indikator status.
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), metalMaterial)
  antenna.position.set(0.55, 0.8, 0.6)
  group.add(antenna)

  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), cyanMaterial)
  antennaTip.position.set(0.55, 0.95, 0.6)
  group.add(antennaTip)

  const ledMaterial = new THREE.MeshStandardMaterial({
    color: LED_COLORS.connected,
    emissive: LED_COLORS.connected,
    emissiveIntensity: 1.4,
  })
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), ledMaterial)
  led.position.set(-0.5, 0.72, 0.62)
  group.add(led)

  // Area sensor ultrasonik di depan: braket plus dua mata sensor.
  addBox(0.66, 0.16, 0.06, darkMaterial, 0, 0.5, -1.14)
  const sensorMaterial = new THREE.MeshStandardMaterial({
    color: 0x0b0e12,
    metalness: 0.2,
    roughness: 0.5,
  })
  for (const x of [-0.16, 0.16]) {
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), sensorMaterial)
    eye.rotation.x = Math.PI / 2
    eye.position.set(x, 0.5, -1.18)
    group.add(eye)
  }

  // Empat roda ban tebal, hub, dan suspensi sederhana di dekat roda.
  const tireGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.24, 24)
  const hubGeometry = new THREE.CylinderGeometry(0.11, 0.11, 0.25, 16)
  const shockGeometry = new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10)
  for (const x of [-0.9, 0.9]) {
    for (const z of [-0.7, 0.7]) {
      const tire = new THREE.Mesh(tireGeometry, rubberMaterial)
      tire.rotation.z = Math.PI / 2
      tire.position.set(x, 0.3, z)
      group.add(tire)

      const hub = new THREE.Mesh(hubGeometry, metalMaterial)
      hub.rotation.z = Math.PI / 2
      hub.position.set(x, 0.3, z)
      group.add(hub)

      addBox(0.2, 0.045, 0.07, darkMaterial, Math.sign(x) * 0.78, 0.3, z)

      const shock = new THREE.Mesh(shockGeometry, metalMaterial)
      shock.position.set(Math.sign(x) * 0.72, 0.28, z)
      shock.rotation.z = Math.sign(x) * 0.5
      group.add(shock)
    }
  }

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
