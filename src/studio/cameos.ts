import * as T from 'three'
import { basic, light, mesh, V } from '../common'
import { alloy } from '../surface'

/**
 * Retro-futuristic Orbital Perodua Myvi 2157 ("King of the Galaxy") cruising
 * through Nusantara low orbit with twin flashing high-beams & cyan ion thrusters!
 */
export function buildOrbitalMyvi(scene: T.Scene) {
  const root = new T.Group()
  const body = alloy('#f6f8ff', 0.45, 0.28)
  const roof = alloy('#141c34', 0.65, 0.26)
  const trim = alloy('#ffbe46', 0.78, 0.3)
  const beamMat = basic('#ffffff', 9)
  const tailMat = basic('#ff1f3a', 6)
  const thrusterMat = basic('#36e8ff', 7)

  // Compact hatchback chassis silhouette
  mesh(root, new T.BoxGeometry(2.1, 0.92, 4.3), body, 0, 0, 0)
  mesh(root, new T.BoxGeometry(1.88, 0.74, 2.35), roof, 0, 0.76, 0.25)
  mesh(root, new T.BoxGeometry(2.18, 0.14, 4.36), trim, 0, -0.35, 0)

  // Twin orbital booster nacelles tucked beneath fenders
  for (const s of [-1, 1]) {
    const pod = mesh(root, new T.CylinderGeometry(0.24, 0.3, 1.8, 12), roof, s * 1.18, -0.25, 0.4)
    pod.rotation.x = Math.PI * 0.5
    mesh(root, new T.SphereGeometry(0.22, 10, 8), thrusterMat, s * 1.18, -0.25, 1.38)
    // High-beam headlights & brake lights
    mesh(root, new T.BoxGeometry(0.46, 0.2, 0.12), beamMat, s * 0.66, 0.05, -2.16)
    mesh(root, new T.BoxGeometry(0.42, 0.24, 0.12), tailMat, s * 0.68, 0.12, 2.16)
  }

  const leftBeam = light(root, '#d8f4ff', 9.5, -0.66, 0.05, -2.4, 0.65)
  const rightBeam = light(root, '#d8f4ff', 9.5, 0.66, 0.05, -2.4, 0.65)
  scene.add(root)

  const pos = new V()
  let flashBoost = 0

  return {
    position: pos,
    flash() {
      flashBoost = 2.4
    },
    tick(t: number, dt: number) {
      flashBoost = Math.max(0, flashBoost - dt)
      // Wide graceful orbital pass around the home sector (starts distant so player discovers it)
      const a = t * 0.065 - 0.65
      const rx = 250
      const rz = 210
      pos.set(Math.cos(a) * rx - 60, 26 + Math.sin(t * 0.35) * 14, Math.sin(a) * rz - 230)
      root.position.copy(pos)
      root.rotation.set(0.08 * Math.sin(t * 0.9), -a + Math.PI, 0.12 * Math.cos(a))
      const blink = flashBoost > 0 ? (Math.sin(t * 28) > 0 ? 1.5 : 0.2) : Math.sin(t * 4.5) > 0.72 ? 1.1 : 0.35
      leftBeam.material.opacity = 0.35 + blink * 0.45
      rightBeam.material.opacity = 0.35 + blink * 0.45
      const sc = 7.5 + blink * 4.5
      leftBeam.scale.setScalar(sc)
      rightBeam.scale.setScalar(sc)
    },
  }
}
