import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { DigitalTwinState } from '../types/digitalTwin'
import { createVehicle } from './objects/vehicle'
import { createSensorIndicators } from './visualization/sensorIndicators'

export function init(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xe2e8f0)

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
  camera.position.set(4, 3.5, -6)

  const controls = new OrbitControls(camera, canvas)
  controls.target.set(0, 0.5, 0)
  controls.enableDamping = true
  controls.update()

  scene.add(new THREE.AmbientLight(0xffffff, 1.8))
  const sunlight = new THREE.DirectionalLight(0xffffff, 2)
  sunlight.position.set(4, 8, -4)
  scene.add(sunlight)

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }),
  )
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  scene.add(new THREE.GridHelper(20, 20, 0x94a3b8, 0xe2e8f0))

  const vehicle = createVehicle()
  const indicators = createSensorIndicators()
  scene.add(vehicle, indicators.group)

  const container = canvas.parentElement ?? canvas
  function resize() {
    const width = container.clientWidth
    const height = container.clientHeight
    if (width === 0 || height === 0) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()

  let frame = requestAnimationFrame(function render() {
    controls.update()
    renderer.render(scene, camera)
    frame = requestAnimationFrame(render)
  })

  function update(state: DigitalTwinState) {
    indicators.update(state)
  }

  function dispose() {
    cancelAnimationFrame(frame)
    observer.disconnect()
    controls.dispose()
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
        object.geometry.dispose()
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((material) => material.dispose())
      }
    })
    renderer.dispose()
  }

  return { update, dispose }
}
