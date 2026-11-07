import './style.css'
import { Game } from './game/Game'
import type { Mode } from './game/GameState'
import { playDay } from './levels/day'
import { chooseLevel } from './ui/levelSelect'
import { showEndScreen } from './ui/finale'
import { audio } from './engine/audio'

/**
 * The Seed Keeper — entry point.
 * Pick one of three levels (Little Sprouts, Gardener, Seeker), then play a three-minute day in
 * the garden that ends with Bhagavad Gita 2.47. ?mode=sprouts|gardener|seeker skips the menu;
 * ?debug shows the hidden Steady Heart.
 */
const game = new Game()
const params = new URLSearchParams(location.search)
if (params.has('debug')) (window as unknown as { game: Game }).game = game
game.start()
// Browsers only allow sound after a user gesture; the level menu is usually the first click.
window.addEventListener('pointerdown', () => audio.unlock(), { once: true })

async function run(): Promise<void> {
  const fromUrl = params.get('mode')
  const mode: Mode = fromUrl === 'sprouts' || fromUrl === 'gardener' || fromUrl === 'seeker' ? fromUrl : await chooseLevel(game.ui)
  game.state.mode = mode
  game.state.changed()
  await playDay(game)
  showEndScreen(
    game.ui,
    game.state.ending,
    mode,
    () => {
      location.assign(`${location.pathname}?mode=${mode}`)
    },
    () => {
      location.assign(location.pathname)
    },
  )
}

void run()
