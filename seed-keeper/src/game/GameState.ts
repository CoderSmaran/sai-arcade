import { ENDINGS, FRUIT, STEADY_HEART } from './config'

export type Mode = 'sprouts' | 'gardener' | 'seeker'

/** A reason the Steady Heart changed; values come from STEADY_HEART in config.ts. */
export type HeartReason =
  | 'tendBarePlot'
  | 'protectPlant'
  | 'replantAfterStorm'
  | 'walkAwayAfterStorm'

/** Something worth remembering for the Level 2 flashback ("your best moments"). */
export interface Moment {
  kind: 'plant' | 'water' | 'tendBare' | 'weed' | 'kapi' | 'help' | 'sprout'
  x: number
  z: number
  time: number
}

export type Ending = 'livingGarden' | 'newShoots' | 'firstSeed'

type Listener = () => void

/**
 * The single source of truth for a playthrough: scores, resources, story flags and
 * remembered moments. UI subscribes with `onChange`; levels call the methods below.
 */
export class GameState {
  mode: Mode = 'gardener'
  level = 0
  /** Visible, luck-driven score. Never reaches FRUIT.goal by design. */
  fruit = 0
  /** Hidden score of sincere, steady effort. */
  steadyHeart = 0
  seeds = 0
  water = 0
  waterMax = 5
  playTogether = false
  readonly flags = new Set<string>()
  readonly heartLog: { reason: HeartReason; amount: number; at: number }[] = []
  readonly moments: Moment[] = []
  readonly journal: { level: number; prompt: string; text: string }[] = []
  private tendBareCount = new Map<string, number>()
  private tendBareTotal = 0
  private protectCount = 0
  private listeners: Listener[] = []
  private heartListeners: ((amount: number, reason: HeartReason) => void)[] = []
  private clock = 0

  get unlimitedWater(): boolean {
    return this.mode === 'sprouts'
  }

  onChange(fn: Listener): void {
    this.listeners.push(fn)
  }

  onHeart(fn: (amount: number, reason: HeartReason) => void): void {
    this.heartListeners.push(fn)
  }

  changed(): void {
    this.listeners.forEach((fn) => fn())
  }

  tick(dt: number): void {
    this.clock += dt
  }

  // ---- Fruit

  addFruit(n: number): void {
    this.fruit = Math.max(0, Math.min(FRUIT.hardCap, this.fruit + n))
    this.changed()
  }

  setFruit(n: number): void {
    this.fruit = Math.max(0, Math.min(FRUIT.hardCap, Math.round(n)))
    this.changed()
  }

  // ---- Resources

  useSeed(): boolean {
    if (this.seeds <= 0) return false
    this.seeds--
    this.changed()
    return true
  }

  useWater(): boolean {
    if (this.unlimitedWater) return true
    if (this.water <= 0) return false
    this.water--
    this.changed()
    return true
  }

  refill(): void {
    this.water = this.waterMax
    this.changed()
  }

  // ---- Steady Heart

  /**
   * Apply a Steady Heart change by reason. `plotId` is needed for tending bare plots,
   * which count at most 3 times per plot and 10 points in total (see config).
   * Returns the amount actually applied.
   */
  heart(reason: HeartReason, plotId?: string): number {
    let amount: number = STEADY_HEART[reason]
    if (reason === 'protectPlant') {
      if (this.protectCount >= STEADY_HEART.protectPlantCap) return 0
      this.protectCount++
    }
    if (reason === 'tendBarePlot') {
      const id = plotId ?? 'unknown'
      const used = this.tendBareCount.get(id) ?? 0
      if (used >= STEADY_HEART.tendBarePlotMaxPerPlot) return 0
      const room = STEADY_HEART.tendBarePlotTotalCap - this.tendBareTotal
      if (room <= 0) return 0
      amount = Math.min(amount, room)
      this.tendBareCount.set(id, used + 1)
      this.tendBareTotal += amount
    }
    this.steadyHeart += amount
    this.heartLog.push({ reason, amount, at: this.clock })
    this.heartListeners.forEach((fn) => fn(amount, reason))
    this.changed()
    return amount
  }

  /** How many times a plot has been tended while bare (for the stubborn-plot choice). */
  bareWaterings(plotId: string): number {
    return this.tendBareCount.get(plotId) ?? 0
  }

  remember(kind: Moment['kind'], x: number, z: number): void {
    this.moments.push({ kind, x, z, time: this.clock })
  }

  /** 0..1 — how far along the Steady Heart is, for colour recovery and Kapi's mood. */
  get heartProgress(): number {
    return Math.max(0, Math.min(1, this.steadyHeart / (ENDINGS.livingGarden + 6)))
  }

  get ending(): Ending {
    if (this.steadyHeart >= ENDINGS.livingGarden) return 'livingGarden'
    if (this.steadyHeart >= ENDINGS.newShoots) return 'newShoots'
    return 'firstSeed'
  }

  // ---- Save / load (the save module stores this snapshot)

  snapshot() {
    return {
      mode: this.mode,
      level: this.level,
      fruit: this.fruit,
      steadyHeart: this.steadyHeart,
      flags: [...this.flags],
      heartLog: this.heartLog,
      moments: this.moments.slice(-40),
      journal: this.journal,
      tendBare: [...this.tendBareCount],
      tendBareTotal: this.tendBareTotal,
      playTogether: this.playTogether,
    }
  }

  restore(s: ReturnType<GameState['snapshot']>): void {
    this.mode = s.mode
    this.level = s.level
    this.fruit = s.fruit
    this.steadyHeart = s.steadyHeart
    this.flags.clear()
    s.flags.forEach((f) => this.flags.add(f))
    this.heartLog.splice(0, this.heartLog.length, ...s.heartLog)
    this.moments.splice(0, this.moments.length, ...s.moments)
    this.journal.splice(0, this.journal.length, ...s.journal)
    this.tendBareCount = new Map(s.tendBare)
    this.tendBareTotal = s.tendBareTotal
    this.playTogether = s.playTogether
    this.changed()
  }
}
