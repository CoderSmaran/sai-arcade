/**
 * Every tunable number in the game lives here, so balancing never means hunting through code.
 * The whole game is one ~3-minute day in the garden, played at one of three levels (age modes).
 */

/**
 * Steady Heart: the hidden score of effort. It counts what you put in, never what grows.
 */
export const STEADY_HEART = {
  /** Planting a seed. */
  plant: 1,
  /** Watering a seedling that hasn't come up (counted at most twice per plot, 10 in total). */
  tendBarePlot: 1,
  tendBarePlotMaxPerPlot: 2,
  tendBarePlotTotalCap: 10,
  /** Extra point for every action done while the storm is raging. */
  stormWork: 1,
  /** Replanting a plant the storm destroyed. */
  replantAfterStorm: 2,
} as const

/** Pacing of the one-day story (seconds). Total play time is about three minutes. */
export const DAY = {
  /** Calm planting before the storm. */
  calmSeconds: 60,
  /** The storm: keep working while gusts knock plants down. */
  stormSeconds: 45,
  /** A gust flattens one growing plant this often during the storm. */
  gustEvery: 7,
  /** After the storm, time to replant before the reveal. */
  replantSeconds: 30,
  /** Field size (5 × 5), so there's always somewhere to plant. */
  fieldSize: 5,
} as const

/** Ending thresholds on the Steady Heart (inclusive lower bounds). */
export const ENDINGS = {
  livingGarden: 40,
  newShoots: 20,
} as const

export const FRUIT = {
  sproutChance: 0.6,
} as const

/** Garden timings (seconds) and yields, tuned for a short game. */
export const GARDEN = {
  /** Time after watering before the sprout roll happens. */
  sproutDelay: 2.5,
  /** Chance a bare (already-failed) plot sprouts on a later watering. */
  lateBloomChance: 0.5,
  sproutAnimation: 1.5,
  growTime: 7,
  /** Moisture lost per second (1 = freshly watered). */
  dryRate: 1 / 60,
  /** Seconds a growing plant can stay completely dry before it wilts. */
  wiltAfterDry: 40,
  fruitInterval: 2.5,
  fruitPerPlot: 3,
  weedInterval: 9999,
  /** Splashes per can in Gardener and Seeker (Little Sprouts have unlimited water). */
  waterCanSize: 6,
  /** How close you must be to use something (plus the object's own radius). */
  reach: 1.6,
} as const

/** World layout, in world units (1 unit ≈ 1 metre). The map is about 60 × 60. */
export const WORLD = {
  half: 30,
  /** Players can walk anywhere inside ±walkHalf on both axes (hills, fences and the river do the rest). */
  walkHalf: 25,
  river: { baseX: 15, amplitude: 2.2, frequency: 0.12, halfWidth: 2 },
  garden: { x: 0, z: 7, plotSize: 1.8, spacing: 2.6 },
  well: { x: 8, z: 1 },
  hut: { x: -9, z: -9 },
  banyan: { x: -14, z: 13 },
} as const

export const PLAYER = {
  walkSpeed: 4,
  runSpeed: 7,
  radius: 0.4,
  turnSpeed: 10,
} as const

export const CAMERA = {
  distance: 10,
  minDistance: 6,
  maxDistance: 15,
  pitch: 0.55,
  minPitch: 0.25,
  maxPitch: 1.0,
  /** Higher = snappier follow. */
  damping: 6,
  fov: 50,
} as const

export const RENDER = {
  maxPixelRatio: 2,
  shadowMapSize: 2048,
  grassCount: 3500,
} as const
