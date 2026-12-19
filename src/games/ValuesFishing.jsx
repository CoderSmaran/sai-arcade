import { useMemo, useRef, useState } from 'react'
import { useCanvas } from '../hooks/useCanvas'
import { useGameLoop } from '../hooks/useGameLoop'
import { useKeys } from '../hooks/useKeys'
import { sfx } from '../lib/audio'
import { clamp, createFloaters, hudPusher, label, pick, rand } from '../lib/draw'
import Overlay from '../components/Overlay'

const W = 960
const H = 600
const WATER_Y = 150
const ROUND_SECONDS = 60

const VALUES = [
  { label: 'Truth', points: 25, color: '#ffd166', cheer: 'Truth shines!' },
  { label: 'Righteousness', points: 20, color: '#ffb347', cheer: 'Walk the right path!' },
  { label: 'Peace', points: 15, color: '#9be7ff', cheer: 'Peace within!' },
  { label: 'Love', points: 20, color: '#ff9ecf', cheer: 'Love all, serve all!' },
  { label: 'Non-Violence', points: 10, color: '#b8f2a5', cheer: 'Gentle strength!' },
]
const JUNK = [
  { label: 'Ego', color: '#4a4560' },
  { label: 'Greed', color: '#3d4a3a' },
  { label: 'Anger', color: '#5a2f35' },
]

function newState() {
  return {
    boatX: W / 2,
    targetX: W / 2,
    hook: { y: WATER_Y - 20, state: 'idle', caught: null },
    stun: 0,
    fish: [],
    bubbles: Array.from({ length: 24 }, () => ({ x: rand(0, W), y: rand(WATER_Y, H), r: rand(1, 4), s: rand(10, 30) })),
    spawn: 0,
    time: ROUND_SECONDS,
    t: 0,
    score: 0,
    catches: 0,
    floaters: createFloaters(),
  }
}

export default function ValuesFishing({ paused, onHud, onGameOver }) {
  const { canvasRef, ctxRef, toLocal } = useCanvas(W, H)
  const [phase, setPhase] = useState('ready')
  const [mode, setMode] = useState('timed')
  const g = useRef(newState())
  const push = useMemo(() => hudPusher(onHud), [onHud])
  const playing = phase === 'play' && !paused

  const drop = () => {
    const h = g.current.hook
    if (phase !== 'play' || paused || g.current.stun > 0) return
    if (h.state === 'idle') {
      h.state = 'down'
      sfx.click()
    }
  }

  const held = useKeys((k) => {
    if (k === ' ' || k === 'ArrowDown' || k === 's') drop()
  }, phase === 'play')

  const start = (m) => {
    sfx.unlock()
    setMode(m)
    g.current = newState()
    setPhase('play')
  }

  const finish = () => {
    const s = g.current
    if (phase !== 'play' || s.ended) return
    s.ended = true
    setPhase('over')
    onGameOver(s.score, `${s.catches} values caught · ${mode === 'zen' ? 'Zen mode' : '60s round'}`)
  }

  useGameLoop((dt) => {
    const s = g.current
    s.t += dt
    if (playing) update(s, dt)
    draw(ctxRef.current, s)
    if (playing) {
      push({ score: s.score, timer: mode === 'timed' ? Math.max(0, s.time) : null, status: mode === 'zen' ? 'Zen' : null, statusLabel: 'Mode' })
      if (mode === 'timed' && s.time <= 0) finish()
    }
  }, false)

  function update(s, dt) {
    if (mode === 'timed') s.time -= dt
    s.stun = Math.max(0, s.stun - dt)

    // Boat / hook horizontal movement
    const keys = held.current
    if (keys.has('ArrowLeft') || keys.has('a')) s.targetX -= 420 * dt
    if (keys.has('ArrowRight') || keys.has('d')) s.targetX += 420 * dt
    s.targetX = clamp(s.targetX, 60, W - 60)
    if (s.stun <= 0) s.boatX += (s.targetX - s.boatX) * Math.min(1, dt * 8)

    // Hook vertical motion
    const h = s.hook
    if (h.state === 'down') {
      h.y += 330 * dt
      if (h.y >= H - 20) h.state = 'up'
    } else if (h.state === 'up') {
      h.y -= (h.caught ? 260 : 420) * dt
      if (h.caught) {
        h.caught.x = s.boatX
        h.caught.y = h.y + 18
      }
      if (h.y <= WATER_Y - 20) {
        h.y = WATER_Y - 20
        h.state = 'idle'
        if (h.caught) {
          s.fish = s.fish.filter((f) => f !== h.caught)
          h.caught = null
        }
      }
    }

    // Spawn fish at a relaxed pace
    s.spawn -= dt
    if (s.spawn <= 0 && s.fish.length < 11) {
      s.spawn = rand(0.6, 1.2)
      const good = Math.random() < 0.68
      const dir = Math.random() < 0.5 ? 1 : -1
      const kind = good ? pick(VALUES) : pick(JUNK)
      const baseY = rand(WATER_Y + 70, H - 50)
      s.fish.push({
        good,
        kind,
        dir,
        x: dir > 0 ? -60 : W + 60,
        y: baseY,
        baseY,
        speed: good ? rand(60, 115) : rand(35, 60),
        phase: rand(0, Math.PI * 2),
        size: good ? rand(22, 28) : 26,
      })
    }

    for (const f of s.fish) {
      if (f === h.caught) continue
      f.x += f.dir * f.speed * dt
      f.y = f.baseY + Math.sin(s.t * 2 + f.phase) * 12
    }
    s.fish = s.fish.filter((f) => f === h.caught || (f.x > -100 && f.x < W + 100))

    // Collision: hook tip vs fish
    if ((h.state === 'down' || h.state === 'up') && !h.caught) {
      for (const f of s.fish) {
        const dx = f.x - s.boatX
        const dy = f.y - (h.y + 14)
        if ((dx * dx) / (f.size * 1.4) ** 2 + (dy * dy) / f.size ** 2 < 1) {
          h.caught = f
          h.state = 'up'
          if (f.good) {
            s.score += f.kind.points
            s.catches++
            s.floaters.add(`+${f.kind.points} ${f.kind.cheer}`, f.x, f.y - 30, f.kind.color)
            sfx.collect()
          } else {
            s.score = Math.max(0, s.score - 10)
            s.stun = 1
            s.floaters.add(`-10 ${f.kind.label} tangles the line`, f.x, f.y - 30, '#ff6b6b')
            sfx.hit()
          }
          break
        }
      }
    }

    for (const b of s.bubbles) {
      b.y -= b.s * dt
      if (b.y < WATER_Y) {
        b.y = H
        b.x = rand(0, W)
      }
    }
    s.floaters.update(dt)
  }

  const onPointerMove = (e) => {
    if (phase === 'play') g.current.targetX = toLocal(e).x
  }
  const onPointerDown = (e) => {
    if (phase !== 'play') return
    g.current.targetX = toLocal(e).x
    drop()
  }

  return (
    <div className="relative">
      <canvas ref={canvasRef} onPointerMove={onPointerMove} onPointerDown={onPointerDown} className="cursor-crosshair" />
      {phase === 'play' && mode === 'zen' && (
        <button onClick={finish} className="absolute right-3 top-3 z-10 rounded-xl bg-white/15 px-3 py-1.5 text-sm font-semibold backdrop-blur hover:bg-white/25">
          End Session
        </button>
      )}
      {phase === 'ready' && (
        <Overlay>
          <p className="text-2xl font-black text-gold sm:text-3xl">🎣 Values Fishing</p>
          <p className="max-w-md text-sm text-white/75">
            Move with mouse / ← → (A D). Click, tap or press Space / ↓ to drop the hook. Catch the glowing value fish; avoid Ego, Greed and Anger.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button onClick={() => start('timed')} className="rounded-xl bg-gradient-to-r from-saffron to-gold px-5 py-2 font-bold text-cosmic">
              60-Second Round
            </button>
            <button onClick={() => start('zen')} className="rounded-xl bg-white/10 px-5 py-2 font-semibold hover:bg-white/20">
              🧘 Zen Endless
            </button>
          </div>
        </Overlay>
      )}
    </div>
  )
}

function draw(ctx, s) {
  if (!ctx) return
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y)
  sky.addColorStop(0, '#2a1b5e')
  sky.addColorStop(1, '#ff9e6b')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, WATER_Y)
  // Sun
  ctx.save()
  ctx.shadowColor = '#ffd166'
  ctx.shadowBlur = 40
  ctx.fillStyle = '#ffe29a'
  ctx.beginPath()
  ctx.arc(800, WATER_Y - 10, 46, Math.PI, 0)
  ctx.fill()
  ctx.restore()

  // Water
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H)
  water.addColorStop(0, '#1f5f8b')
  water.addColorStop(1, '#0b1640')
  ctx.fillStyle = water
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y)

  // Light rays
  ctx.globalAlpha = 0.06
  ctx.fillStyle = '#fff'
  for (let i = 0; i < 5; i++) {
    const x = ((i * 230 + s.t * 10) % (W + 200)) - 100
    ctx.beginPath()
    ctx.moveTo(x, WATER_Y)
    ctx.lineTo(x + 60, WATER_Y)
    ctx.lineTo(x + 160, H)
    ctx.lineTo(x + 40, H)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Bubbles
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'
  for (const b of s.bubbles) {
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Lake floor plants
  ctx.fillStyle = '#0f3b3a'
  for (let x = 0; x < W; x += 48) {
    ctx.beginPath()
    ctx.moveTo(x, H)
    ctx.quadraticCurveTo(x + 10 + Math.sin(s.t + x) * 8, H - 50, x + 20, H)
    ctx.fill()
  }

  // Fish
  for (const f of s.fish) drawFish(ctx, f, s.t)

  // Waves
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let x = 0; x <= W; x += 10) {
    const y = WATER_Y + Math.sin(x / 40 + s.t * 2) * 3
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  }
  ctx.stroke()

  // Lotus pads on the surface
  for (const lx of [90, 330, 610]) {
    ctx.fillStyle = '#2e8b57'
    ctx.beginPath()
    ctx.ellipse(lx, WATER_Y + 4, 26, 7, 0, 0, Math.PI * 2)
    ctx.fill()
    label(ctx, '🪷', lx, WATER_Y - 6, { size: 22, shadow: null })
  }

  // Line + hook
  const bx = s.boatX
  const bob = Math.sin(s.t * 2) * 3
  ctx.strokeStyle = s.stun > 0 ? '#ff6b6b' : 'rgba(255,255,255,0.8)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(bx + 30, WATER_Y - 50 + bob)
  ctx.lineTo(bx, s.hook.y)
  ctx.stroke()
  ctx.strokeStyle = '#e6e6e6'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(bx, s.hook.y)
  ctx.lineTo(bx, s.hook.y + 12)
  ctx.arc(bx - 6, s.hook.y + 12, 6, 0, Math.PI, false)
  ctx.stroke()

  // Boat
  ctx.save()
  ctx.translate(bx, WATER_Y - 6 + bob)
  ctx.fillStyle = '#8b4513'
  ctx.beginPath()
  ctx.moveTo(-60, -14)
  ctx.lineTo(60, -14)
  ctx.lineTo(42, 10)
  ctx.lineTo(-42, 10)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#ff9933'
  ctx.fillRect(-60, -18, 120, 5)
  // fisher
  ctx.fillStyle = '#ffcf9e'
  ctx.beginPath()
  ctx.arc(-6, -40, 9, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ff9933'
  ctx.fillRect(-14, -31, 16, 17)
  // rod
  ctx.strokeStyle = '#d2b48c'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.lineTo(30, -44)
  ctx.stroke()
  ctx.restore()

  if (s.stun > 0) label(ctx, '😵 tangled…', bx, WATER_Y - 75, { size: 14, color: '#ff9b9b' })

  s.floaters.draw(ctx)
}

function drawFish(ctx, f, t) {
  ctx.save()
  ctx.translate(f.x, f.y)
  const flip = f.dir < 0 ? -1 : 1
  const r = f.size
  if (f.good) {
    ctx.shadowColor = f.kind.color
    ctx.shadowBlur = 18 + Math.sin(t * 4 + f.phase) * 6
  }
  ctx.fillStyle = f.kind.color
  // tail
  const wag = Math.sin(t * 10 + f.phase) * 5
  ctx.beginPath()
  ctx.moveTo(-flip * r * 1.1, 0)
  ctx.lineTo(-flip * r * 1.9, -r * 0.7 + wag)
  ctx.lineTo(-flip * r * 1.9, r * 0.7 + wag)
  ctx.closePath()
  ctx.fill()
  // body
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 1.4, r, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
  // eye
  ctx.fillStyle = f.good ? '#1a1446' : '#ff4d4d'
  ctx.beginPath()
  ctx.arc(flip * r * 0.8, -r * 0.25, 3.5, 0, Math.PI * 2)
  ctx.fill()
  if (!f.good) {
    // jagged spikes for junk
    ctx.fillStyle = '#22202e'
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath()
      ctx.moveTo(i * 10 - 5, -r + 2)
      ctx.lineTo(i * 10, -r - 9)
      ctx.lineTo(i * 10 + 5, -r + 2)
      ctx.fill()
    }
  }
  ctx.restore()
  // Shrink long names (e.g. "Righteousness") so they fit inside the fish's body.
  const textSize = Math.max(9, Math.min(12, Math.floor((r * 2.7) / (f.kind.label.length * 0.6))))
  label(ctx, f.kind.label, f.x, f.y + 2, { size: textSize, color: f.good ? '#2a1b5e' : '#f1e9ff', shadow: f.good ? null : 'rgba(0,0,0,.6)' })
}
