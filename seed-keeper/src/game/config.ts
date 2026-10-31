/**
 * Every tunable number in the game lives here, so balancing never means hunting through code.
 * The whole game is one ~3-minute day in the garden, played at one of three levels (age modes).
 */

/** Steady Heart changes for each sincere (or not) action. */
export const STEADY_HEART = {
  /** Watering a plot that hasn't sprouted (counted at most twice per plot). */
  tendBarePlot: 2,
  tendBarePlotMaxPerPlot: 2,
  /** Cap on the total from tending bare plots, so watering alone can't decide the ending. */
  tendBarePlotTotalCap: 6,
  /** Covering or tying a plant during the storm (counted up to 3 times). */
  protectPlant: 1,
  protectPlantCap: 3,
  replantAfterStorm: 5,
  walkAwayAfterStorm: -3,
} as const

/** Pacing of the one-day story (seconds). Total play time is about three minutes. */
export const DAY = {
  /** Planting and watering ends once this much fruit has grown, or after `growMaxSeconds`. */
  growTarget: 12,
  growMaxSeconds: 80,
  /** The storm: seconds to cover and tie plants (Little Sprouts get a short windy spell). */
  stormSeconds: 15,
  stormSecondsKids: 8,
  /** Replanting ends when everything is fixed, or after this long (the children finish the rest). */
  replantMaxSeconds: 30,
} as const

/** Ending thresholds on the Steady Heart (inclusive lower bounds). */
export const ENDINGS = {
  livingGarden: 10,
  newShoots: 5,
} as const

export const FRUIT = {
  /** The goal shown on the Fruit Counter. */
  goal: 20,
  /** The counter never reaches the goal: the twist at the end is that fruit was never the real score. */
  hardCap: 18,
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
