import type { GameState } from '../game/GameState'
import { VERSE } from '../dialogue/lines'

/**
 * Minimal, large HUD: Fruit Counter, water in the can, seeds, the current objective,
 * the "what can I do here" prompt (also a tap target), and short toasts.
 */
export class Hud {
  private readonly root: HTMLElement
  private readonly fruitCard: HTMLElement
  private readonly fruitValue: HTMLElement
  private readonly bannerEl: HTMLElement
  private bannerTimer = 0
  private promptHtml = ''
  private readonly verseCaption: HTMLElement
  private readonly verseTop: HTMLElement
  private readonly tools: HTMLElement
  private readonly water: HTMLElement
  private readonly seeds: HTMLElement
  private readonly objective: HTMLElement
  private readonly prompt: HTMLButtonElement
  private readonly toastEl: HTMLElement
  private toastTimer = 0
  onPrompt: (() => void) | null = null

  constructor(ui: HTMLElement, private readonly state: GameState) {
    this.root = document.createElement('div')
    this.root.className = 'hud'
    this.root.innerHTML = `
      <div class="hud-card fruit hidden" aria-live="polite">
        <div class="fruit-row"><span class="fruit-icon" aria-hidden="true">🍎</span><span class="fruit-value">0</span><span class="fruit-goal">fruit</span></div>
      </div>
      <div class="hud-card tools hidden">
        <span class="water" title="Water in the can"></span>
        <span class="seeds" title="Seeds"></span>
      </div>
      <div class="objective hidden"></div>
      <button class="prompt hidden" type="button"></button>
      <div class="toast hidden" role="status"></div>
      <div class="banner hidden" role="alert"></div>
      <div class="verse-caption hidden"></div>
      <div class="verse-top hidden"></div>`
    ui.appendChild(this.root)
    const q = <T extends HTMLElement>(s: string) => this.root.querySelector(s) as T
    this.fruitCard = q('.fruit')
    this.fruitValue = q('.fruit-value')
    this.bannerEl = q('.banner')
    this.verseCaption = q('.verse-caption')
    this.verseTop = q('.verse-top')
    const verse = `“${VERSE.english}”<cite>— ${VERSE.reference}</cite>`
    this.verseCaption.innerHTML = verse
    this.verseTop.innerHTML = verse
    this.tools = q('.tools')
    this.water = q('.water')
    this.seeds = q('.seeds')
    this.objective = q('.objective')
    this.prompt = q('.prompt')
    this.toastEl = q('.toast')
    this.prompt.addEventListener('click', () => this.onPrompt?.())
    state.onChange(() => this.refresh())
    this.refresh()
  }

  showFruit(show: boolean): void {
    this.fruitCard.classList.toggle('hidden', !show)
  }

  fadeInFruit(): void {
    this.fruitCard.classList.remove('fade-in')
    void this.fruitCard.offsetWidth
    this.fruitCard.classList.add('fade-in')
  }

  /** The Level 4 reveal: the counter dissolves away. */
  dissolveFruit(): void {
    this.fruitCard.classList.add('dissolve')
  }

  showTools(show: boolean): void {
    this.tools.classList.toggle('hidden', !show)
  }

  setObjective(text: string | null): void {
    if ((text ?? '') === this.objective.textContent && this.objective.classList.contains('hidden') === !text) return
    this.objective.textContent = text ?? ''
    this.objective.classList.toggle('hidden', !text)
  }

  setPrompt(label: string | null, key = 'E'): void {
    const isTouch = window.matchMedia('(pointer: coarse)').matches
    if (!label) {
      this.prompt.classList.add('hidden')
      return
    }
    const html = isTouch ? label : `<kbd>${key}</kbd> ${label}`
    if (html !== this.promptHtml) {
      this.promptHtml = html
      this.prompt.innerHTML = html
    }
    this.prompt.classList.remove('hidden')
  }

  toast(text: string, seconds = 2.6): void {
    this.toastEl.textContent = text
    this.toastEl.classList.remove('hidden')
    this.toastTimer = seconds
  }

  /** True while the storm caption or replanting banner already shows the verse. */
  get verseShowing(): boolean {
    return !this.verseCaption.classList.contains('hidden') || !this.verseTop.classList.contains('hidden')
  }

  /** Bhagavad Gita 2.47 as a large caption (shown while the storm plays out). */
  showVerseCaption(show: boolean): void {
    this.verseCaption.classList.toggle('hidden', !show)
  }

  /** Bhagavad Gita 2.47 in a banner under the objective (shown while replanting). */
  showVerseTop(show: boolean): void {
    this.verseTop.classList.toggle('hidden', !show)
  }

  /** A big centred message for important moments (e.g. what the storm destroyed). */
  banner(html: string, seconds = 5): void {
    this.bannerEl.innerHTML = html
    this.bannerEl.classList.remove('hidden')
    this.bannerTimer = seconds
  }

  update(dt: number): void {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt
      if (this.bannerTimer <= 0) this.bannerEl.classList.add('hidden')
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt
      if (this.toastTimer <= 0) this.toastEl.classList.add('hidden')
    }
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible)
  }

  private refresh(): void {
    const s = this.state
    this.fruitValue.textContent = String(s.fruit)
    this.water.textContent = s.unlimitedWater ? '💧 ∞' : `💧 ${'●'.repeat(s.water)}${'○'.repeat(Math.max(0, s.waterMax - s.water))}`
    this.seeds.textContent = `🫘 × ${s.seeds}`
  }
}
