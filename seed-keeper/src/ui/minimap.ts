import { WORLD } from '../game/config'
import type { Game } from '../game/Game'
import { riverX, roadZ, BRIDGE } from '../world/terrain'
import { VILLAGER_HUTS } from '../world/village'
import { verseHtml } from './verseLine'

const EXTENT = WORLD.walkHalf + 2

/**
 * A small north-up map in the corner (tap or press M for a big labelled version).
 * Shows the river, road, field, huts, well and banyan tree, Mitra as an arrow,
 * people waiting to talk as glowing rings, and the current goal as a gold star.
 */
export class Minimap {
  private readonly small: HTMLCanvasElement
  private readonly bigWrap: HTMLElement
  private readonly big: HTMLCanvasElement
  private acc = 0
  private pulse = 0

  constructor(ui: HTMLElement, private readonly game: Game) {
    this.small = document.createElement('canvas')
    this.small.className = 'minimap'
    this.small.width = this.small.height = 360
    this.small.title = 'Map (M)'
    this.small.setAttribute('aria-label', 'Village map. Press M for a larger map.')
    ui.appendChild(this.small)
    this.small.addEventListener('click', () => this.toggleBig())

    this.bigWrap = document.createElement('div')
    this.bigWrap.className = 'bigmap hidden'
    this.bigWrap.innerHTML = '<div class="bigmap-inner"><h2>🗺️ Vrindagram</h2><canvas></canvas><p class="bigmap-legend"><span class="lg-you">▲ You</span><span class="lg-goal">★ Where to go</span><span class="lg-talk">◯ Someone to talk to</span></p>' + verseHtml() + '<button type="button">Close</button></div>'
    this.big = this.bigWrap.querySelector('canvas')!
    this.big.width = this.big.height = 900
    ui.appendChild(this.bigWrap)
    this.bigWrap.querySelector('button')!.addEventListener('click', () => this.toggleBig())
    this.bigWrap.addEventListener('click', (e) => {
      if (e.target === this.bigWrap) this.toggleBig()
    })
  }

  /** Tuck the small map away during conversations so it never sits under the dialogue box. */
  setHidden(hidden: boolean): void {
    this.small.style.display = hidden ? 'none' : ''
  }

  get bigOpen(): boolean {
    return !this.bigWrap.classList.contains('hidden')
  }

  toggleBig(): void {
    this.bigWrap.classList.toggle('hidden')
    if (this.bigOpen) this.draw(this.big, true)
  }

  update(dt: number): void {
    this.pulse += dt
    this.acc += dt
    if (this.acc < 0.1) return
    this.acc = 0
    this.draw(this.small, false)
    if (this.bigOpen) this.draw(this.big, true)
  }

  private draw(canvas: HTMLCanvasElement, labels: boolean): void {
    const c = canvas.getContext('2d')!
    const S = canvas.width
    const k = S / (EXTENT * 2)
    const X = (x: number) => (x + EXTENT) * k
    const Y = (z: number) => (z + EXTENT) * k
    const g = WORLD.garden
    const gHalf = g.spacing * (this.game.garden.plots.length > 9 ? 2.5 : 1.5) + 0.6

    // Ground
    c.fillStyle = '#9cc46a'
    c.fillRect(0, 0, S, S)
    c.fillStyle = '#7fae52'
    c.fillRect(0, 0, S, 3 * k)
    c.fillRect(0, S - 3 * k, S, 3 * k)
    c.fillRect(0, 0, 3 * k, S)
    c.fillRect(S - 3 * k, 0, 3 * k, S)

    // Road
    c.strokeStyle = '#d9b07a'
    c.lineWidth = 2.6 * k
    c.lineCap = 'round'
    c.beginPath()
    for (let x = -EXTENT; x <= EXTENT; x += 1) (x === -EXTENT ? c.moveTo : c.lineTo).call(c, X(x), Y(roadZ(x)))
    c.stroke()

    // River and bridge
    c.strokeStyle = '#4a9bd4'
    c.lineWidth = WORLD.river.halfWidth * 2 * k
    c.beginPath()
    for (let z = -EXTENT; z <= EXTENT; z += 1) (z === -EXTENT ? c.moveTo : c.lineTo).call(c, X(riverX(z)), Y(z))
    c.stroke()
    c.fillStyle = '#8a5a36'
    c.fillRect(X(BRIDGE.x - BRIDGE.halfLength), Y(BRIDGE.z - BRIDGE.halfWidth), BRIDGE.halfLength * 2 * k, BRIDGE.halfWidth * 2 * k)

    // Field with its plots
    c.fillStyle = '#9a6a40'
    c.fillRect(X(g.x - (g.spacing * 2.5 + 0.8)), Y(g.z - (g.spacing * 2.5 + 0.8)), (g.spacing * 5 + 1.6) * k, (g.spacing * 5 + 1.6) * k)
    for (const p of this.game.garden.plots) {
      c.fillStyle = p.growing ? '#5fa046' : p.state === 'wilted' || p.state === 'destroyed' ? '#7a5a3a' : '#6b4423'
      c.fillRect(X(p.x - 0.8), Y(p.z - 0.8), 1.6 * k, 1.6 * k)
    }
    void gHalf

    // Huts, well, banyan
    const hut = (x: number, z: number, r: number, tulsi = false) => {
      c.fillStyle = tulsi ? '#e0884a' : '#c8673e'
      c.beginPath()
      c.arc(X(x), Y(z), r * k, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#e8c070'
      c.lineWidth = 0.35 * k
      c.stroke()
    }
    for (const [x, z, r] of VILLAGER_HUTS) hut(x, z, r)
    hut(WORLD.hut.x, WORLD.hut.z, 2.2, true)
    c.fillStyle = '#9a978d'
    c.beginPath()
    c.arc(X(WORLD.well.x), Y(WORLD.well.z), 1.1 * k, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#4a8bc0'
    c.beginPath()
    c.arc(X(WORLD.well.x), Y(WORLD.well.z), 0.6 * k, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = 'rgba(60, 116, 51, 0.85)'
    c.beginPath()
    c.arc(X(WORLD.banyan.x), Y(WORLD.banyan.z), 4.5 * k, 0, Math.PI * 2)
    c.fill()

    // People waiting to talk (glowing rings) and the goal star
    const items = this.game.interaction.items.filter((i) => i.id.startsWith('talk:') && i.label() !== null)
    const r = (1.2 + Math.sin(this.pulse * 4) * 0.3) * k
    for (const it of items) {
      c.strokeStyle = '#fff3b0'
      c.lineWidth = 0.45 * k
      c.beginPath()
      c.arc(X(it.position.x), Y(it.position.z), r, 0, Math.PI * 2)
      c.stroke()
    }
    const goal = this.goal()
    if (goal) star(c, X(goal.x), Y(goal.z), (1.5 + Math.sin(this.pulse * 3) * 0.2) * k)

    // Kapi and Mitra
    const kp = this.game.people.kapi.position
    c.fillStyle = '#8b5a2b'
    c.beginPath()
    c.arc(X(kp.x), Y(kp.z), 0.55 * k, 0, Math.PI * 2)
    c.fill()
    const p = this.game.player.position
    const h = this.game.player.heading
    c.save()
    c.translate(X(p.x), Y(p.z))
    c.rotate(-h + Math.PI)
    c.fillStyle = '#ffffff'
    c.strokeStyle = '#2b2118'
    c.lineWidth = 0.3 * k
    c.beginPath()
    c.moveTo(0, -1.4 * k)
    c.lineTo(1 * k, 1 * k)
    c.lineTo(0, 0.5 * k)
    c.lineTo(-1 * k, 1 * k)
    c.closePath()
    c.fill()
    c.stroke()
    c.restore()

    if (labels) {
      c.font = `700 ${1.5 * k}px "Trebuchet MS", sans-serif`
      c.textAlign = 'center'
      const label = (t: string, x: number, z: number) => {
        c.lineWidth = 0.5 * k
        c.strokeStyle = 'rgba(255,248,234,0.9)'
        c.strokeText(t, X(x), Y(z))
        c.fillStyle = '#2b2118'
        c.fillText(t, X(x), Y(z))
      }
      label("Grandmother's hut", WORLD.hut.x, WORLD.hut.z - 3)
      label('Well', WORLD.well.x, WORLD.well.z - 1.8)
      label('Banyan tree', WORLD.banyan.x, WORLD.banyan.z - 5.3)
      label('The field', g.x, g.z + 0.6)
      label('River', riverX(16) + 0.2, 16)
      label('Bridge', BRIDGE.x, BRIDGE.z - 2)
      label('Road ↞', -21, roadZ(-21) - 1.8)
      label('Road ↠', 22, roadZ(22) - 1.8)
      label('N ↑', -EXTENT + 3, -EXTENT + 2.5)
    }
  }

  /** The current goal: someone to talk to, otherwise the field (or the well when the can is empty). */
  private goal(): { x: number; z: number } | null {
    const g = this.game
    const talk = g.interaction.items.find((i) => i.id.startsWith('talk:') && i.label() !== null)
    if (talk) return talk.position
    if (!g.gardeningEnabled) return null
    if (!g.state.unlimitedWater && g.state.water === 0) return WORLD.well
    const plot = g.garden.plots.find((p) => p.action(g.garden.storm, g.garden.harvest) !== null)
    return plot ?? null
  }
}

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.fillStyle = '#ffd34a'
  c.strokeStyle = '#8a5a10'
  c.lineWidth = r * 0.15
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
}
