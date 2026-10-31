import { audio } from '../engine/audio'

/**
 * Rounded storybook text box: speaker portrait + name, text that types out letter by letter
 * (click / Space / E / Enter to finish or continue), and big choice buttons (also keys 1–3).
 */
export class DialogueBox {
  private readonly root: HTMLElement
  private readonly portrait: HTMLElement
  private readonly name: HTMLElement
  private readonly text: HTMLElement
  private readonly more: HTMLElement
  private readonly choices: HTMLElement
  private typing: { full: string; shown: number; timer: number } | null = null
  private advance: (() => void) | null = null
  private pick: ((i: number) => void) | null = null
  private choiceCount = 0

  constructor(ui: HTMLElement) {
    this.root = document.createElement('div')
    this.root.className = 'dialogue hidden'
    this.root.setAttribute('role', 'dialog')
    this.root.setAttribute('aria-live', 'polite')
    this.root.innerHTML = `
      <div class="dialogue-box">
        <div class="dialogue-portrait" aria-hidden="true"></div>
        <div class="dialogue-body">
          <div class="dialogue-name"></div>
          <p class="dialogue-text"></p>
          <div class="dialogue-more" aria-hidden="true">▼</div>
        </div>
      </div>
      <div class="dialogue-choices"></div>`
    ui.appendChild(this.root)
    this.portrait = this.root.querySelector('.dialogue-portrait')!
    this.name = this.root.querySelector('.dialogue-name')!
    this.text = this.root.querySelector('.dialogue-text')!
    this.more = this.root.querySelector('.dialogue-more')!
    this.choices = this.root.querySelector('.dialogue-choices')!
    this.root.querySelector('.dialogue-box')!.addEventListener('click', () => this.next())
    window.addEventListener('keydown', (e) => {
      if (this.root.classList.contains('hidden')) return
      if (this.pick) {
        const n = Number(e.key)
        if (n >= 1 && n <= this.choiceCount) {
          e.preventDefault()
          this.pick(n - 1)
        }
        return
      }
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault()
        e.stopPropagation()
        this.next()
      }
    }, true)
  }

  get open(): boolean {
    return !this.root.classList.contains('hidden')
  }

  /** Show one line; resolves when the player continues. */
  show(name: string, icon: string, text: string, thought = false): Promise<void> {
    this.root.classList.remove('hidden')
    this.root.classList.toggle('thought', thought)
    this.choices.innerHTML = ''
    this.pick = null
    this.portrait.textContent = icon
    this.name.textContent = name
    this.name.style.display = name ? '' : 'none'
    this.text.textContent = ''
    this.more.style.visibility = 'hidden'
    this.typing = { full: text, shown: 0, timer: 0 }
    return new Promise((resolve) => (this.advance = resolve))
  }

  /** Show choice buttons under the current line; resolves with the picked index. */
  choose(labels: string[]): Promise<number> {
    this.finishTyping()
    this.more.style.visibility = 'hidden'
    this.choiceCount = labels.length
    this.choices.innerHTML = ''
    labels.forEach((label, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'dialogue-choice'
      b.innerHTML = `<span class="choice-key">${i + 1}</span>${label}`
      b.addEventListener('click', (e) => {
        e.stopPropagation()
        this.pick?.(i)
      })
      this.choices.appendChild(b)
    })
    return new Promise((resolve) => {
      this.pick = (i) => {
        audio.click()
        this.pick = null
        this.choices.innerHTML = ''
        resolve(i)
      }
    })
  }

  hide(): void {
    this.root.classList.add('hidden')
    this.typing = null
    this.advance = null
    this.pick = null
  }

  update(dt: number): void {
    const t = this.typing
    if (!t || t.shown >= t.full.length) return
    t.timer += dt * 45
    const n = Math.min(t.full.length, Math.floor(t.timer))
    if (n !== t.shown) {
      t.shown = n
      this.text.textContent = t.full.slice(0, n)
      if (n >= t.full.length) this.more.style.visibility = 'visible'
    }
  }

  private finishTyping() {
    if (!this.typing) return
    this.typing.shown = this.typing.full.length
    this.text.textContent = this.typing.full
    this.more.style.visibility = 'visible'
  }

  private next() {
    if (this.pick) return
    if (this.typing && this.typing.shown < this.typing.full.length) {
      this.finishTyping()
      return
    }
    const adv = this.advance
    this.advance = null
    adv?.()
  }
}
