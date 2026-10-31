import './style.css'
import { Game } from './game/Game'
import type { Mode } from './game/GameState'
import { playFrom } from './levels/LevelManager'

/**
 * The Seed Keeper — entry point.
 * Milestone 5: the Prologue and Level 1 are playable. Until the title and mode-select screens
 * arrive (milestone 9), the age mode comes from the address: ?mode=sprouts | gardener | seeker.
 * Debug helpers: ?debug shows the hidden Steady Heart; ?level=1 starts at Level 1.
 */
const game = new Game()
const params = new URLSearchParams(location.search)
const mode = params.get('mode')
if (mode === 'sprouts' || mode === 'gardener' || mode === 'seeker') game.state.mode = mode as Mode

if (params.has('debug')) (window as unknown as { game: Game }).game = game

game.start()
void playFrom(game, Math.max(0, Number(params.get('level') ?? 0)))
