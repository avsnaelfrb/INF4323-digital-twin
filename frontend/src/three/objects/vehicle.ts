import * as THREE from 'three'

// Model sederhana; mobil menghadap -Z dan tidak berpindah di scene.
export function createVehicle(): THREE.Group {
  const vehicle = new THREE.Group()

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.4, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x2563eb }),
  )
  body.position.y = 0.45
  vehicle.add(body)

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.4, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x93c5fd }),
  )
  cabin.position.set(0, 0.85, 0.25)
  vehicle.add(cabin)

  const wheelGeometry = new THREE.CylinderGeometry(0.25, 0.25, 0.16, 16)
  const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x1f2430 })
  for (const x of [-0.85, 0.85]) {
    for (const z of [-0.75, 0.75]) {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial)
      wheel.rotation.z = Math.PI / 2
      wheel.position.set(x, 0.25, z)
      vehicle.add(wheel)
    }
  }

  return vehicle
}
