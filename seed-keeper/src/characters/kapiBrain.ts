import type { Game } from '../game/Game'
import type { Plot } from '../world/plots'
import { WORLD } from '../game/config'
import { groundHeight } from '../world/terrain'
import { audio } from '../engine/audio'

type KapiState = 'follow' | 'mischief' | 'help' | 'scripted'

/**
 * Kapi's behaviour: follow Mitra, and every so often either get up to mischief or help.
 * Mischief gets rarer and helping more likely as the Steady Heart grows, so kids can
 * read their progress from Kapi alone.
 */
export class KapiBrain {
  state: KapiState = 'follow'
  enabled = false
  private decideIn = 8
  private busyFor = 0
  private helpPlot: Plot | null = null

  constructor(private readonly game: Game) {}

  /** Levels take control for scripted moments (digging up a seed, curling up in the storm). */
  script(): void {
    this.state = 'scripted'
    this.helpPlot = null
  }

  release(): void {
    this.state = 'follow'
    this.game.people.kapiModel.action = 'idle'
    this.game.people.kapi.follow(this.game.player, 1.3, 0.9)
    this.decideIn = 6
  }

  update(dt: number): void {
    const g = this.game
    const kapi = g.people.kapi
    const model = g.people.kapiModel
    const mood = 0.12 + 0.88 * g.state.heartProgress
    model.mood += (mood - model.mood) * Math.min(1, dt * 0.5)
    if (!this.enabled || this.state === 'scripted') return

    if (this.busyFor > 0) {
      this.busyFor -= dt
      if (this.busyFor <= 0) this.release()
      return
    }

    if (this.state === 'help' && this.helpPlot && !kapi.busy) {
      // Arrived: splash water on the plant
      const p = this.helpPlot
      model.action = 'splash'
      p.moisture = 1
      p.refresh()
      g.particles.splash(p.x, groundHeight(p.x, p.z), p.z)
      audio.splash()
      g.state.remember('kapi', p.x, p.z)
      this.helpPlot = null
      this.busyFor = 1.4
      return
    }

    if (this.state !== 'follow') return
    this.decideIn -= dt
    if (this.decideIn > 0) return
    this.decideIn = 9 + Math.random() * 6

    const roll = Math.random()
    if (roll < 0.4 * (1 - mood)) {
      // Mischief: dash off to grab something shiny (the well bucket, a pot), chattering.
      this.state = 'mischief'
      const spots = [[WORLD.well.x + 1.2, WORLD.well.z], [WORLD.hut.x + 2, WORLD.hut.z + 4.5], [WORLD.garden.x + 6, WORLD.garden.z - 7]]
      const [x, z] = spots[Math.floor(Math.random() * spots.length)]
      audio.monkey()
      kapi.walkTo(x, z, () => {
        model.action = 'grab'
        this.busyFor = 2.5
      }, true)
    } else if (g.gardeningEnabled && roll < 0.4 * (1 - mood) + 0.55 * mood) {
      // Help: water a thirsty plant.
      const thirsty = g.garden.plots.filter((p) => p.growing && p.moisture < 0.6 && !p.claimed)
      if (!thirsty.length) return
      this.helpPlot = thirsty[Math.floor(Math.random() * thirsty.length)]
      this.state = 'help'
      kapi.walkTo(this.helpPlot.x + 0.7, this.helpPlot.z)
    }
  }
}
