import type { Game } from '../game/Game'
import { clearSave, saveGame, saveLevelStart } from '../save'
import { showEndScreen } from '../ui/finale'
import { level0 } from './level0'
import { level1 } from './level1'
import { level2 } from './level2'
import { level3 } from './level3'
import { level4 } from './level4'
import type { Level } from './types'
import { until } from './helpers'

/** The five levels, in order. */
export const LEVELS: Level[] = [level0, level1, level2, level3, level4]

/** Plays levels in order from `start`, saving progress after each one, then shows the end screen. */
export async function playFrom(game: Game, start: number): Promise<void> {
  for (let i = start; i < LEVELS.length; i++) {
    game.state.level = i
    saveLevelStart(i, game.state)
    saveGame(game.state)
    await until(game, () => !game.panelOpen) // never start a level under the help panel or map
    await LEVELS[i].run(game)
    game.state.level = i + 1
    saveGame(game.state)
  }
  game.state.flags.add('finished')
  saveGame(game.state)
  const mode = game.state.mode
  showEndScreen(
    game.ui,
    game.state.ending,
    (level) => {
      location.search = `?mode=${mode}&level=${level}&replay`
    },
    () => {
      clearSave()
      location.search = `?mode=${mode}`
    },
  )
}
