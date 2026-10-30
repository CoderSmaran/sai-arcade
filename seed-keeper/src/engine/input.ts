/**
 * Keyboard, mouse and touch input in one place.
 * - Keyboard: WASD / arrows to move, Shift to run, E / Space to interact.
 * - Mouse: drag to orbit the camera, wheel to zoom, click to walk to a spot.
 * - Touch: on-screen joystick (bottom-left), one-finger drag elsewhere to orbit, tap to walk.
 */
const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE'])
const DRAG_THRESHOLD = 6

export interface TapEvent {
  x: number
  y: number
}

export class Input {
  private keys = new Set<string>()
  /** Joystick vector, -1..1 on each axis (y is forward). */
  readonly stick = { x: 0, y: 0 }
  /** Accumulated orbit deltas since last frame, in pixels. */
  orbitDX = 0
  orbitDY = 0
  zoomDelta = 0
  private tapListeners: ((e: TapEvent) => void)[] = []
  private interactListeners: (() => void)[] = []
  enabled = true

  constructor(private canvas: HTMLCanvasElement, joystickHost: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => this.keys.clear())
    this.bindPointer()
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault()
      this.zoomDelta += Math.sign(e.deltaY)
    }, { passive: false })
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    this.buildJoystick(joystickHost)
  }

  onTap(fn: (e: TapEvent) => void): void {
    this.tapListeners.push(fn)
  }

  onInteract(fn: () => void): void {
    this.interactListeners.push(fn)
  }

  isDown(code: string): boolean {
    return this.keys.has(code)
  }

  /** Movement intent from keyboard + joystick: x = right, y = forward, each -1..1. */
  moveVector(): { x: number; y: number; run: boolean } {
    let x = this.stick.x
    let y = this.stick.y
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y += 1
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y -= 1
    const len = Math.hypot(x, y)
    if (len > 1) {
      x /= len
      y /= len
    }
    return { x, y, run: this.isDown('ShiftLeft') || this.isDown('ShiftRight') }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
    if (!this.enabled) return
    if (GAME_KEYS.has(e.code)) e.preventDefault()
    if (!e.repeat && (e.code === 'KeyE' || e.code === 'Space')) this.interactListeners.forEach((fn) => fn())
    this.keys.add(e.code)
  }

  private bindPointer() {
    let active: { id: number; x: number; y: number; startX: number; startY: number; dragged: boolean } | null = null
    this.canvas.addEventListener('pointerdown', (e) => {
      if (active) return
      this.canvas.setPointerCapture(e.pointerId)
      active = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, dragged: false }
    })
    this.canvas.addEventListener('pointermove', (e) => {
      if (!active || e.pointerId !== active.id) return
      if (Math.hypot(e.clientX - active.startX, e.clientY - active.startY) > DRAG_THRESHOLD) active.dragged = true
      if (active.dragged) {
        this.orbitDX += e.clientX - active.x
        this.orbitDY += e.clientY - active.y
      }
      active.x = e.clientX
      active.y = e.clientY
    })
    const end = (e: PointerEvent) => {
      if (!active || e.pointerId !== active.id) return
      if (!active.dragged && this.enabled) this.tapListeners.forEach((fn) => fn({ x: e.clientX, y: e.clientY }))
      active = null
    }
    this.canvas.addEventListener('pointerup', end)
    this.canvas.addEventListener('pointercancel', () => (active = null))
  }

  /** A thumb joystick that only appears on touch devices. */
  private buildJoystick(host: HTMLElement) {
    const base = document.createElement('div')
    base.className = 'joystick'
    base.setAttribute('aria-hidden', 'true')
    const knob = document.createElement('div')
    knob.className = 'joystick-knob'
    base.appendChild(knob)
    host.appendChild(base)
    const isTouch = window.matchMedia('(pointer: coarse)').matches
    if (!isTouch) base.style.display = 'none'

    const radius = 48
    let id: number | null = null
    let cx = 0
    let cy = 0
    const move = (x: number, y: number) => {
      let dx = x - cx
      let dy = y - cy
      const len = Math.hypot(dx, dy)
      if (len > radius) {
        dx = (dx / len) * radius
        dy = (dy / len) * radius
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`
      this.stick.x = dx / radius
      this.stick.y = -dy / radius
    }
    base.addEventListener('pointerdown', (e) => {
      id = e.pointerId
      base.setPointerCapture(id)
      const r = base.getBoundingClientRect()
      cx = r.left + r.width / 2
      cy = r.top + r.height / 2
      move(e.clientX, e.clientY)
    })
    base.addEventListener('pointermove', (e) => e.pointerId === id && move(e.clientX, e.clientY))
    const release = () => {
      id = null
      knob.style.transform = ''
      this.stick.x = 0
      this.stick.y = 0
    }
    base.addEventListener('pointerup', release)
    base.addEventListener('pointercancel', release)
  }

  consumeOrbit(): { dx: number; dy: number; zoom: number } {
    const out = { dx: this.orbitDX, dy: this.orbitDY, zoom: this.zoomDelta }
    this.orbitDX = 0
    this.orbitDY = 0
    this.zoomDelta = 0
    return out
  }
}
