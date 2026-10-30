import { WORLD } from '../game/config'

/**
 * Pure functions describing the shape of Vrindagram. Everything that needs to know
 * "where is the river / road / ground height" asks here, so the map stays consistent.
 */

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Centre line of the river (it runs north–south on the east side of the village). */
export function riverX(z: number): number {
  const r = WORLD.river
  return r.baseX + Math.sin(z * r.frequency) * r.amplitude
}

export function riverDistance(x: number, z: number): number {
  return Math.abs(x - riverX(z))
}

/** Centre line of the dirt road (runs east–west, crossing the river at the bridge). */
export function roadZ(x: number): number {
  return -3 + Math.sin(x * 0.08) * 1.2
}

export function roadDistance(x: number, z: number): number {
  return Math.abs(z - roadZ(x))
}

/** Where the road crosses the river. */
export const BRIDGE = (() => {
  // Solve roadZ(x) / riverX(z) together with a few fixed-point steps.
  let z = roadZ(WORLD.river.baseX)
  for (let i = 0; i < 6; i++) z = roadZ(riverX(z))
  return { x: riverX(z), z, halfLength: 3.4, halfWidth: 1.3, deck: 0.45 }
})()

export function onBridge(x: number, z: number): boolean {
  return Math.abs(x - BRIDGE.x) <= BRIDGE.halfLength && Math.abs(z - BRIDGE.z) <= BRIDGE.halfWidth
}

export function inRiver(x: number, z: number): boolean {
  return riverDistance(x, z) < WORLD.river.halfWidth + 0.4
}

/** Rectangle covering the 5 × 5 garden (the field is tilled to this size from the start). */
export function gardenDistance(x: number, z: number): number {
  const g = WORLD.garden
  const half = g.spacing * 2.5
  const dx = Math.max(0, Math.abs(x - g.x) - half)
  const dz = Math.max(0, Math.abs(z - g.z) - half)
  return Math.hypot(dx, dz)
}

/** Ground height. Flat village floor, hills rising at the edges, river carved through. */
export function terrainHeight(x: number, z: number): number {
  let h = Math.sin(x * 0.31) * Math.cos(z * 0.27) * 0.18 + Math.sin(x * 0.11 + z * 0.17) * 0.12

  // Ring of hills beyond the walkable area
  const edge = Math.max(Math.abs(x), Math.abs(z))
  const hills = smoothstep(WORLD.walkHalf - 2, WORLD.half + 2, edge)
  h += hills * (4.2 + 2.4 * Math.sin(x * 0.33 + z * 0.21) * Math.cos(z * 0.29 - x * 0.07))

  // The road cuts a gentle pass through the western hills
  const road = roadDistance(x, z)
  if (x < 0) h -= hills * 3.2 * (1 - smoothstep(2, 6, road))

  // Keep the garden field level
  h *= smoothstep(0, 3, gardenDistance(x, z)) * 0.85 + 0.15

  // River bed
  const river = riverDistance(x, z)
  h = h * smoothstep(WORLD.river.halfWidth - 0.3, WORLD.river.halfWidth + 1.6, river) + -0.9 * (1 - smoothstep(WORLD.river.halfWidth - 0.6, WORLD.river.halfWidth + 0.4, river))
  return h
}

/** Height a character stands at (the bridge deck counts as ground). */
export function groundHeight(x: number, z: number): number {
  if (onBridge(x, z)) return BRIDGE.deck
  return terrainHeight(x, z)
}

export type Surface = 'grass' | 'road' | 'field' | 'riverbed' | 'hill'

export function surfaceAt(x: number, z: number): Surface {
  if (riverDistance(x, z) < WORLD.river.halfWidth + 0.5) return 'riverbed'
  if (gardenDistance(x, z) < 0.6) return 'field'
  if (roadDistance(x, z) < 1.4 && x < BRIDGE.x + 12) return 'road'
  if (Math.max(Math.abs(x), Math.abs(z)) > WORLD.walkHalf + 1) return 'hill'
  return 'grass'
}
