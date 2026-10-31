import './style.css'
import { Game } from './game/Game'
import type { Mode } from './game/GameState'
import { playFrom } from './levels/LevelManager'
import { loadLevelStart } from './save'

/**
 * The Seed Keeper — entry point.
 * All five levels are playable. Until the title and mode-select screens arrive (milestone 9),
 * the age mode comes from the address: ?mode=sprouts | gardener | seeker.
 * ?level=N starts at a level (restoring the score you had when you first reached it, if any);
 * ?debug shows the hidden Steady Heart.
 */
const game = new Game()
const params = new URLSearchParams(location.search)
const level = Math.max(0, Math.min(4, Number(params.get('level') ?? 0)))

// Rewind to the saved state at the start of that level ("Replay a level").
const snapshot = level > 0 ? loadLevelStart(level) : null
if (snapshot) game.state.restore(snapshot)

const mode = params.get('mode')
if (mode === 'sprouts' || mode === 'gardener' || mode === 'seeker') game.state.mode = mode as Mode

if (params.has('debug')) (window as unknown as { game: Game }).game = game

game.start()
void playFrom(game, level)
