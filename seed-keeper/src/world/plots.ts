import { ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, type Scene } from 'three'
import { FRUIT, GARDEN, WORLD } from '../game/config'
import { gradeMaterial } from '../engine/colorGrade'
import { Icon } from '../engine/icons'
import { worldRandom } from '../engine/random'
import { SceneryBuilder } from './builder'
import { terrainHeight } from './terrain'

export type PlotState = 'empty' | 'planted' | 'watered' | 'sprouting' | 'growing' | 'fruiting' | 'wilted' | 'destroyed'
export type PlotAction = 'plant' | 'water' | 'weed' | 'replant' | 'cover' | 'tie' | 'harvest'
/** Scripted destiny for a plot: normal luck, never sprouts, or always sprouts. */
export type PlotFate = 'normal' | 'stubborn' | 'bloom'

export type GardenEvent = 'planted' | 'watered' | 'tendBare' | 'sprouted' | 'stayedBare' | 'fruit' | 'wilted' | 'weeded' | 'covered' | 'replanted' | 'tied' | 'harvested'

// ---- Shared geometry and materials (built once, reused by every plot)

const soil = (color: number) => gradeMaterial(new MeshStandardMaterial({ color, flatShading: true, roughness: 1 }))
const DRY = soil(0xa8764a)
const WET = soil(0x5c3b23)
const WILTED = gradeMaterial(new MeshStandardMaterial({ color: 0x8a6a3a, flatShading: true, roughness: 1 }))
/** Storm-killed plants: dark, grey-brown and flattened, so the loss is obvious at a glance. */
const DEAD = gradeMaterial(new MeshStandardMaterial({ color: 0x4a3a2a, flatShading: true, roughness: 1 }))
const moundGeo = new CylinderGeometry(0.82, 0.95, 0.24, 8)

function shared(build: (b: SceneryBuilder) => void): Mesh {
  const b = new SceneryBuilder()
  build(b)
  return b.build('plot-part')
}

const SEED = shared((b) => {
  for (const [x, z] of [[-0.12, 0.05], [0.1, -0.08], [0.02, 0.12]]) b.add(new SphereGeometry(0.07, 6, 4), 0x6b4423, { position: [x, 0.16, z], scale: [1, 0.6, 1] })
})
const SPROUT = shared((b) => {
  b.add(new CylinderGeometry(0.025, 0.03, 0.3, 5), 0x5fa046, { position: [0, 0.15, 0] })
  b.add(new SphereGeometry(0.13, 6, 4), 0x7cc25a, { position: [-0.1, 0.32, 0], scale: [1.3, 0.35, 0.7], rotation: [0, 0, 0.4] })
  b.add(new SphereGeometry(0.13, 6, 4), 0x6ab24c, { position: [0.1, 0.34, 0], scale: [1.3, 0.35, 0.7], rotation: [0, 0, -0.4] })
})
const PLANT = shared((b) => {
  b.add(new CylinderGeometry(0.04, 0.07, 0.9, 5), 0x4f8f3e, { position: [0, 0.45, 0] })
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    const h = 0.35 + (i % 3) * 0.2
    b.add(new SphereGeometry(0.2, 6, 4), i % 2 ? 0x5fa046 : 0x4f8f3e, { position: [Math.cos(a) * 0.22, h, Math.sin(a) * 0.22], scale: [1.4, 0.4, 0.8], rotation: [0, -a, 0.5] }, 0.1)
  }
  b.add(new SphereGeometry(0.28, 7, 5), 0x6ab24c, { position: [0, 0.95, 0], scale: [1, 0.7, 1] }, 0.1)
})
const FRUITS = shared((b) => {
  for (const [x, y, z] of [[0.25, 0.6, 0.1], [-0.2, 0.75, 0.15], [0.05, 0.5, -0.25], [-0.15, 0.95, -0.1]]) b.add(new SphereGeometry(0.11, 7, 5), 0xe8562e, { position: [x, y, z] })
})
const WEED = shared((b) => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    b.add(new ConeGeometry(0.05, 0.42, 3), 0x3d5a2a, { position: [Math.cos(a) * 0.1, 0.32, Math.sin(a) * 0.1], rotation: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] })
  }
})
const STAKE = shared((b) => {
  b.add(new CylinderGeometry(0.03, 0.035, 1.2, 4), 0x8a5a36, { position: [0.18, 0.6, 0.1] })
  b.add(new CylinderGeometry(0.06, 0.06, 0.05, 6), 0xd9b25f, { position: [0.12, 0.55, 0.06] })
  b.add(new CylinderGeometry(0.06, 0.06, 0.05, 6), 0xd9b25f, { position: [0.12, 0.85, 0.06] })
})
const COVER = shared((b) => {
  b.add(new ConeGeometry(0.95, 0.7, 4, 1, true), 0xd9b25f, { position: [0, 0.48, 0], rotation: [0, Math.PI / 4, 0] }, 0.15)
})

function instance(template: Mesh, shadow = false): Mesh {
  const m = new Mesh(template.geometry, template.material)
  m.castShadow = shadow
  m.receiveShadow = true
  m.visible = false
  return m
}

const easeOutBack = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2)

// ---- A single plot

export class Plot {
  readonly group = new Group()
  state: PlotState = 'empty'
  fate: PlotFate = 'normal'
  /** Has this plot already failed to sprout at least once? */
  bare = false
  weeds = 0
  moisture = 0
  covered = false
  /** Stem tied to a stake against the storm wind. */
  tied = false
  /** Fruit picked at the harvest festival. */
  harvested = false
  fruitGiven = 0
  /** How many times this plot has been watered while bare. */
  bareWaterCount = 0
  /** Set while Kapi (or a level) is busy with this plot. */
  claimed = false
  private timer = 0
  private dryTime = 0
  private readonly mound: Mesh
  private readonly seed = instance(SEED)
  private readonly sprout = instance(SPROUT)
  private readonly plant = instance(PLANT, true)
  private readonly fruits = instance(FRUITS)
  private readonly weed = instance(WEED)
  private readonly cover = instance(COVER, true)
  private readonly stake = instance(STAKE)
  readonly icon = new Icon(0.5)

  constructor(readonly id: string, readonly x: number, readonly z: number) {
    const y = terrainHeight(x, z)
    this.group.position.set(x, y, z)
    this.mound = new Mesh(moundGeo, DRY)
    this.mound.position.y = 0.06
    this.mound.receiveShadow = true
    this.mound.rotation.y = worldRandom.range(0, 1)
    this.group.add(this.mound, this.seed, this.sprout, this.plant, this.fruits, this.weed, this.cover, this.stake, this.icon.sprite)
    this.icon.sprite.position.y = 1.7
    this.weed.position.set(0.35, 0, -0.3)
    this.refresh()
  }

  /** What Mitra can do here right now (or null). */
  action(storm: boolean, harvest = false): PlotAction | null {
    if (harvest) return this.state === 'fruiting' && !this.harvested ? 'harvest' : null
    if (storm) {
      // In the storm: cover small seedlings, tie up taller plants. (No watering in the rain.)
      if (!this.covered && (this.state === 'sprouting' || this.state === 'planted' || this.state === 'watered')) return 'cover'
      if (!this.tied && (this.state === 'growing' || this.state === 'fruiting')) return 'tie'
      return null
    }
    if (this.weeds > 0 && this.state !== 'destroyed') return 'weed'
    switch (this.state) {
      case 'empty': return 'plant'
      case 'destroyed': return 'replant'
      case 'planted':
      case 'wilted': return 'water'
      case 'growing':
      case 'fruiting': return this.moisture < 0.6 ? 'water' : null
      default: return null
    }
  }

  get growing(): boolean {
    return this.state === 'sprouting' || this.state === 'growing' || this.state === 'fruiting'
  }

  plantSeed(): void {
    this.state = 'planted'
    this.moisture = 0
    this.bare = false
    this.bareWaterCount = 0
    this.tied = false
    this.harvested = false
    this.fruitGiven = 0
    this.refresh()
  }

  /** Returns true when this watering counts as tending a plot that hasn't sprouted. */
  waterIt(): boolean {
    const tendingBare = this.state === 'planted' && this.bare
    if (tendingBare) this.bareWaterCount++
    this.moisture = 1
    this.dryTime = 0
    if (this.state === 'planted') {
      this.state = 'watered'
      this.timer = 0
    } else if (this.state === 'wilted') {
      this.state = 'growing'
    }
    this.refresh()
    return tendingBare
  }

  pullWeed(): void {
    this.weeds = 0
    this.refresh()
  }

  coverIt(): void {
    this.covered = true
    this.refresh()
  }

  tieIt(): void {
    this.tied = true
    this.refresh()
  }

  /** Pick this plant's fruit at the harvest. */
  harvestIt(): void {
    this.harvested = true
    this.refresh()
  }

  uncover(): void {
    this.covered = false
    this.refresh()
  }

  destroy(): void {
    this.state = 'destroyed'
    this.weeds = 0
    this.covered = false
    this.tied = false
    this.moisture = 0
    this.refresh()
  }

  /** Kapi digs up a bare seed: the seed is damaged and the plot is empty again. */
  digUp(): void {
    this.state = 'empty'
    this.bare = false
    this.refresh()
  }

  /** Force a state (used by scripted scenes and Level 4 setup). */
  setState(state: PlotState): void {
    this.state = state
    this.timer = 0
    if (state === 'growing' || state === 'fruiting' || state === 'sprouting') this.moisture = 1
    this.refresh()
  }

  update(dt: number, emit: (e: GardenEvent, plot: Plot) => void, addFruit: (n: number) => void): void {
    this.timer += dt
    const blocked = this.weeds > 0
    if (this.growing) this.moisture = Math.max(0, this.moisture - GARDEN.dryRate * dt)

    switch (this.state) {
      case 'watered':
        if (blocked) break
        if (this.timer >= GARDEN.sproutDelay) {
          const chance = this.fate === 'stubborn' ? 0 : this.fate === 'bloom' ? 1 : this.bare ? GARDEN.lateBloomChance : FRUIT.sproutChance
          if (Math.random() < chance) {
            this.state = 'sprouting'
            this.timer = 0
            this.sprout.scale.setScalar(0.01)
            emit('sprouted', this)
          } else {
            this.state = 'planted'
            this.bare = true
            this.moisture = 0
            emit('stayedBare', this)
          }
          this.refresh()
        }
        break
      case 'sprouting': {
        const t = Math.min(1, this.timer / GARDEN.sproutAnimation)
        this.sprout.scale.setScalar(Math.max(0.01, easeOutBack(t)))
        if (t >= 1) {
          this.state = 'growing'
          this.timer = 0
          this.refresh()
        }
        break
      }
      case 'growing': {
        if (this.moisture <= 0) {
          this.dryTime += dt
          if (this.dryTime > GARDEN.wiltAfterDry) {
            this.state = 'wilted'
            emit('wilted', this)
            this.refresh()
          }
          break
        }
        this.dryTime = 0
        if (blocked) break
        const t = Math.min(1, this.timer / GARDEN.growTime)
        this.plant.scale.setScalar(0.35 + 0.65 * easeOutBack(Math.min(1, t * 1.05)))
        if (t >= 1) {
          this.state = 'fruiting'
          this.timer = 0
          this.refresh()
        }
        break
      }
      case 'fruiting':
        if (this.moisture > 0 && !blocked && this.fruitGiven < GARDEN.fruitPerPlot && this.timer >= GARDEN.fruitInterval) {
          this.timer = 0
          this.fruitGiven++
          addFruit(1)
          emit('fruit', this)
        }
        break
    }
    // Gentle sway for living plants
    if (this.plant.visible && this.state !== 'destroyed') this.plant.rotation.z = Math.sin(this.timer * 1.3 + this.x) * 0.04
    this.refreshIcon()
  }

  /** Show the right meshes for the current state. */
  refresh(): void {
    const s = this.state
    this.mound.material = this.moisture > 0.3 || s === 'watered' ? WET : DRY
    this.seed.visible = s === 'planted' || s === 'watered'
    this.sprout.visible = s === 'sprouting'
    this.plant.visible = s === 'growing' || s === 'fruiting' || s === 'wilted' || s === 'destroyed'
    this.plant.material = s === 'destroyed' ? DEAD : s === 'wilted' ? WILTED : (PLANT.material as MeshStandardMaterial)
    this.plant.rotation.set(s === 'destroyed' ? 1.5 : s === 'wilted' ? 0.35 : 0, 0, s === 'destroyed' ? 0.4 : 0)
    this.mound.material = s === 'destroyed' ? DEAD : this.mound.material
    if (s === 'growing' && this.timer === 0) this.plant.scale.setScalar(0.35)
    if (s === 'fruiting' || s === 'wilted' || s === 'destroyed') this.plant.scale.setScalar(1)
    this.fruits.visible = s === 'fruiting' && !this.harvested
    this.weed.visible = this.weeds > 0
    this.cover.visible = this.covered
    this.stake.visible = this.tied && (s === 'growing' || s === 'fruiting')
    this.refreshIcon()
  }

  private refreshIcon(): void {
    const s = this.state
    let icon: string | null = null
    if (s === 'empty') icon = '🫘'
    else if (s === 'destroyed') icon = '🥀'
    else if (this.weeds > 0) icon = '✋'
    else if (s === 'wilted') icon = '🥀'
    else if (s === 'planted' || (this.growing && this.moisture < 0.25)) icon = '💧'
    this.icon.set(icon)
  }
}

// ---- The garden field

export class Garden {
  readonly group = new Group()
  readonly plots: Plot[] = []
  private weedTimer = 0
  weedsEnabled = true
  storm = false
  harvest = false
  private listeners: ((e: GardenEvent, plot: Plot) => void)[] = []

  constructor(scene: Scene, private readonly addFruit: (n: number) => void) {
    this.group.name = 'garden'
    scene.add(this.group)
    this.resize(3)
  }

  /** Listen for garden events; returns a function that stops listening. */
  onEvent(fn: (e: GardenEvent, plot: Plot) => void): () => void {
    this.listeners.push(fn)
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn)
    }
  }

  emit = (e: GardenEvent, plot: Plot): void => {
    this.listeners.forEach((fn) => fn(e, plot))
  }

  /** Lay out an n × n grid of plots (3 × 3 at first, 5 × 5 in Level 4). Existing plots keep their state. */
  resize(n: number): void {
    const g = WORLD.garden
    const keep = new Map(this.plots.map((p) => [p.id, p]))
    this.plots.length = 0
    this.group.clear()
    const offset = (n - 1) / 2
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        // Keep the original 3 × 3 plots in the centre when the field grows.
        const id = `${i - offset},${j - offset}`
        const plot = keep.get(id) ?? new Plot(id, g.x + (i - offset) * g.spacing, g.z + (j - offset) * g.spacing)
        this.plots.push(plot)
        this.group.add(plot.group)
      }
    }
  }

  update(dt: number): void {
    for (const p of this.plots) p.update(dt, this.emit, this.addFruit)
    if (!this.weedsEnabled) return
    this.weedTimer += dt
    if (this.weedTimer >= GARDEN.weedInterval) {
      this.weedTimer = 0
      const candidates = this.plots.filter((p) => p.weeds === 0 && p.state !== 'empty' && p.state !== 'destroyed')
      if (candidates.length) {
        const p = candidates[Math.floor(Math.random() * candidates.length)]
        p.weeds = 1
        p.refresh()
      }
    }
  }

  count(fn: (p: Plot) => boolean): number {
    return this.plots.filter(fn).length
  }
}
