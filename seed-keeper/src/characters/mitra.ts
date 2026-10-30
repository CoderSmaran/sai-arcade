import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, SphereGeometry, TorusGeometry } from 'three'
import { part } from './parts'

const SKIN = 0xc68a5c
const HAIR = 0x2f2119
const KURTA = 0xf1e2c2
const SCARF = 0x3f9b5a
const PANTS = 0x8a5a36

/**
 * Mitra, the player: a small round-headed child with a green scarf.
 * Animated procedurally (bobbing walk, arm swing, squash and stretch, idle look-around).
 */
export class Mitra {
  readonly root = new Group()
  private readonly body = new Group()
  private readonly head = new Group()
  private readonly armL = new Group()
  private readonly armR = new Group()
  private readonly legL = new Group()
  private readonly legR = new Group()
  private phase = 0
  private idleTime = 0

  constructor() {
    this.root.name = 'Mitra'
    this.root.add(this.body)

    // Torso: a soft tunic
    this.body.add(part(new CylinderGeometry(0.26, 0.36, 0.62, 8), KURTA, 0, 0.78, 0))
    // Scarf around the neck, with a tail that hangs behind
    const scarf = part(new TorusGeometry(0.22, 0.075, 5, 10), SCARF, 0, 1.08, 0)
    scarf.rotation.x = Math.PI / 2
    this.body.add(scarf)
    const tail = part(new BoxGeometry(0.14, 0.38, 0.05), SCARF, 0.08, 0.92, -0.25)
    tail.rotation.x = 0.25
    this.body.add(tail)

    // Head: big and round, storybook proportions
    this.head.position.set(0, 1.38, 0)
    this.head.add(part(new SphereGeometry(0.33, 10, 8), SKIN))
    const hair = part(new SphereGeometry(0.35, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), HAIR, 0, 0.04, -0.02)
    this.head.add(hair)
    for (const side of [-1, 1]) {
      this.head.add(part(new SphereGeometry(0.04, 6, 4), 0x1e1410, side * 0.12, 0.02, 0.3))
      this.head.add(part(new SphereGeometry(0.055, 6, 4), 0xe39a7d, side * 0.2, -0.08, 0.25))
    }
    this.head.add(part(new ConeGeometry(0.035, 0.08, 4), SKIN, 0, -0.04, 0.33))
    this.body.add(this.head)

    // Arms and legs hang from pivot groups so they can swing.
    for (const [arm, side] of [[this.armL, -1], [this.armR, 1]] as const) {
      arm.position.set(side * 0.32, 1.0, 0)
      arm.add(part(new CylinderGeometry(0.07, 0.065, 0.42, 6), KURTA, 0, -0.2, 0))
      arm.add(part(new SphereGeometry(0.075, 6, 5), SKIN, 0, -0.44, 0))
      arm.rotation.z = side * 0.12
      this.body.add(arm)
    }
    for (const [leg, side] of [[this.legL, -1], [this.legR, 1]] as const) {
      leg.position.set(side * 0.13, 0.48, 0)
      leg.add(part(new CylinderGeometry(0.085, 0.08, 0.4, 6), PANTS, 0, -0.2, 0))
      leg.add(part(new BoxGeometry(0.15, 0.08, 0.24), 0x5e3b22, 0, -0.42, 0.04))
      this.root.add(leg)
    }
  }

  /** `speed` is the current ground speed in units per second. */
  animate(dt: number, speed: number): void {
    const moving = speed > 0.3
    const amount = Math.min(1, speed / 4)
    this.phase += dt * (5 + speed * 1.6)
    const swing = Math.sin(this.phase) * 0.7 * amount

    this.legL.rotation.x = swing
    this.legR.rotation.x = -swing
    this.armL.rotation.x = -swing * 0.9
    this.armR.rotation.x = swing * 0.9

    // Bob and squash-and-stretch on each step
    const bob = Math.abs(Math.sin(this.phase)) * 0.07 * amount
    this.body.position.y = bob
    this.body.scale.set(1 + (0.07 * amount - bob) * 0.4, 1 - (0.07 * amount - bob) * 0.4, 1 + (0.07 * amount - bob) * 0.4)

    if (moving) {
      this.idleTime = 0
      this.head.rotation.y *= 0.85
    } else {
      // Idle: breathe, and now and then look around curiously
      this.idleTime += dt
      this.body.scale.y = 1 + Math.sin(this.idleTime * 2.2) * 0.012
      const look = Math.sin(this.idleTime * 0.7) * Math.max(0, Math.sin(this.idleTime * 0.23)) * 0.7
      this.head.rotation.y += (look - this.head.rotation.y) * Math.min(1, dt * 3)
      this.legL.rotation.x *= 0.8
      this.legR.rotation.x *= 0.8
    }
  }
}
