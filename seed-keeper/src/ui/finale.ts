import type { Ending, Mode } from '../game/GameState'
import { VERSE } from '../dialogue/lines'
import { ENDINGS } from '../game/config'

/** Warm, soft-edged filter used for the Level 2 flashback, plus a caption line. */
export class Flashback {
  private readonly filter: HTMLElement
  private readonly caption: HTMLElement

  constructor(ui: HTMLElement) {
    this.filter = document.createElement('div')
    this.filter.className = 'flashback-filter hidden'
    this.caption = document.createElement('div')
    this.caption.className = 'flashback-caption hidden'
    ui.append(this.filter, this.caption)
  }

  set(on: boolean): void {
    this.filter.classList.toggle('hidden', !on)
    this.caption.classList.toggle('hidden', !on)
  }

  say(text: string): void {
    this.caption.textContent = text
    this.caption.classList.remove('show')
    void this.caption.offsetWidth
    this.caption.classList.add('show')
  }
}

/** The Fruit Counter breaks into glowing motes that drift away. */
export function dissolveIntoParticles(ui: HTMLElement, from: Element | null): void {
  const r = from?.getBoundingClientRect() ?? { left: 20, top: 20, width: 160, height: 60 }
  for (let i = 0; i < 28; i++) {
    const p = document.createElement('div')
    p.className = 'mote'
    p.style.left = `${r.left + Math.random() * r.width}px`
    p.style.top = `${r.top + Math.random() * r.height}px`
    p.style.setProperty('--dx', `${(Math.random() - 0.3) * 260}px`)
    p.style.setProperty('--dy', `${-60 - Math.random() * 200}px`)
    p.style.animationDelay = `${Math.random() * 0.6}s`
    ui.appendChild(p)
    setTimeout(() => p.remove(), 3200)
  }
}

export const ENDING_NAMES: Record<Ending, string> = {
  livingGarden: 'The Living Garden',
  newShoots: 'New Shoots',
  firstSeed: 'The First Seed',
}

/** The hidden Steady Heart meter appears for the first time and fills with a warm glow. */
export function showSteadyHeart(ui: HTMLElement, score: number, ending: Ending, mode: Mode): Promise<void> {
  const el = document.createElement('div')
  el.className = 'heart-meter'
  const full = ENDINGS.livingGarden + 6
  el.innerHTML = `
    <div class="heart-icon">💛</div>
    <div class="heart-title">Steady Heart</div>
    <div class="heart-track"><div class="heart-fill"></div></div>
    <div class="heart-value">${mode === 'sprouts' ? '' : '0'}</div>
    <div class="heart-ending">${ENDING_NAMES[ending]}</div>`
  ui.appendChild(el)
  const fill = el.querySelector('.heart-fill') as HTMLElement
  const value = el.querySelector('.heart-value') as HTMLElement
  const target = Math.min(1, Math.max(0.08, score / full))
  return new Promise((resolve) => {
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 2600)
      const k = 1 - Math.pow(1 - t, 3)
      fill.style.width = `${target * 100 * k}%`
      if (mode !== 'sprouts') value.textContent = String(Math.round(score * k))
      if (t < 1) requestAnimationFrame(step)
      else {
        el.classList.add('done')
        setTimeout(resolve, 1600)
      }
    }
    requestAnimationFrame(step)
  }).then(() => {
    el.classList.add('out')
    setTimeout(() => el.remove(), 800)
  })
}

/** The verse over the sunset, formatted for the age mode. Resolves when the player continues. */
export function showVerse(ui: HTMLElement, mode: Mode): Promise<void> {
  const el = document.createElement('div')
  el.className = 'verse'
  const parts: string[] = []
  if (mode === 'sprouts') {
    parts.push(`<div class="verse-main verse-kids">${VERSE.sprouts}</div>`, '<div class="star-badge" aria-label="Star badge">⭐<span>Seed Keeper</span></div>')
  } else {
    if (mode === 'seeker') parts.push(`<div class="verse-sanskrit" lang="sa-Latn">${VERSE.transliteration.replace('\n', '<br>')}</div>`)
    parts.push(`<div class="verse-main">“${VERSE.english}”</div>`, `<div class="verse-ref">— ${VERSE.reference}</div>`)
    if (mode === 'seeker') parts.push(`<div class="verse-context">${VERSE.context}</div>`)
  }
  el.innerHTML = `<div class="verse-inner">${parts.join('')}<button class="verse-continue" type="button">Continue</button></div>`
  ui.appendChild(el)
  return new Promise((resolve) => {
    el.querySelector('.verse-continue')!.addEventListener('click', () => {
      el.classList.add('out')
      setTimeout(() => {
        el.remove()
        resolve()
      }, 700)
    })
  })
}

/** After any ending: replay Level 2 or 3 to try other choices, or start again. */
export function showEndScreen(ui: HTMLElement, ending: Ending, onReplay: (level: number) => void, onRestart: () => void): void {
  const el = document.createElement('div')
  el.className = 'end-screen'
  el.innerHTML = `
    <div class="end-inner">
      <div class="title-kicker">The End</div>
      <div class="end-title">${ENDING_NAMES[ending]}</div>
      <p class="end-note">No ending is a failure. Want to see what other choices would grow?</p>
      <div class="end-buttons">
        <button type="button" data-level="2">Replay Level 2: The Storm</button>
        <button type="button" data-level="3">Replay Level 3: The Golden Merchant</button>
        <button type="button" class="secondary" data-restart>Play again from the start</button>
      </div>
      <p class="end-credit">Inspired by the Bhagavad Gita, chapter 2, verse 47.</p>
    </div>`
  ui.appendChild(el)
  el.querySelectorAll<HTMLButtonElement>('button[data-level]').forEach((b) => b.addEventListener('click', () => onReplay(Number(b.dataset.level))))
  el.querySelector('[data-restart]')!.addEventListener('click', onRestart)
}
