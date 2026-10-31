import type { Game } from '../game/Game'
import { saveGame } from '../save'
import { showTitleCard } from '../ui/titleCard'
import { level0 } from './level0'
import { level1 } from './level1'
import type { Level } from './types'

/** The levels built so far, in order. Levels 2–4 arrive in later milestones. */
export const LEVELS: Level[] = [level0, level1]

/** Plays levels in order from `start`, saving progress after each one. */
export async function playFrom(game: Game, start: number): Promise<void> {
  for (let i = start; i < LEVELS.length; i++) {
    game.state.level = i
    saveGame(game.state)
    await LEVELS[i].run(game)
    game.state.level = i + 1
    saveGame(game.state)
  }
  await showTitleCard(game.ui, 'To be continued', 'The Storm', 4)
  game.hud.setObjective('Level 2 arrives in the next update. Feel free to keep gardening!')
}
