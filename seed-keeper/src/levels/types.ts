import type { Game } from '../game/Game'

/** One chapter of the story. `run` sets the scene, plays it out, and resolves when the level is complete. */
export interface Level {
  id: number
  kicker: string
  title: string
  run(game: Game): Promise<void>
}
