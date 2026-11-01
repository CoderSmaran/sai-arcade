import { verseHtml } from './verseLine'

/** "How to play" panel: goal, controls (keyboard and touch), and what the plot icons mean. */
export class HelpPanel {
  private readonly el: HTMLElement
  onToggle: ((open: boolean) => void) | null = null

  constructor(ui: HTMLElement) {
    const touch = window.matchMedia('(pointer: coarse)').matches
    this.el = document.createElement('div')
    this.el.className = 'help-panel hidden'
    this.el.setAttribute('role', 'dialog')
    this.el.setAttribute('aria-label', 'How to play')
    this.el.innerHTML = `
      <div class="help-inner">
        <h2>🌱 How to play</h2>
        <p class="help-goal">Bring the dry village of Vrindagram back to life. Plant seeds, water them, and look after the garden. Don't focus on what grows. Just do your best and plant as many seeds as you can, even when the storm comes.</p>
        <div class="help-cols">
          <section>
            <h3>${touch ? 'Touch controls' : 'Controls'}</h3>
            <ul>
              ${touch
                ? `<li><b>Joystick</b> (bottom-left): walk</li>
                   <li><b>Tap the ground</b>: walk there</li>
                   <li><b>Tap a plot</b>: walk over and plant or water it</li>
                   <li><b>Green button</b>: do the action shown</li>
                   <li><b>Drag</b>: look around</li>`
                : `<li><kbd>W A S D</kbd> / <kbd>arrows</kbd>: walk · <kbd>Shift</kbd>: run</li>
                   <li><kbd>E</kbd> or <kbd>Space</kbd>: use / talk (the green prompt)</li>
                   <li><b>Click the ground</b>: walk there · <b>click a plot</b>: walk over and use it</li>
                   <li><b>Drag</b>: look around · <b>scroll</b>: zoom</li>
                   <li><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>: pick a choice in conversations</li>
                   <li><kbd>M</kbd>: map · <kbd>H</kbd>: this help</li>`}
            </ul>
          </section>
          <section>
            <h3>Garden signs</h3>
            <ul class="help-icons">
              <li><span>🫘</span> Empty plot: plant a seed (it's watered too)</li>
              <li><span>💧</span> Didn't come up, or thirsty: water it</li>
              <li><span>🥀</span> Killed by the storm: replant it</li>
            </ul>
          </section>
        </div>
        <section>
          <h3>Tips</h3>
          <ul>
            <li>Seeds and water never run out. Tap a plot and you'll walk over and plant.</li>
            <li>Some seeds sprout and some don't, no matter what. Your part is the tending.</li>
            <li>Watch the <b>monkey</b> 🐒. How he behaves tells you something about how you're doing.</li>
            <li>When the <b>storm</b> comes, you can only watch. Afterwards, put in the work and replant.</li>
            <li>The <b>map</b> 🗺️ shows where to go next (the gold star).</li>
          </ul>
        </section>
        ${verseHtml()}
        <button type="button" class="help-close">Let's go!</button>
      </div>`
    ui.appendChild(this.el)
    this.el.querySelector('.help-close')!.addEventListener('click', () => this.close())
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.close()
    })
  }

  get open(): boolean {
    return !this.el.classList.contains('hidden')
  }

  show(): void {
    this.el.classList.remove('hidden')
    this.onToggle?.(true)
  }

  close(): void {
    this.el.classList.add('hidden')
    this.onToggle?.(false)
  }

  toggle(): void {
    if (this.open) this.close()
    else this.show()
  }
}
