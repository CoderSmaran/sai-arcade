import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, NormalBlending, Points, PointsMaterial, Scene } from 'three'

/**
 * One pooled particle system for splashes, sparkles, leaves, rain sparks and glowing motes.
 * CPU-simulated (it's only a few hundred points) and drawn in two calls: soft (normal) and glowing (additive).
 */
interface Particle {
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  life: number; maxLife: number
  r: number; g: number; b: number
  gravity: number
  size: number
}

export interface BurstOptions {
  count: number
  color: number | number[]
  speed?: number
  up?: number
  life?: number
  gravity?: number
  spread?: number
  size?: number
  glow?: boolean
}

function dotTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.4, 'rgba(255,255,255,0.8)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}

class Pool {
  readonly points: Points
  private readonly list: Particle[] = []
  private readonly pos: Float32Array
  private readonly col: Float32Array

  constructor(private readonly max: number, glow: boolean, texture: CanvasTexture) {
    this.pos = new Float32Array(max * 3)
    this.col = new Float32Array(max * 3)
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(this.pos, 3))
    geo.setAttribute('color', new BufferAttribute(this.col, 3))
    geo.setDrawRange(0, 0)
    const mat = new PointsMaterial({
      size: glow ? 0.35 : 0.22,
      map: texture,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: glow ? AdditiveBlending : NormalBlending,
      sizeAttenuation: true,
    })
    this.points = new Points(geo, mat)
    this.points.frustumCulled = false
  }

  add(p: Particle) {
    if (this.list.length >= this.max) this.list.shift()
    this.list.push(p)
  }

  update(dt: number) {
    let n = 0
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]
      p.life -= dt
      if (p.life <= 0) {
        this.list.splice(i, 1)
        continue
      }
      p.vy -= p.gravity * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
    }
    for (const p of this.list) {
      const fade = Math.min(1, p.life / (p.maxLife * 0.5))
      this.pos[n * 3] = p.x
      this.pos[n * 3 + 1] = p.y
      this.pos[n * 3 + 2] = p.z
      this.col[n * 3] = p.r * fade
      this.col[n * 3 + 1] = p.g * fade
      this.col[n * 3 + 2] = p.b * fade
      n++
    }
    const geo = this.points.geometry
    geo.setDrawRange(0, n)
    geo.attributes.position.needsUpdate = true
    geo.attributes.color.needsUpdate = true
  }
}

export class Particles {
  private readonly soft: Pool
  private readonly glow: Pool
  private readonly c = new Color()

  constructor(scene: Scene) {
    const tex = dotTexture()
    this.soft = new Pool(700, false, tex)
    this.glow = new Pool(500, true, tex)
    scene.add(this.soft.points, this.glow.points)
  }

  burst(x: number, y: number, z: number, o: BurstOptions): void {
    const colors = Array.isArray(o.color) ? o.color : [o.color]
    const pool = o.glow ? this.glow : this.soft
    for (let i = 0; i < o.count; i++) {
      this.c.set(colors[i % colors.length])
      const a = Math.random() * Math.PI * 2
      const sp = (o.speed ?? 1.5) * (0.4 + Math.random() * 0.6)
      const spread = o.spread ?? 0.2
      const life = (o.life ?? 0.9) * (0.6 + Math.random() * 0.5)
      pool.add({
        x: x + (Math.random() - 0.5) * spread,
        y: y + Math.random() * spread * 0.5,
        z: z + (Math.random() - 0.5) * spread,
        vx: Math.cos(a) * sp,
        vy: (o.up ?? 2) * (0.5 + Math.random() * 0.7),
        vz: Math.sin(a) * sp,
        life,
        maxLife: life,
        r: this.c.r, g: this.c.g, b: this.c.b,
        gravity: o.gravity ?? 6,
        size: o.size ?? 1,
      })
    }
  }

  splash(x: number, y: number, z: number): void {
    this.burst(x, y + 0.2, z, { count: 18, color: [0x7cc6ff, 0xb9e4ff, 0x3f8fc4], speed: 1.4, up: 2.2, life: 0.7 })
  }

  sparkle(x: number, y: number, z: number): void {
    this.burst(x, y + 0.3, z, { count: 22, color: [0xffd166, 0xfff1b8, 0xf29a2e], speed: 0.9, up: 1.8, gravity: 0.6, life: 1.4, glow: true })
  }

  leaves(x: number, y: number, z: number): void {
    this.burst(x, y + 0.2, z, { count: 12, color: [0x4f8f3e, 0x86b553, 0x6a4a2b], speed: 1.6, up: 2.5, life: 0.9 })
  }

  dust(x: number, y: number, z: number): void {
    this.burst(x, y + 0.05, z, { count: 10, color: [0xb98a5a, 0xd9b48a], speed: 0.9, up: 0.9, gravity: 2, life: 0.8 })
  }

  update(dt: number): void {
    this.soft.update(dt)
    this.glow.update(dt)
  }
}
