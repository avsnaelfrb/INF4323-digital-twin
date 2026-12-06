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

  function update(state: DigitalTwinState) {
    const distance = state.physical.sensors.ultrasonic.distance_cm
    obstacle.visible = distance !== null && state.virtual.obstacle_visible
    if (distance !== null && state.virtual.obstacle_visible) {
      obstacle.position.z = -distance * CM_TO_UNIT
    }
  }

  return { group, update }
}
