import type { Mode } from '../game/GameState'
import { verseHtml } from './verseLine'

const MESSAGE: Record<Mode, { title: string; body: string[]; button: string }> = {
  sprouts: {
    title: 'Before you start 🌱',
    body: [
      'You can\'t make a seed grow. Some will pop up and some will keep sleeping, and that\'s okay!',
      'Your job is the planting and the watering.',
      'A big wind will come. Don\'t worry about what happens. Just do your best and plant as many seeds as you can!',
    ],
    button: 'I\'ll do my best! 🌱',
  },
  gardener: {
    title: 'Before you begin',
    body: [
      'In this garden you can\'t control what grows. Some seeds will sprout and some won\'t. A storm will come. None of that is up to you.',
      'What is up to you is your effort.',
      'So don\'t focus on the outcome. Focus on what you put in: no matter what happens, just do your best and plant as many seeds as you can.',
    ],
    button: 'I\'ll do my best',
  },
  seeker: {
    title: 'Before you begin',
    body: [
      'In this garden you can\'t control what grows. Some seeds will sprout and some won\'t. A storm will come. None of that is up to you.',
      'What is up to you is your effort.',
      'So don\'t focus on the outcome. Focus on what you put in: no matter what happens, just do your best and plant as many seeds as you can. And notice where your mind goes when things don\'t go your way.',
    ],
    button: 'I\'ll do my best',
  },
}

/** The opening message for every level: focus on the effort, not the outcome. */
export function showIntro(ui: HTMLElement, mode: Mode): Promise<void> {
  const m = MESSAGE[mode]
  const el = document.createElement('div')
  el.className = 'intro-screen'
  el.innerHTML = `
    <div class="intro-inner">
      <h2>${m.title}</h2>
      ${m.body.map((p, i) => `<p${i === 1 ? ' class="intro-key"' : ''}>${p}</p>`).join('')}
      ${verseHtml()}
      <button type="button">${m.button}</button>
    </div>`
  ui.appendChild(el)
  return new Promise((resolve) => {
    el.querySelector('button')!.addEventListener('click', () => {
      el.classList.add('out')
      setTimeout(() => {
        el.remove()
        resolve()
      }, 600)
    })
  })
}
