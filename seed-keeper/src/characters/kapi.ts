import { ConeGeometry, CylinderGeometry, Group, Mesh, SphereGeometry, TorusGeometry } from 'three'
import { SceneryBuilder } from '../world/builder'

const FUR = 0x8b5a2b
const FACE = 0xe8c39e

export type KapiAction = 'idle' | 'dig' | 'grab' | 'carry' | 'splash' | 'curl' | 'cheer'

/**
 * Kapi, the little monkey and the player's mood mirror.
 * `mood` runs from 0 (jittery, grabby) to 1 (calm, helpful); the animation shows it without any text.
 */
export class Kapi {
  readonly root = new Group()
  private readonly body = new Group()
  private readonly head = new Group()
  private readonly tail: Mesh
  private readonly limbs: Group[] = []
  private phase = 0
  private time = 0
  private twitch = 0
  mood = 0.5
  action: KapiAction = 'idle'

  constructor() {
    this.root.name = 'Kapi'
    this.root.add(this.body)
    this.body.position.y = 0.42

    const torso = new SceneryBuilder()
    torso.add(new SphereGeometry(0.22, 9, 7), FUR, { scale: [1, 1.15, 0.9] }, 0.05)
    torso.add(new SphereGeometry(0.15, 8, 6), FACE, { position: [0, -0.02, 0.1], scale: [1, 1.2, 0.6] })
    this.body.add(torso.build('kapi-body'))

    const headB = new SceneryBuilder()
    headB.add(new SphereGeometry(0.18, 9, 7), FUR, {}, 0.05)
    headB.add(new SphereGeometry(0.13, 8, 6), FACE, { position: [0, -0.02, 0.09], scale: [1.1, 0.95, 0.8] })
    headB.add(new SphereGeometry(0.075, 7, 5), FACE, { position: [0, -0.06, 0.17], scale: [1.2, 0.8, 0.9] })
    for (const side of [-1, 1]) {
      headB.add(new SphereGeometry(0.07, 7, 5), FUR, { position: [side * 0.18, 0.02, 0], scale: [0.5, 1, 1] })
      headB.add(new SphereGeometry(0.045, 6, 4), FACE, { position: [side * 0.2, 0.02, 0.01], scale: [0.4, 0.8, 0.8] })
      headB.add(new SphereGeometry(0.025, 5, 4), 0x1e1410, { position: [side * 0.055, 0.03, 0.2] })
    }
    headB.add(new ConeGeometry(0.03, 0.06, 4), FUR, { position: [0, 0.18, 0.02] })
    this.head.add(headB.build('kapi-head'))
    this.head.position.set(0, 0.3, 0.04)
    this.body.add(this.head)

    // Curly tail: one curled mesh that wags as a whole
    const tailB = new SceneryBuilder()
    tailB.add(new CylinderGeometry(0.025, 0.03, 0.4, 5), FUR, { position: [0, 0.18, -0.02], rotation: [-0.3, 0, 0] })
    tailB.add(new TorusGeometry(0.1, 0.025, 4, 10, Math.PI * 1.6), FUR, { position: [0, 0.42, -0.1], rotation: [0, Math.PI / 2, 0.6] })
    this.tail = tailB.build('kapi-tail')
    this.tail.position.set(0, -0.12, -0.18)
    this.body.add(this.tail)

    // Arms (front) and legs (back)
    const limbSpots: [number, number, number, number][] = [
      [-0.17, 0.08, 0.06, 0.32],
      [0.17, 0.08, 0.06, 0.32],
      [-0.12, -0.16, -0.04, 0.26],
      [0.12, -0.16, -0.04, 0.26],
    ]
    limbSpots.forEach(([x, y, z, len], i) => {
      const g = new Group()
      g.position.set(x, y, z)
      const lb = new SceneryBuilder()
      lb.add(new CylinderGeometry(0.04, 0.035, len, 5), FUR, { position: [0, -len / 2, 0] })
      lb.add(new SphereGeometry(0.05, 5, 4), i < 2 ? FACE : FUR, { position: [0, -len, 0.02] })
      g.add(lb.build('kapi-limb'))
      this.limbs.push(g)
      this.body.add(g)
    })
    this.root.traverse((o) => {
      if ((o as Mesh).isMesh) o.castShadow = true
    })
  }

  animate(dt: number, speed: number): void {
    this.time += dt
    const k = Math.min(1, dt * 10)
    const jitter = 1 - this.mood
    const moving = speed > 0.2
    this.phase += dt * (8 + speed * 2.5)

    let bodyY = 0.42
    let bodyX = 0
    let headX = 0
    let headY = 0
    let tailZ = Math.sin(this.time * (2 + jitter * 7)) * (0.2 + jitter * 0.4)
    const limbX = [0, 0, 0, 0]
    let scale = 1

    // Twitchy head glances when the mood is low
    this.twitch -= dt
    if (this.twitch <= 0) this.twitch = 0.2 + this.mood * 2 + Math.random() * 0.6
    const glance = Math.sin(this.twitch * 9) * jitter * 0.6

    if (moving) {
      // Hop along on all fours
      bodyY += Math.abs(Math.sin(this.phase)) * 0.16
      bodyX = 0.9
      headX = -0.8
      const sw = Math.sin(this.phase) * 0.9
      limbX[0] = limbX[1] = -0.6 + sw
      limbX[2] = limbX[3] = 0.6 - sw
    } else {
      switch (this.action) {
        case 'dig':
          bodyX = 1.0
          headX = -0.2
          limbX[0] = -1.2 + Math.sin(this.time * 18) * 0.6
          limbX[1] = -1.2 - Math.sin(this.time * 18) * 0.6
          limbX[2] = limbX[3] = 0.5
          tailZ = Math.sin(this.time * 14) * 0.6
          break
        case 'curl':
          bodyY = 0.28
          bodyX = 0.7
          headX = 0.6
          scale = 0.85
          limbX[0] = limbX[1] = -1.4
          limbX[2] = limbX[3] = -1.2
          tailZ = 0.1
          break
        case 'grab':
          bodyY += Math.abs(Math.sin(this.time * 10)) * 0.2
          limbX[0] = limbX[1] = -2.6
          headX = -0.3
          break
        case 'carry':
        case 'splash':
          limbX[0] = limbX[1] = -1.3 + (this.action === 'splash' ? Math.sin(this.time * 12) * 0.5 : 0)
          bodyY += Math.abs(Math.sin(this.time * 3)) * 0.04
          break
        case 'cheer':
          bodyY += Math.abs(Math.sin(this.time * 7)) * 0.25
          limbX[0] = limbX[1] = -2.8
          break
        case 'idle':
          // Sit upright; scratch now and then when restless, breathe slowly when calm
          limbX[2] = limbX[3] = -1.3
          bodyY = 0.34
          headY = glance + Math.sin(this.time * 0.6) * 0.3 * this.mood
          if (jitter > 0.5 && Math.sin(this.time * 1.7) > 0.6) limbX[1] = -2.9 + Math.sin(this.time * 20) * 0.2
          bodyY += Math.sin(this.time * (2 + jitter * 8)) * 0.01 * (1 + jitter * 3)
          break
      }
    }

    this.body.position.y += (bodyY - this.body.position.y) * k
    this.body.rotation.x += (bodyX - this.body.rotation.x) * k
    this.head.rotation.x += (headX - this.head.rotation.x) * k
    this.head.rotation.y += (headY - this.head.rotation.y) * k
    this.tail.rotation.z = tailZ
    this.body.scale.setScalar(this.body.scale.x + (scale - this.body.scale.x) * k)
    this.limbs.forEach((l, i) => (l.rotation.x += (limbX[i] - l.rotation.x) * k))
  }
}
