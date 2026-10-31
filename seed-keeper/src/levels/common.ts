import type { Actor } from '../characters/actor'
import type { Game } from '../game/Game'
import { audio } from '../engine/audio'
import { until } from './helpers'

/** Resolve when the player chooses to talk to someone (E, the prompt button, or tapping them). */
export function talkTo(game: Game, id: string, actor: Actor, label: string): Promise<void> {
  return new Promise((resolve) => {
    game.interaction.add({
      id: `talk:${id}`,
      position: actor.position,
      radius: 0.7,
      priority: 2,
      hit: [actor.model.root],
      label: () => label,
      act: () => {
        game.interaction.remove(`talk:${id}`)
        audio.click()
        resolve()
      },
    })
  })
}

/** Sarathi plays a soft flute phrase now and then while Mitra is nearby. */
export function fluteWhileNear(game: Game, range = 18): () => void {
  let next = 1
  return game.onFrame((dt) => {
    next -= dt
    if (next > 0) return
    const s = game.people.sarathi.position
    const p = game.player.position
    const near = Math.hypot(s.x - p.x, s.z - p.z) < range
    const playing = game.people.figure(game.people.sarathi).pose === 'flute'
    next = near && playing && !game.dialogue.active ? audio.flutePhrase() + 2.5 + Math.random() * 3 : 1
  })
}

/** Wait until a condition holds and no conversation is on screen. */
export function untilCalm(game: Game, condition: () => boolean): Promise<void> {
  return until(game, () => condition() && !game.dialogue.active && !game.player.busy)
}
