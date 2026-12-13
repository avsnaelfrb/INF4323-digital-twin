import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { DigitalTwinState } from '../types/digitalTwin'
import { createVehicle } from './objects/vehicle'
import { createSensorIndicators } from './visualization/sensorIndicators'

const BACKGROUND = 0xeaf0f7
const ARENA_SURFACE = 0x3f4650
const ARENA_BOUNDARY = 0x262b33
const ARENA_MARKING = 0xcbd5e1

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
    new THREE.MeshStandardMaterial({ color: ARENA_SURFACE, roughness: 0.95, metalness: 0 }),
  )
  platform.rotation.x = -Math.PI / 2
  platform.receiveShadow = true
  scene.add(platform)

  const boundary = new THREE.Mesh(
    new THREE.RingGeometry(6.55, 7, 96),
    new THREE.MeshStandardMaterial({ color: ARENA_BOUNDARY, roughness: 0.6, metalness: 0.15 }),
  )
  boundary.rotation.x = -Math.PI / 2
  boundary.position.y = 0.006
  boundary.receiveShadow = true
  scene.add(boundary)

  // Penanda melingkar sebagai acuan jarak.
  const markingMaterial = new THREE.MeshBasicMaterial({
    color: ARENA_MARKING,
    transparent: true,
    opacity: 0.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  for (const radius of [1.75, 3.5, 5.25]) {
    const circle = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.015, radius + 0.015, 96),
      markingMaterial,
    )
    circle.rotation.x = -Math.PI / 2
    circle.position.y = 0.012
    scene.add(circle)
  }

  // Penanda radial pendek dari pusat menuju tepi.
  const radialPositions: number[] = []
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    radialPositions.push(cos * 4.6, 0, sin * 4.6, cos * 6.45, 0, sin * 6.45)
  }
  const radialGeometry = new THREE.BufferGeometry()
  radialGeometry.setAttribute('position', new THREE.Float32BufferAttribute(radialPositions, 3))
  const radials = new THREE.LineSegments(
    radialGeometry,
    new THREE.LineBasicMaterial({ color: ARENA_MARKING, transparent: true, opacity: 0.45 }),
  )
  radials.position.y = 0.012
  scene.add(radials)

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
