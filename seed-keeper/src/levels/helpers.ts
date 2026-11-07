import { Vector3 } from 'three'
import type { Game } from '../game/Game'

/** Resolve once `condition` is true (checked every frame). */
export function until(game: Game, condition: () => boolean): Promise<void> {
  return new Promise((resolve) => {
    if (condition()) return resolve()
    const off = game.onFrame(() => {
      if (condition()) {
        off()
        resolve()
      }
    })
  })
}

/** Wait for game time to pass (pauses with the game). */
export function wait(game: Game, seconds: number): Promise<void> {
  let t = 0
  return until(game, () => (t += game.lastDt) >= seconds)
}

export interface Shot {
  position: [number, number, number]
  lookAt: [number, number, number]
  /** Seconds spent travelling to this shot. */
  seconds: number
}

/** A simple cinematic camera move through a list of shots, then control returns to the player. */
export async function cameraPath(game: Game, shots: Shot[]): Promise<void> {
  const wasFrozen = game.player.frozen
  game.player.frozen = true
  for (const shot of shots) {
    game.follow.override = { position: new Vector3(...shot.position), lookAt: new Vector3(...shot.lookAt) }
    await wait(game, shot.seconds)
  }
  game.follow.override = null
  game.player.frozen = wasFrozen
}
