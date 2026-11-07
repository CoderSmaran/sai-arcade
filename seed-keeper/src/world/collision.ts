import { WORLD } from '../game/config'
import { inRiver, onBridge } from './terrain'

/** Round obstacles (huts, the well, tree trunks) that characters walk around. */
export interface Circle {
  x: number
  z: number
  r: number
}

export const obstacles: Circle[] = []

export function addObstacle(x: number, z: number, r: number): void {
  obstacles.push({ x, z, r })
}

/** Thin straight obstacles such as fences. */
interface Segment {
  x1: number
  z1: number
  x2: number
  z2: number
}

export const segments: Segment[] = []

export function addSegment(x1: number, z1: number, x2: number, z2: number): void {
  segments.push({ x1, z1, x2, z2 })
}

/** Closest point on a segment to (x, z). */
function closestOnSegment(s: Segment, x: number, z: number): { x: number; z: number } {
  const dx = s.x2 - s.x1
  const dz = s.z2 - s.z1
  const t = Math.max(0, Math.min(1, ((x - s.x1) * dx + (z - s.z1) * dz) / (dx * dx + dz * dz)))
  return { x: s.x1 + dx * t, z: s.z1 + dz * t }
}

/** Can a character of the given radius stand here? */
export function walkable(x: number, z: number, radius: number): boolean {
  const lim = WORLD.walkHalf - radius
  if (Math.abs(x) > lim || Math.abs(z) > lim) return false
  if (inRiver(x, z) && !onBridge(x, z)) return false
  return true
}

/**
 * Moves from (x, z) by (dx, dz), sliding along edges instead of stopping dead,
 * and pushes out of round obstacles. Returns the resolved position.
 */
export function moveWithCollision(x: number, z: number, dx: number, dz: number, radius: number, climbsFences = false): { x: number; z: number } {
  let nx = x + dx
  let nz = z + dz
  if (!walkable(nx, nz, radius)) {
    // Try each axis on its own so the character slides along fences, banks and boundaries.
    if (walkable(x + dx, z, radius)) nz = z
    else if (walkable(x, z + dz, radius)) nx = x
    else return { x, z }
  }
  for (const o of obstacles) {
    const ox = nx - o.x
    const oz = nz - o.z
    const d = Math.hypot(ox, oz)
    const min = o.r + radius
    if (d < min && d > 1e-4) {
      nx = o.x + (ox / d) * min
      nz = o.z + (oz / d) * min
    }
  }
  for (const sgm of climbsFences ? [] : segments) {
    const c = closestOnSegment(sgm, nx, nz)
    const ox = nx - c.x
    const oz = nz - c.z
    const d = Math.hypot(ox, oz)
    const min = radius + 0.1
    if (d < min) {
      // Push back to the side the character came from.
      const from = closestOnSegment(sgm, x, z)
      const fx = x - from.x
      const fz = z - from.z
      const fd = Math.hypot(fx, fz) || 1
      nx = c.x + (fx / fd) * min
      nz = c.z + (fz / fd) * min
    }
  }
  if (!walkable(nx, nz, radius)) return { x, z }
  return { x: nx, z: nz }
}
