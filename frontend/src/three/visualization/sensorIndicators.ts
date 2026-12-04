import * as THREE from 'three'
import type { DigitalTwinState } from '../../types/digitalTwin'

const CM_TO_UNIT = 0.1

export function createSensorIndicators() {
  const group = new THREE.Group()

  // Ilustrasi jarak hasil pembacaan ultrasonic, bukan rekonstruksi objek fisik.
  const obstacle = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.2, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true }),
  )
  obstacle.position.y = 0.6
  obstacle.visible = false
  group.add(obstacle)

  const motion = new THREE.Mesh(
    new THREE.TorusGeometry(1.8, 0.05, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
  )
  motion.rotation.x = Math.PI / 2
  motion.position.y = 0.05
  motion.visible = false
  group.add(motion)

  function update(state: DigitalTwinState) {
    const distance = state.physical.sensors.ultrasonic.distance_cm
    obstacle.visible = distance !== null && state.virtual.obstacle_visible
    if (distance !== null && state.virtual.obstacle_visible) {
      obstacle.position.z = -distance * CM_TO_UNIT
    }
    motion.visible = state.virtual.motion_indicator_visible
  }

  return { group, update }
}
