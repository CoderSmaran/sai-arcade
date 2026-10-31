import {
  BoxGeometry,
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Scene,
} from 'three'
import { WORLD } from '../game/config'
import { gradeMaterial } from '../engine/colorGrade'
import { audio } from '../engine/audio'
import { settings } from '../game/settings'
import { wind } from './grass'
import { terrainHeight } from './terrain'
import type { Lighting } from './lighting'

const DROPS = 1400

/**
 * Storm effects: instanced rain that follows the camera, growing puddles, soft and infrequent
 * lightning (off with reduced motion), pots the wind can knock over, and the rainbow afterwards.
 */
export class Weather {
  private readonly rain: InstancedMesh
  private readonly drops: { x: number; y: number; z: number; speed: number }[] = []
  private readonly puddles: Mesh[] = []
  readonly pots: Mesh[] = []
  private readonly rainbow: Group
  private readonly flash: HTMLElement
  private readonly m = new Matrix4()
  private readonly q = new Quaternion()
  /** 0 = dry, 1 = downpour. */
  rainAmount = 0
  lightning = false
  private lightningTimer = 8
  private flashTime = 0
  private puddleGrowth = 0
  private rainbowTarget = 0

  constructor(scene: Scene, ui: HTMLElement, private readonly lighting: Lighting) {
    const dropMat = new MeshBasicMaterial({ color: 0xbfd6ee, transparent: true, opacity: 0.55, depthWrite: false })
    this.rain = new InstancedMesh(new BoxGeometry(0.02, 0.6, 0.02), dropMat, DROPS)
    this.rain.frustumCulled = false
    this.rain.visible = false
    for (let i = 0; i < DROPS; i++) this.drops.push({ x: (Math.random() - 0.5) * 36, y: Math.random() * 16, z: (Math.random() - 0.5) * 36, speed: 14 + Math.random() * 6 })
    scene.add(this.rain)

    // Puddles around the field and along the road
    const puddleMat = gradeMaterial(new MeshStandardMaterial({ color: 0x4a6a80, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.75 }))
    const g = WORLD.garden
    for (const [x, z, r] of [[g.x - 4, g.z - 7.5, 1.1], [g.x + 5, g.z - 7, 0.9], [g.x - 7.5, g.z + 3, 0.8], [g.x + 7.6, g.z + 5, 1], [-6, -3, 1.2], [5, -2.6, 0.9]] as const) {
      const p = new Mesh(new CircleGeometry(r, 12), puddleMat)
      p.rotation.x = -Math.PI / 2
      p.position.set(x, terrainHeight(x, z) + 0.03, z)
      p.scale.setScalar(0.001)
      p.receiveShadow = true
      p.userData.r = r
      this.puddles.push(p)
      scene.add(p)
    }

    // Clay pots by the field that the wind can tip over
    const potMat = gradeMaterial(new MeshStandardMaterial({ color: 0xc8673e, flatShading: true }))
    for (const [x, z] of [[g.x - 8.4, g.z - 5], [g.x - 8.4, g.z - 4], [g.x + 8.5, g.z - 6.5], [g.x + 8.5, g.z + 1]] as const) {
      const pot = new Mesh(new SphereGeometry(0.32, 8, 6), potMat)
      pot.scale.set(1, 1.15, 1)
      pot.position.set(x, terrainHeight(x, z) + 0.34, z)
      pot.castShadow = true
      pot.userData.base = pot.position.clone()
      this.pots.push(pot)
      scene.add(pot)
    }

    // Rainbow: seven thin arcs in the eastern sky
    this.rainbow = new Group()
    const colors = [0xe0473d, 0xf29a2e, 0xf5d142, 0x6cc24a, 0x3f8fc4, 0x5a5fc4, 0x9a5fc4]
    colors.forEach((c, i) => {
      const arc = new Mesh(new TorusGeometry(46 - i * 1.4, 0.7, 6, 64, Math.PI), new MeshBasicMaterial({ color: new Color(c), transparent: true, opacity: 0, fog: false, depthWrite: false }))
      this.rainbow.add(arc)
    })
    this.rainbow.position.set(70, -6, -20)
    this.rainbow.rotation.y = -Math.PI / 2.4
    this.rainbow.visible = false
    scene.add(this.rainbow)

    this.flash = document.createElement('div')
    this.flash.className = 'lightning-flash'
    ui.appendChild(this.flash)
  }

  /** The wind knocks the pots over (they roll onto their sides). */
  knockPots(): void {
    this.pots.forEach((p, i) => {
      p.rotation.z = (i % 2 ? 1 : -1) * 1.5
      p.position.y = (p.userData.base as Vector3).y - 0.08
    })
  }

  standPots(): void {
    this.pots.forEach((p) => {
      p.rotation.set(0, 0, 0)
      p.position.copy(p.userData.base as Vector3)
    })
  }

  showRainbow(show: boolean): void {
    this.rainbowTarget = show ? 0.55 : 0
    if (show) this.rainbow.visible = true
  }

  /** Puddles grow while it rains, and shrink away afterwards. */
  update(dt: number, focus: Vector3): void {
    // Rain
    this.rain.visible = this.rainAmount > 0.01
    if (this.rain.visible) {
      const count = Math.floor(DROPS * this.rainAmount)
      this.rain.count = count
      const slant = wind.value * 0.5
      this.q.setFromAxisAngle(new Vector3(1, 0, 0.3).normalize(), -slant)
      for (let i = 0; i < count; i++) {
        const d = this.drops[i]
        d.y -= d.speed * dt
        d.x += slant * d.speed * dt * 0.3
        if (d.y < 0) {
          d.y = 14 + Math.random() * 4
          d.x = (Math.random() - 0.5) * 36
          d.z = (Math.random() - 0.5) * 36
        }
        this.m.compose(new Vector3(focus.x + d.x, focus.y - 2 + d.y, focus.z + d.z), this.q, new Vector3(1, 1, 1))
        this.rain.setMatrixAt(i, this.m)
      }
      this.rain.instanceMatrix.needsUpdate = true
    }
    this.puddleGrowth = Math.max(0, Math.min(1, this.puddleGrowth + (this.rainAmount > 0.3 ? dt / 25 : -dt / 40)))
    for (const p of this.puddles) p.scale.setScalar(Math.max(0.001, this.puddleGrowth))

    // Lightning: soft, infrequent, and never with reduced motion
    if (this.lightning && !settings.reducedMotion) {
      this.lightningTimer -= dt
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 9 + Math.random() * 10
        this.flashTime = 0.35
        setTimeout(() => audio.thunder(), 700 + Math.random() * 1200)
      }
    }
    if (this.flashTime > 0) {
      this.flashTime -= dt
      const k = Math.max(0, this.flashTime / 0.35)
      this.flash.style.opacity = String(0.22 * k)
      this.lighting.flash(k)
      if (this.flashTime <= 0) this.lighting.flash(0)
    } else this.flash.style.opacity = '0'

    // Rainbow fade
    for (const arc of this.rainbow.children) {
      const mat = (arc as Mesh).material as MeshBasicMaterial
      mat.opacity += (this.rainbowTarget - mat.opacity) * Math.min(1, dt * 0.5)
    }
    if (this.rainbowTarget === 0 && ((this.rainbow.children[0] as Mesh).material as MeshBasicMaterial).opacity < 0.01) this.rainbow.visible = false
  }
}
