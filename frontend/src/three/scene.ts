import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { DigitalTwinState } from '../types/digitalTwin'
import { createVehicle } from './objects/vehicle'
import { createSensorIndicators } from './visualization/sensorIndicators'

const BACKGROUND = 0xeaf0f7
const FLOOR = 0xe2e8f0
const ACCENT = 0x2563eb

export function init(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(BACKGROUND)
  scene.fog = new THREE.Fog(BACKGROUND, 13, 28)

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100)
  camera.position.set(3.4, 2.8, -4.8)

  const controls = new OrbitControls(camera, canvas)
  controls.target.set(0, 0.45, 0)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI / 2.05
  controls.update()

  scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.9))

  const key = new THREE.DirectionalLight(0xffffff, 1.8)
  key.position.set(4, 8, -4)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.left = -7
  key.shadow.camera.right = 7
  key.shadow.camera.top = 7
  key.shadow.camera.bottom = -7
  key.shadow.camera.near = 0.5
  key.shadow.camera.far = 30
  scene.add(key)

  const rim = new THREE.DirectionalLight(0x93c5fd, 0.5)
  rim.position.set(-5, 3, 6)
  scene.add(rim)

  const platform = new THREE.Mesh(
    new THREE.CircleGeometry(7, 96),
    new THREE.MeshStandardMaterial({ color: FLOOR, roughness: 0.95, metalness: 0 }),
  )
  platform.rotation.x = -Math.PI / 2
  platform.receiveShadow = true
  scene.add(platform)

  const grid = new THREE.PolarGridHelper(6.8, 8, 6, 64, 0x94a3b8, 0xcbd5e1)
  grid.position.y = 0.01
  const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material]
  gridMaterials.forEach((material) => {
    material.transparent = true
    material.opacity = 0.35
  })
  scene.add(grid)

  const edge = new THREE.Mesh(
    new THREE.RingGeometry(6.85, 7, 96),
    new THREE.MeshBasicMaterial({
      color: ACCENT,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    }),
  )
  edge.rotation.x = -Math.PI / 2
  edge.position.y = 0.02
  scene.add(edge)

  const vehicle = createVehicle()
  const indicators = createSensorIndicators()
  scene.add(vehicle.group)
  // Indikator jarak dihitung dari bumper depan, jadi ikut bergerak bersama mobil.
  vehicle.group.add(indicators.group)

  let currentState: DigitalTwinState | null = null

  const container = canvas.parentElement ?? canvas
  function resize() {
    const width = container.clientWidth
    const height = container.clientHeight
    if (width === 0 || height === 0) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // Layar sempit butuh FOV lebih lebar supaya mobil tetap terbaca.
    camera.fov = camera.aspect < 1 ? 56 : 44
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()

  const clock = new THREE.Clock()
  const focus = new THREE.Vector3(0, 0.45, 0)

  let frame = requestAnimationFrame(function render() {
    const dt = Math.min(clock.getDelta(), 0.05)
    const elapsed = clock.elapsedTime
    vehicle.advance(dt)

    // Kamera ikut mobil: target dan kamera digeser dengan delta sama supaya sudut orbit tetap.
    const follow = Math.min(1, dt * 2.5)
    const shiftX = (vehicle.group.position.x - focus.x) * follow
    const shiftZ = (vehicle.group.position.z - focus.z) * follow
    focus.x += shiftX
    focus.z += shiftZ
    camera.position.x += shiftX
    camera.position.z += shiftZ
    controls.target.copy(focus)

    controls.update()
    if (currentState) indicators.update(currentState, elapsed)
    renderer.render(scene, camera)
    frame = requestAnimationFrame(render)
  })

  function update(state: DigitalTwinState) {
    currentState = state
    vehicle.update(state)
  }

  function dispose() {
    cancelAnimationFrame(frame)
    observer.disconnect()
    controls.dispose()
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
        object.geometry.dispose()
      }
      if (
        object instanceof THREE.Mesh ||
        object instanceof THREE.LineSegments ||
        object instanceof THREE.Sprite
      ) {
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((material) => {
          if (material instanceof THREE.SpriteMaterial) material.map?.dispose()
          material.dispose()
        })
      }
    })
    renderer.dispose()
  }

  return { update, dispose }
}
