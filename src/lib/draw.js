export const rand = (a, b) => a + Math.random() * (b - a)
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function label(ctx, text, x, y, { size = 14, color = '#fff', weight = 700, align = 'center', shadow = 'rgba(0,0,0,0.6)' } = {}) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", system-ui, sans-serif`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  if (shadow) {
    ctx.fillStyle = shadow
    ctx.fillText(text, x + 1, y + 1.5)
  }
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}

/** Floating "+15 Truth shines!" style texts. */
export function createFloaters() {
  const list = []
  return {
    add(text, x, y, color = '#ffd166', size = 18) {
      list.push({ text, x, y, color, size, life: 1.2 })
    },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const f = list[i]
        f.life -= dt
        f.y -= 40 * dt
        if (f.life <= 0) list.splice(i, 1)
      }
    },
    draw(ctx) {
      for (const f of list) {
        ctx.globalAlpha = Math.min(1, f.life * 1.5)
        label(ctx, f.text, f.x, f.y, { size: f.size, color: f.color })
      }
      ctx.globalAlpha = 1
    },
  }
}

/** Only forwards HUD values to React when they actually change. */
export function hudPusher(onHud) {
  let last = ''
  return (hud) => {
    const key = JSON.stringify(hud)
    if (key !== last) {
      last = key
      onHud(hud)
    }
  }
}
