/** Small DOM overlays that sit above the 3D canvas. */

export function createOverlayRoot(app: HTMLElement): HTMLElement {
  const ui = document.createElement('div')
  ui.className = 'ui'
  app.appendChild(ui)
  return ui
}

/** The same Sai Arcade / Seed Keeper switch as the arcade, so players can hop between them. */
export function addExperienceSwitch(ui: HTMLElement): void {
  const nav = document.createElement('nav')
  nav.className = 'experience-switch'
  nav.setAttribute('aria-label', 'Choose experience')
  nav.innerHTML = `
    <a href="../">🕹️ Sai Arcade</a>
    <a href="./" aria-current="page">🌱 The Seed Keeper</a>`
  ui.appendChild(nav)
}

export function addControlsHint(ui: HTMLElement): HTMLElement {
  const isTouch = window.matchMedia('(pointer: coarse)').matches
  const hint = document.createElement('div')
  hint.className = 'hint'
  hint.textContent = isTouch
    ? 'Use the joystick or tap the ground to walk · drag to look around'
    : 'WASD / arrow keys to walk · Shift to run · drag to look · scroll to zoom · click the ground to walk there'
  ui.appendChild(hint)
  return hint
}

/** Debug-only corner overlay (add ?debug to the address). */
export class DebugOverlay {
  private el: HTMLElement
  private frames = 0
  private acc = 0
  private fps = 0

  constructor(ui: HTMLElement) {
    this.el = document.createElement('pre')
    this.el.className = 'debug'
    ui.appendChild(this.el)
  }

  update(dt: number, lines: Record<string, string | number>): void {
    this.frames++
    this.acc += dt
    if (this.acc >= 0.5) {
      this.fps = Math.round(this.frames / this.acc)
      this.frames = 0
      this.acc = 0
    }
    this.el.textContent = [`fps ${this.fps}`, ...Object.entries(lines).map(([k, v]) => `${k} ${v}`)].join('\n')
  }
}
