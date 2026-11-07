import { Raycaster, Vector2, Vector3, type Camera, type Object3D } from 'three'
import { GARDEN } from './config'

/** Something Mitra can use or talk to. `label` returns null when there's nothing to do right now. */
export interface Interactable {
  id: string
  position: Vector3
  radius: number
  label: () => string | null
  act: () => void
  /** Meshes that can be tapped/clicked to walk over and use this. */
  hit?: Object3D[]
  /** Higher wins when two things are equally close (e.g. a person over a plot). */
  priority?: number
}

/**
 * Finds the nearest usable thing, shows a prompt for it, and handles
 * "tap an object to walk to it and use it" (the Little Sprouts style of play).
 */
export class Interaction {
  /** Everything currently registered (read-only for the map). */
  items: Interactable[] = []
  current: Interactable | null = null
  /** Set when the player tapped an object: walk there, then use it. */
  pending: Interactable | null = null
  enabled = true
  private raycaster = new Raycaster()

  add(item: Interactable): void {
    this.items = this.items.filter((i) => i.id !== item.id)
    this.items.push(item)
  }

  remove(id: string): void {
    this.items = this.items.filter((i) => i.id !== id)
    if (this.current?.id === id) this.current = null
    if (this.pending?.id === id) this.pending = null
  }

  inReach(item: Interactable, pos: Vector3): boolean {
    return Math.hypot(item.position.x - pos.x, item.position.z - pos.z) <= item.radius + GARDEN.reach
  }

  /** Pick the closest usable item within reach (favouring what Mitra is facing). */
  update(pos: Vector3, heading: number): void {
    if (!this.enabled) {
      this.current = null
      return
    }
    let best: Interactable | null = null
    let bestScore = Infinity
    const fx = Math.sin(heading)
    const fz = Math.cos(heading)
    for (const item of this.items) {
      if (!this.inReach(item, pos) || item.label() === null) continue
      const dx = item.position.x - pos.x
      const dz = item.position.z - pos.z
      const d = Math.hypot(dx, dz)
      const facing = d > 0.01 ? (dx * fx + dz * fz) / d : 1
      const score = d - facing * 0.6 - (item.priority ?? 0) * 2
      if (score < bestScore) {
        bestScore = score
        best = item
      }
    }
    this.current = best
  }

  /** Returns the interactable under the pointer, if any. */
  pick(x: number, y: number, camera: Camera): Interactable | null {
    const ndc = new Vector2((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1)
    this.raycaster.setFromCamera(ndc, camera)
    let best: { item: Interactable; dist: number } | null = null
    for (const item of this.items) {
      if (!item.hit || item.label() === null) continue
      // Raycasts also find invisible meshes (a plot's hidden plant or cover), so skip those.
      const hit = this.raycaster.intersectObjects(item.hit, true).find((h) => h.object.visible)
      if (hit && (!best || hit.distance < best.dist)) best = { item, dist: hit.distance }
    }
    return best?.item ?? null
  }
}
