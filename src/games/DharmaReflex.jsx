import { useMemo, useRef, useState } from 'react'
import { useCanvas } from '../hooks/useCanvas'
import { useGameLoop } from '../hooks/useGameLoop'
import { sfx } from '../lib/audio'
import { createFloaters, hudPusher, label, pick, rand } from '../lib/draw'
import Overlay from '../components/Overlay'

const W = 960
const H = 600
const ROUND = 45

const GOOD = [
  { label: 'Seva', emoji: '🤲', color: '#ffd166' },
  { label: 'Kindness', emoji: '💛', color: '#ffb347' },
  { label: 'Compassion', emoji: '🕊️', color: '#9be7ff' },
  { label: 'Truth', emoji: '☀️', color: '#ffe066' },
  { label: 'Gratitude', emoji: '🙏', color: '#b8f2a5' },
  { label: 'Meditation', emoji: '🧘', color: '#d0b3ff' },
]
const BAD = [
  { label: 'Jealousy', emoji: '😒', color: '#7a2e5a' },
  { label: 'Hatred', emoji: '💢', color: '#8b1e2d' },
  { label: 'Gossip', emoji: '🗣️', color: '#5b3a7a' },
  { label: 'Deceit', emoji: '🎭', color: '#3f2a5e' },
  { label: 'Arrogance', emoji: '😤', color: '#6b2a2a' },
]

const multiplierFor = (combo) => Math.min(3, 1 + Math.floor(combo / 5) * 0.5)

function newState() {
  return { t: 0, time: ROUND, spawn: 0.4, targets: [], score: 0, combo: 0, bestCombo: 0, hits: 0, misses: 0, mistakes: 0, flash: 0, floaters: createFloaters(), ended: false }
}

export default function DharmaReflex({ paused, onHud, onGameOver, shake }) {
  const { canvasRef, ctxRef, toLocal } = useCanvas(W, H)
  const [phase, setPhase] = useState('ready')
  const g = useRef(newState())
  const push = useMemo(() => hudPusher(onHud), [onHud])
  const playing = phase === 'play' && !paused

  const start = () => {
    sfx.unlock()
    g.current = newState()
    setPhase('play')
  }

  useGameLoop((dt) => {
    const s = g.current
    s.t += dt
    if (playing) {
      update(s, dt)
      const mult = multiplierFor(s.combo)
      push({ score: s.score, timer: Math.max(0, s.time), status: `x${mult} · ${s.combo}`, statusLabel: 'Combo' })
      if (s.time <= 0 && !s.ended) {
        s.ended = true
        setPhase('over')
        onGameOver(s.score, `${s.hits} virtues · best combo ${s.bestCombo} · ${s.mistakes} vices clicked`)
      }
    }
    draw(ctxRef.current, s, phase === 'play')
  }, false)

  function update(s, dt) {
    s.time -= dt
    s.flash = Math.max(0, s.flash - dt)
    const progress = 1 - Math.max(0, s.time) / ROUND // 0 → 1 over the round

    s.spawn -= dt
    if (s.spawn <= 0) {
      s.spawn = 0.85 - progress * 0.5 + rand(-0.1, 0.1)
      spawnTarget(s, progress)
      if (progress > 0.55 && Math.random() < 0.35) spawnTarget(s, progress)
    }

    for (let i = s.targets.length - 1; i >= 0; i--) {
      const tg = s.targets[i]
      tg.life -= dt
      if (tg.life <= 0) {
        s.targets.splice(i, 1)
        if (tg.good) {
          if (s.combo > 0) s.floaters.add('Combo broken', tg.x, tg.y, '#ff9b9b', 15)
          s.combo = 0
          s.misses++
        }
      }
    }
    s.floaters.update(dt)
  }

  function spawnTarget(s, progress) {
    const good = Math.random() < 0.64
    const r = rand(42, 56) - progress * 8
    let x, y
    for (let tries = 0; tries < 12; tries++) {
      x = rand(r + 10, W - r - 10)
      y = rand(r + 10, H - r - 10)
      if (s.targets.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + r + 10)) break
    }
    const maxLife = (good ? 1.9 : 2.3) - progress * 0.95
    s.targets.push({ x, y, r, good, kind: good ? pick(GOOD) : pick(BAD), life: maxLife, maxLife, born: s.t })
  }

  const onPointerDown = (e) => {
    if (!playing) return
    const s = g.current
    const p = toLocal(e)
    for (let i = s.targets.length - 1; i >= 0; i--) {
      const tg = s.targets[i]
      const radius = currentRadius(tg)
      if (Math.hypot(p.x - tg.x, p.y - tg.y) <= radius + 6) {
        s.targets.splice(i, 1)
        if (tg.good) {
          s.combo++
          s.bestCombo = Math.max(s.bestCombo, s.combo)
          s.hits++
          const speedBonus = Math.round((tg.life / tg.maxLife) * 5)
          const pts = Math.round((15 + speedBonus) * multiplierFor(s.combo))
          s.score += pts
          s.floaters.add(`+${pts} ${tg.kind.label}`, tg.x, tg.y - 10, tg.kind.color, 20)
          sfx.collect()
        } else {
          s.score = Math.max(0, s.score - 20)
          s.combo = 0
          s.mistakes++
          s.flash = 0.3
          s.floaters.add(`-20 ${tg.kind.label}!`, tg.x, tg.y - 10, '#ff6b6b', 22)
          sfx.hit()
          shake()
        }
        return
      }
    }
  }

  return (
    <div className="relative">
      <canvas ref={canvasRef} onPointerDown={onPointerDown} className="cursor-pointer" />
      {phase === 'ready' && (
        <Overlay>
          <p className="text-2xl font-black text-gold sm:text-3xl">⚡ Dharma Reflex</p>
          <p className="max-w-md text-sm text-white/75">
            45-second blitz. Click virtues (<b>Seva, Kindness, Compassion, Truth, Gratitude, Meditation</b>) before they fade to build your combo. Never click vices — <b>Jealousy, Hatred, Gossip, Deceit, Arrogance</b> cost 20 points.
          </p>
          <button onClick={start} className="rounded-xl bg-gradient-to-r from-saffron to-gold px-5 py-2 font-bold text-cosmic">
            Start Blitz
          </button>
        </Overlay>
      )}
    </div>
  )
}

const currentRadius = (tg) => tg.r * (0.4 + 0.6 * Math.max(0, tg.life / tg.maxLife))

function draw(ctx, s, active) {
  if (!ctx) return
  const bg = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * 0.7)
  bg.addColorStop(0, '#2a1d63')
  bg.addColorStop(1, '#0b0a2a')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Mandala grid
  ctx.strokeStyle = 'rgba(255,209,102,0.06)'
  ctx.lineWidth = 1
  for (let r = 60; r < W; r += 60) {
    ctx.beginPath()
    ctx.arc(W / 2, H / 2, r + Math.sin(s.t + r) * 3, 0, Math.PI * 2)
    ctx.stroke()
  }

  for (const tg of s.targets) {
    const r = currentRadius(tg)
    const pop = Math.min(1, (s.t - tg.born) * 8)
    const rr = r * pop
    ctx.save()
    if (tg.good) {
      ctx.shadowColor = tg.kind.color
      ctx.shadowBlur = 22
    }
    ctx.fillStyle = tg.good ? 'rgba(255,255,255,0.1)' : tg.kind.color
    ctx.beginPath()
    if (tg.good) {
      ctx.arc(tg.x, tg.y, rr, 0, Math.PI * 2)
    } else {
      // spiky outline for vices
      const spikes = 10
      for (let i = 0; i <= spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2 + s.t
        const rad = i % 2 ? rr : rr * 0.78
        const px = tg.x + Math.cos(a) * rad
        const py = tg.y + Math.sin(a) * rad
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
      }
    }
    ctx.fill()
    ctx.restore()

    ctx.strokeStyle = tg.good ? tg.kind.color : '#ff4d6d'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(tg.x, tg.y, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (tg.life / tg.maxLife))
    ctx.stroke()

    label(ctx, tg.kind.emoji, tg.x, tg.y - rr * 0.18, { size: Math.max(14, rr * 0.75), shadow: null })
    label(ctx, tg.kind.label, tg.x, tg.y + rr * 0.55, { size: Math.max(10, rr * 0.3), color: tg.good ? '#fff7d6' : '#ffd6dc' })
  }

  s.floaters.draw(ctx)

  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255,40,60,${s.flash})`
    ctx.fillRect(0, 0, W, H)
  }

  if (active && s.combo >= 5) {
    label(ctx, `🔥 x${multiplierFor(s.combo)} COMBO`, W / 2, 30, { size: 22, color: '#ffd166' })
  }
}
