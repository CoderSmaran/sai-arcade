import type { Mode } from '../game/GameState'
import { verseHtml } from './verseLine'

const LEVELS: { mode: Mode; emoji: string; name: string; who: string; text: string }[] = [
  {
    mode: 'sprouts',
    emoji: '🌱',
    name: 'Little Sprouts',
    who: 'For little kids (5–9)',
    text: 'Bright and gentle, with simple taps. The guide speaks in short sentences. There\'s no way to fail, and the storm is just a little wind.',
  },
  {
    mode: 'gardener',
    emoji: '🧑‍🌾',
    name: 'Gardener',
    who: 'For older kids and teens',
    text: 'Real choices with tradeoffs: a limited watering can, a real storm, and a short reflection question at the end.',
  },
  {
    mode: 'seeker',
    emoji: '🕉️',
    name: 'Seeker',
    who: 'For adults and deeper players',
    text: 'Everything in Gardener, plus inner thoughts, the verse in Sanskrit, a note on Arjuna\'s dilemma, and a closing question to think about.',
  },
]

/** The first screen: pick one of the three levels. Resolves with the chosen level (age mode). */
export function chooseLevel(ui: HTMLElement): Promise<Mode> {
  const el = document.createElement('div')
  el.className = 'level-select'
  el.innerHTML = `
    <div class="level-inner">
      ${verseHtml('verse-line level-verse')}
      <div class="title-kicker">A three-minute garden story</div>
      <h1 class="level-title">🌱 The Seed Keeper</h1>
      <p class="level-sub">Plant, water, weather a storm, and discover what really counts.</p>
      <div class="level-cards">
        ${LEVELS.map((l) => `
          <button type="button" class="level-card" data-mode="${l.mode}">
            <span class="level-emoji">${l.emoji}</span>
            <span class="level-name">${l.name}</span>
            <span class="level-who">${l.who}</span>
            <span class="level-text">${l.text}</span>
          </button>`).join('')}
      </div>
    </div>`
  ui.appendChild(el)
  return new Promise((resolve) => {
    el.querySelectorAll<HTMLButtonElement>('.level-card').forEach((b) =>
      b.addEventListener('click', () => {
        el.classList.add('out')
        setTimeout(() => el.remove(), 600)
        resolve(b.dataset.mode as Mode)
      }),
    )
  })
}
