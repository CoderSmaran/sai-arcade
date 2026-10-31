import type { Game } from '../game/Game'
import { audio } from '../engine/audio'
import { wind } from '../world/grass'

/**
 * Levels can be started directly (Replay a level, or ?level=N). When the garden is still
 * untouched, give it a believable state for that point in the story.
 */
export function prepareGardenFor(g: Game, level: number): void {
  const { garden, state } = g
  const fresh = garden.plots.every((p) => p.state === 'empty')
  if (!g.player.can.visible) g.giveTools(state.seeds)
  g.enableGardening()
  g.hintRetired = true
  if (!fresh) return

  if (level === 2) {
    garden.plots.forEach((p, i) => {
      p.plantSeed()
      if (i % 3 === 2) {
        p.bare = true
      } else p.setState(i % 2 ? 'fruiting' : 'growing')
    })
    if (state.fruit < 30) state.setFruit(30)
  } else if (level === 3) {
    garden.plots.forEach((p, i) => {
      p.plantSeed()
      p.fate = 'bloom'
      p.setState(i % 2 ? 'fruiting' : 'growing')
    })
    if (state.fruit < 12) state.setFruit(14)
  } else if (level === 4) {
    garden.resize(5)
    g.refreshPlotInteractions()
    garden.plots.forEach((p, i) => {
      if (i % 6 === 5) return
      p.plantSeed()
      p.setState('growing')
    })
    if (state.fruit < 12) state.setFruit(16)
  }
}

/** Reset storm leftovers when a calm level begins. */
export function calmWeather(g: Game): void {
  g.weather.rainAmount = 0
  g.weather.lightning = false
  g.weather.showRainbow(false)
  g.weather.standPots()
  g.garden.storm = false
  wind.value = 0.15
  audio.stopLoop('rain')
  audio.stopLoop('wind')
}
