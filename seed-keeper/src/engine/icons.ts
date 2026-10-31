import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from 'three'

/**
 * Emoji drawn onto a canvas and used as a floating billboard icon.
 * Icons back up every colour cue with a shape, so plot states are readable for colour-blind players.
 */
const cache = new Map<string, SpriteMaterial>()

export function iconMaterial(emoji: string): SpriteMaterial {
  let m = cache.get(emoji)
  if (!m) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    g.fillStyle = 'rgba(255, 248, 234, 0.92)'
    g.beginPath()
    g.arc(64, 64, 58, 0, Math.PI * 2)
    g.fill()
    g.font = '76px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(emoji, 64, 70)
    const tex = new CanvasTexture(c)
    tex.colorSpace = SRGBColorSpace
    m = new SpriteMaterial({ map: tex, depthTest: false, transparent: true })
    cache.set(emoji, m)
  }
  return m
}

/** A floating icon whose emoji can be swapped (or hidden with null). */
export class Icon {
  readonly sprite = new Sprite()
  private current: string | null = null

  constructor(size = 0.55) {
    this.sprite.scale.setScalar(size)
    this.sprite.visible = false
    this.sprite.renderOrder = 10
  }

  set(emoji: string | null): void {
    if (emoji === this.current) return
    this.current = emoji
    this.sprite.visible = emoji !== null
    if (emoji) this.sprite.material = iconMaterial(emoji)
  }
}
