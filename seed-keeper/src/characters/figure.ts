import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, SphereGeometry, TorusGeometry } from 'three'
import { SceneryBuilder } from '../world/builder'

/**
 * A procedural low-poly person. Each body part is merged into a single mesh
 * (body, head, two arms, two legs), so a character costs about six draw calls.
 * Animation is procedural: walk cycle, bob, squash-and-stretch and a set of poses.
 */

export type Pose = 'stand' | 'sit' | 'flute' | 'water' | 'kneel' | 'work' | 'cheer' | 'sad' | 'carry' | 'wave' | 'offer'

export interface FigureStyle {
  skin: number
  top: number
  bottom: number
  shoes?: number
  hair?: number
  hairStyle?: 'short' | 'bun' | 'braid' | 'none' | 'curly'
  /** Overall size (1 = Mitra, a child). */
  scale?: number
  /** Torso width multiplier. */
  girth?: number
  /** Forward stoop, 0..1 (Tulsi). */
  hunch?: number
  /** A long garment (saree, dhoti) that hides the legs under a skirt. */
  skirt?: number
  /** Extra details added to the body/head/hand builders before merging. */
  dress?: (parts: FigureParts) => void
}

export interface FigureParts {
  body: SceneryBuilder
  head: SceneryBuilder
  handR: SceneryBuilder
  handL: SceneryBuilder
  /** Proportions, so accessories line up with the figure. */
  dims: { shoulderY: number; neckY: number; headR: number; torsoW: number }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export class Figure {
  readonly root = new Group()
  private readonly hips = new Group()
  private readonly torso = new Group()
  private readonly head = new Group()
  /** Arm pivots are public so props (a watering can, a basket) can be attached to a hand. */
  readonly armL = new Group()
  readonly armR = new Group()
  private readonly legL = new Group()
  private readonly legR = new Group()
  private readonly legLen: number
  private phase = Math.random() * 10
  private time = Math.random() * 10
  pose: Pose = 'stand'
  /** Height of the seat when sitting (0 = on the ground). */
  seatHeight = 0
  /** Head turn toward something interesting, radians (relative to body). */
  lookYaw = 0
  /** Random glances around while idle. */
  curious = true
  readonly scale: number

  constructor(readonly style: FigureStyle) {
    const s = style.scale ?? 1
    this.scale = s
    const girth = style.girth ?? 1
    const legLen = 0.48
    this.legLen = legLen
    const torsoH = 0.62
    const torsoW = 0.3 * girth
    const shoulderY = torsoH + 0.02
    const neckY = torsoH + 0.1
    const headR = 0.33

    const body = new SceneryBuilder()
    const headB = new SceneryBuilder()
    const handR = new SceneryBuilder()
    const handL = new SceneryBuilder()

    // Torso: a rounded tunic, wider for plump characters
    body.add(new CylinderGeometry(torsoW * 0.85, torsoW * 1.2, torsoH, 9), style.top, { position: [0, torsoH / 2, 0] }, 0.05)
    body.add(new SphereGeometry(torsoW * 0.86, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), style.top, { position: [0, torsoH, 0], scale: [1, 0.45, 1] })
    if (style.skirt) {
      body.add(new ConeGeometry(torsoW * 1.25 + 0.1, style.skirt, 10, 1, true), style.bottom, { position: [0, -style.skirt / 2 + 0.12, 0], rotation: [Math.PI, 0, 0] }, 0.05)
    }
    body.add(new CylinderGeometry(0.09, 0.1, 0.12, 6), style.skin, { position: [0, neckY - 0.03, 0] })

    // Head
    headB.add(new SphereGeometry(headR, 10, 8), style.skin, { position: [0, headR * 0.9, 0] })
    for (const side of [-1, 1]) {
      headB.add(new SphereGeometry(0.038, 6, 4), 0x1e1410, { position: [side * 0.12, headR * 0.95, headR * 0.9] })
      headB.add(new SphereGeometry(0.05, 6, 4), 0xe39a7d, { position: [side * 0.2, headR * 0.72, headR * 0.76] })
      headB.add(new SphereGeometry(0.06, 6, 4), style.skin, { position: [side * headR * 0.97, headR * 0.85, 0], scale: [0.6, 1, 1] })
    }
    headB.add(new ConeGeometry(0.035, 0.08, 4), style.skin, { position: [0, headR * 0.82, headR * 1.0], rotation: [Math.PI / 2, 0, 0] })
    const hair = style.hair ?? 0x2f2119
    switch (style.hairStyle ?? 'short') {
      case 'short':
        headB.add(new SphereGeometry(headR * 1.06, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, { position: [0, headR * 0.95, -0.02] })
        break
      case 'curly':
        headB.add(new SphereGeometry(headR * 1.06, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, { position: [0, headR * 0.95, -0.02] })
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2
          headB.add(new SphereGeometry(0.09, 5, 4), hair, { position: [Math.cos(a) * headR * 0.75, headR * 1.55, Math.sin(a) * headR * 0.75 - 0.03] })
        }
        break
      case 'bun':
        headB.add(new SphereGeometry(headR * 1.05, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, { position: [0, headR * 0.95, -0.02] })
        headB.add(new SphereGeometry(0.15, 7, 5), hair, { position: [0, headR * 1.25, -headR * 0.85] })
        break
      case 'braid':
        headB.add(new SphereGeometry(headR * 1.06, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), hair, { position: [0, headR * 0.95, -0.02] })
        for (let i = 0; i < 4; i++) headB.add(new SphereGeometry(0.075 - i * 0.008, 6, 4), hair, { position: [0, headR * 0.7 - i * 0.13, -headR * 0.95 - i * 0.02] })
        headB.add(new SphereGeometry(0.05, 5, 4), 0xd9536f, { position: [0, headR * 0.7 - 0.55, -headR * 1.02] })
        break
      case 'none':
        break
    }

    // Hands (arms are built below; accessories in the hands go into handR / handL)
    handR.add(new SphereGeometry(0.075, 6, 5), style.skin, { position: [0, -0.44, 0] })
    handL.add(new SphereGeometry(0.075, 6, 5), style.skin, { position: [0, -0.44, 0] })
    handR.add(new CylinderGeometry(0.075, 0.065, 0.42, 6), style.top, { position: [0, -0.2, 0] })
    handL.add(new CylinderGeometry(0.075, 0.065, 0.42, 6), style.top, { position: [0, -0.2, 0] })

    style.dress?.({ body, head: headB, handR, handL, dims: { shoulderY, neckY, headR, torsoW } })

    // Assemble the rig
    this.root.add(this.hips)
    this.hips.position.y = legLen
    this.hips.add(this.torso)
    this.torso.add(body.build('torso'))
    this.head.position.y = neckY
    this.head.add(headB.build('head'))
    this.torso.add(this.head)
    for (const [arm, side, builder] of [[this.armL, -1, handL], [this.armR, 1, handR]] as const) {
      arm.position.set(side * (torsoW + 0.04), shoulderY, 0)
      arm.add(builder.build('arm'))
      this.torso.add(arm)
    }
    for (const [leg, side] of [[this.legL, -1], [this.legR, 1]] as const) {
      const lb = new SceneryBuilder()
      lb.add(new CylinderGeometry(0.085, 0.08, legLen - 0.06, 6), style.skirt ? style.skin : style.bottom, { position: [0, -legLen / 2 + 0.02, 0] })
      lb.add(new BoxGeometry(0.15, 0.08, 0.24), style.shoes ?? 0x5e3b22, { position: [0, -legLen + 0.04, 0.04] })
      leg.position.set(side * 0.13 * Math.min(1.3, girth), legLen, 0)
      leg.add(lb.build('leg'))
      this.root.add(leg)
    }
    this.root.scale.setScalar(s)
    this.root.traverse((o) => {
      if ((o as Mesh).isMesh) o.castShadow = true
    })
  }

  /** `speed` is ground speed in units per second (already in world scale). */
  animate(dt: number, speed: number): void {
    this.time += dt
    const k = Math.min(1, dt * 10)
    const st = this.style
    const moving = speed > 0.25
    const amount = Math.min(1, speed / (4 * this.scale))
    this.phase += dt * (5 + (speed / this.scale) * 1.6)
    const swing = Math.sin(this.phase) * 0.7 * amount

    // Targets for every joint; poses override the walk cycle when standing still.
    let legL = swing
    let legR = -swing
    let armLx = -swing * 0.9
    let armRx = swing * 0.9
    let armLz = -0.12
    let armRz = 0.12
    let hipsY = this.legLen + Math.abs(Math.sin(this.phase)) * 0.06 * amount
    let lean = (st.hunch ?? 0) * 0.5 + amount * 0.08
    let headX = -(st.hunch ?? 0) * 0.35
    let headY = this.lookYaw

    if (!moving) {
      const breathe = Math.sin(this.time * 2.2) * 0.012
      hipsY = this.legLen + breathe
      switch (this.pose) {
        case 'sit':
        case 'sad':
          hipsY = this.seatHeight / this.scale + 0.16
          legL = legR = -1.45
          armLx = armRx = -0.35
          if (this.pose === 'sad') {
            headX = 0.55
            lean = 0.35
            armLx = armRx = -0.9
            armLz = 0.35
            armRz = -0.35
          }
          break
        case 'kneel':
          hipsY = 0.3
          legL = legR = -1.2
          lean = 0.45
          armLx = armRx = -1.0 + Math.sin(this.time * 4) * 0.15
          headX = 0.3
          break
        case 'flute':
          armRx = -1.35
          armLx = -1.25
          armRz = -0.55
          armLz = 0.65
          headY += Math.sin(this.time * 1.3) * 0.12
          headX = Math.sin(this.time * 0.9) * 0.06
          break
        case 'water':
          armRx = -1.0
          armRz = 0.05
          lean = 0.12
          headX = 0.25
          break
        case 'work':
          armLx = armRx = -0.8 + Math.sin(this.time * 4) * 0.5
          armLz = 0.25
          armRz = -0.25
          lean = 0.3 + Math.sin(this.time * 4) * 0.08
          break
        case 'cheer':
          armLx = armRx = -2.7
          armLz = -0.4 - Math.sin(this.time * 8) * 0.2
          armRz = 0.4 + Math.sin(this.time * 8) * 0.2
          hipsY += Math.abs(Math.sin(this.time * 6)) * 0.12
          break
        case 'wave':
          armRx = -2.6
          armRz = 0.5 + Math.sin(this.time * 9) * 0.35
          break
        case 'carry':
          armLx = armRx = -1.1
          armLz = 0.35
          armRz = -0.35
          break
        case 'offer':
          armLx = armRx = -1.2
          armLz = 0.15
          armRz = -0.15
          headX = 0.15
          break
        case 'stand':
          if (this.curious) headY += Math.sin(this.time * 0.7) * Math.max(0, Math.sin(this.time * 0.23)) * 0.7
          legL = legR = 0
          break
      }
    }

    this.legL.rotation.x = lerp(this.legL.rotation.x, legL, k)
    this.legR.rotation.x = lerp(this.legR.rotation.x, legR, k)
    this.armL.rotation.x = lerp(this.armL.rotation.x, armLx, k)
    this.armR.rotation.x = lerp(this.armR.rotation.x, armRx, k)
    this.armL.rotation.z = lerp(this.armL.rotation.z, armLz, k)
    this.armR.rotation.z = lerp(this.armR.rotation.z, armRz, k)
    this.hips.position.y = lerp(this.hips.position.y, hipsY, k)
    this.torso.rotation.x = lerp(this.torso.rotation.x, lean, k)
    this.head.rotation.x = lerp(this.head.rotation.x, headX, k)
    this.head.rotation.y = lerp(this.head.rotation.y, headY, k * 0.6)
    // Legs follow the hips when sitting or kneeling
    const legY = Math.min(this.legLen, this.hips.position.y)
    this.legL.position.y = this.legR.position.y = legY

    // Squash and stretch on each step
    const squash = moving ? (0.05 - Math.abs(Math.sin(this.phase)) * 0.05) * amount : 0
    this.torso.scale.set(1 + squash, 1 - squash, 1 + squash)
  }
}

/** A watering can as its own mesh, so it can be shown or hidden in a hand. */
export function wateringCan(size = 1, color = 0x4f9a8a): Mesh {
  const b = new SceneryBuilder()
  addWateringCan(b, size, color)
  return b.build('watering-can')
}

/** Small reusable props. */
export function addWateringCan(b: SceneryBuilder, size = 1, color = 0x4f9a8a) {
  b.add(new CylinderGeometry(0.11 * size, 0.13 * size, 0.2 * size, 8), color, { position: [0.02, -0.55, 0.12 * size] }, 0.05)
  b.add(new CylinderGeometry(0.018 * size, 0.026 * size, 0.26 * size, 5), color, { position: [0.02, -0.5, 0.3 * size], rotation: [1.0, 0, 0] })
  b.add(new TorusGeometry(0.075 * size, 0.014 * size, 4, 8, Math.PI), color, { position: [0.02, -0.45, 0.12 * size], rotation: [0, Math.PI / 2, 0] })
}
