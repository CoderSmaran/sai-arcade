/**
 * Every tunable number in the game lives here, so balancing never means hunting through code.
 */

/** Steady Heart changes for each sincere (or not) action. See the build prompt, section 6.2. */
export const STEADY_HEART = {
  /** Extra watering of a plot that hasn't sprouted (counted at most 3 times per plot). */
  tendBarePlot: 2,
  tendBarePlotMaxPerPlot: 3,
  /** Cap on the total from tending bare plots, so watering alone can't decide the ending. */
  tendBarePlotTotalCap: 10,
  /** Choosing to keep watering the stubborn plot in Level 1. */
  keepTending: 2,
  callKapiBack: 1,
  helpVillager: 2,
  replantAfterStorm: 5,
  declineMerchant: 5,
  inviteMerchant: 8,
  ripOutPlot: -2,
  walkAwayAfterStorm: -3,
  takeMerchantDeal: -5,
  /** Inviting the merchant to plant is only offered at or above this score. */
  inviteMerchantMinScore: 20,
} as const

/** Level pacing. */
export const LEVEL1 = {
  /** Fruit needed to finish Level 1. */
  exitFruit: 30,
  /** Ravi and Meena join once the Steady Heart reaches this. */
  kidsJoinAt: 6,
  /** Seconds after the first watering before Kapi digs up a bare seed. */
  kapiDigAfter: 25,
  /** Seconds to call Kapi back before the seed is damaged. */
  kapiCallWindow: 7,
  /** After this many seconds, bare plots bloom more readily so no one gets stuck. */
  helpAfter: 240,
} as const

/** Ending thresholds (inclusive lower bounds). */
export const ENDINGS = {
  livingGarden: 30,
  newShoots: 15,
} as const

export const FRUIT = {
  goal: 100,
  /** The counter is clamped below this in normal play: the goal is never reachable, by design. */
  hardCap: 92,
  sproutChance: 0.6,
} as const

/** Garden timings (seconds) and yields. */
export const GARDEN = {
  /** Time after watering before the sprout roll happens. */
  sproutDelay: 4,
  /** Chance a bare (already-failed) plot sprouts on a later watering. Stubborn plots never do. */
  lateBloomChance: 0.35,
  sproutAnimation: 2.5,
  growTime: 14,
  /** Moisture lost per second (1 = freshly watered). */
  dryRate: 1 / 32,
  /** Seconds a growing plant can stay completely dry before it wilts. */
  wiltAfterDry: 18,
  fruitInterval: 5,
  fruitPerPlot: 8,
  weedInterval: 13,
  waterCanSize: 5,
  /** How close Mitra must be to use something (plus the object's own radius). */
  reach: 1.3,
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
