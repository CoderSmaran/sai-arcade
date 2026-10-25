import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCanvas } from '../hooks/useCanvas'
import { useGameLoop } from '../hooks/useGameLoop'
import { useKeys } from '../hooks/useKeys'
import { sfx } from '../lib/audio'
import { createFloaters, hudPusher, label } from '../lib/draw'
import Overlay from '../components/Overlay'

const SIZE = 640
const STEP_TIME = 0.11

const COIN_MESSAGE =
  "Money and material wealth are merely passing worldly illusions (Maya). As the Bhagavad Gita (2.62) teaches: 'While contemplating the objects of the senses, a person develops attachment for them, and from such attachment lust develops...' Seek the Divine Lotus to find true, lasting happiness!"
const DUTY_LINE = '“Perform your obligatory duty, because action is indeed better than inaction.” — Bhagavad Gita 3.8'

const DIRS = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
}
const KEY_DIR = {
  ArrowUp: 'up', w: 'up',
  ArrowDown: 'down', s: 'down',
  ArrowLeft: 'left', a: 'left',
  ArrowRight: 'right', d: 'right',
}

/** Recursive-backtracker maze on an odd tile grid. 1 = floor, 0 = wall. */
function generate(cells) {
  const n = cells * 2 + 1
  const grid = Array.from({ length: n }, () => new Array(n).fill(0))
  const visited = Array.from({ length: cells }, () => new Array(cells).fill(false))
  const stack = [[0, 0]]
  visited[0][0] = true
  grid[1][1] = 1
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1]
    const options = Object.values(DIRS)
      .map(([dx, dy]) => [cx + dx, cy + dy, dx, dy])
      .filter(([x, y]) => x >= 0 && y >= 0 && x < cells && y < cells && !visited[y][x])
    if (!options.length) {
      stack.pop()
      continue
    }
    const [nx, ny, dx, dy] = options[Math.floor(Math.random() * options.length)]
    visited[ny][nx] = true
    grid[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = 1
    grid[ny * 2 + 1][nx * 2 + 1] = 1
    stack.push([nx, ny])
  }

  const goal = { x: Math.floor(cells / 2) * 2 + 1, y: Math.floor(cells / 2) * 2 + 1 }
  const start = { x: 1, y: 1 }

  // BFS to find the true path to the lotus
  const key = (x, y) => y * n + x
  const prev = new Map([[key(start.x, start.y), null]])
  const queue = [start]
  while (queue.length) {
    const p = queue.shift()
    if (p.x === goal.x && p.y === goal.y) break
    for (const [dx, dy] of Object.values(DIRS)) {
      const q = { x: p.x + dx, y: p.y + dy }
      if (grid[q.y][q.x] && !prev.has(key(q.x, q.y))) {
        prev.set(key(q.x, q.y), p)
        queue.push(q)
      }
    }
  }
  const onPath = new Set()
  for (let p = goal; p; p = prev.get(key(p.x, p.y))) onPath.add(key(p.x, p.y))

  // Tempting coins sit in dead-ends and side passages, away from the true path
  const deadEnds = []
  const side = []
  for (let y = 1; y < n; y += 2) {
    for (let x = 1; x < n; x += 2) {
      if (onPath.has(key(x, y))) continue
      const open = Object.values(DIRS).filter(([dx, dy]) => grid[y + dy][x + dx]).length
      ;(open === 1 ? deadEnds : side).push({ x, y })
    }
  }
  shuffle(deadEnds)
  shuffle(side)
  const coinCount = Math.min(deadEnds.length + side.length, 3 + cells - 5)
  const coins = [...deadEnds, ...side].slice(0, coinCount)

  return { grid, n, start, goal, coins, pathLen: onPath.size }
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
}

function newLevel(level) {
  const cells = Math.min(7 + (level - 1) * 2, 15)
  const maze = generate(cells)
  return {
    ...maze,
    level,
    px: maze.start.x,
    py: maze.start.y,
    rx: maze.start.x,
    ry: maze.start.y,
    moveCd: 0,
    elapsed: 0,
    chased: 0,
    coinsTotal: maze.coins.length,
    trail: [],
    t: 0,
    floaters: createFloaters(),
  }
}

export default function MayaMaze({ paused, onHud, onGameOver }) {
  const { canvasRef, ctxRef } = useCanvas(SIZE, SIZE)
  const [phase, setPhase] = useState('ready') // ready | play | levelDone
  const [toast, setToast] = useState(null)
  const [summary, setSummary] = useState(null)
  const g = useRef(newLevel(1))
  const total = useRef({ score: 0, coins: 0, levels: 0, ended: false })
  const padDir = useRef(null)
  const firstCoin = useRef(true)
  const toastTimer = useRef(null)
  const push = useMemo(() => hudPusher(onHud), [onHud])
  const playing = phase === 'play' && !paused

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  const tryMove = (dir) => {
    const s = g.current
    const [dx, dy] = DIRS[dir]
    const nx = s.px + dx
    const ny = s.py + dy
    if (!s.grid[ny]?.[nx]) return false
    s.trail.push({ x: s.px, y: s.py })
    if (s.trail.length > 40) s.trail.shift()
    s.px = nx
    s.py = ny
    s.moveCd = STEP_TIME
    checkTile(s)
    return true
  }

  const checkTile = (s) => {
    const i = s.coins.findIndex((c) => c.x === s.px && c.y === s.py)
    if (i !== -1) {
      s.coins.splice(i, 1)
      s.chased++
      total.current.coins++
      sfx.coin()
      s.floaters.add('Maya…  +0', (s.px + 0.5) * (SIZE / s.n), (s.py + 0.2) * (SIZE / s.n), '#c9c3e6', 16)
      setToast({ first: firstCoin.current, id: Date.now() })
      firstCoin.current = false
      clearTimeout(toastTimer.current)
      toastTimer.current = setTimeout(() => setToast(null), 7000)
    }
    if (s.px === s.goal.x && s.py === s.goal.y) completeLevel(s)
  }

  const completeLevel = (s) => {
    sfx.levelComplete()
    const base = 100 + (s.level - 1) * 25
    const par = s.pathLen * 0.45 + 4
    const timeBonus = Math.round(Math.max(0, par - s.elapsed) * 8)
    const clarity = (s.coinsTotal - s.chased) * 20
    const perfect = s.chased === 0 ? 50 : 0
    const levelScore = base + timeBonus + clarity + perfect
    total.current.score += levelScore
    total.current.levels = s.level
    setSummary({ level: s.level, base, timeBonus, clarity, perfect, levelScore, chased: s.chased, coinsTotal: s.coinsTotal, seconds: s.elapsed })
    setPhase('levelDone')
    push({ score: total.current.score })
  }

  const nextLevel = () => {
    sfx.click()
    g.current = newLevel(g.current.level + 1)
    setSummary(null)
    setPhase('play')
  }

  const finish = () => {
    if (total.current.ended) return
    total.current.ended = true
    const t = total.current
    onGameOver(t.score, `${t.levels} maze${t.levels === 1 ? '' : 's'} completed · ${t.coins} coin${t.coins === 1 ? '' : 's'} chased`)
  }

  const held = useKeys((k) => {
    const dir = KEY_DIR[k]
    if (dir && phase === 'play' && !paused) tryMove(dir)
  }, phase === 'play')

  useGameLoop((dt) => {
    const s = g.current
    s.t += dt
    if (playing) {
      s.elapsed += dt
      s.moveCd -= dt
      if (s.moveCd <= 0) {
        const keys = held.current
        const dir = padDir.current || Object.keys(KEY_DIR).map((k) => keys.has(k) && KEY_DIR[k]).find(Boolean)
        if (dir) tryMove(dir)
      }
      s.floaters.update(dt)
      push({ score: total.current.score, timer: s.elapsed, lives: s.chased, livesLabel: 'Coins chased', status: `Level ${s.level}`, statusLabel: 'Maze' })
    }
    const k = Math.min(1, dt * 18)
    s.rx += (s.px - s.rx) * k
    s.ry += (s.py - s.ry) * k
    draw(ctxRef.current, s)
  }, false)

  const pad = (dir) => ({
    onPointerDown: (e) => {
      e.preventDefault()
      if (phase === 'play' && !paused) {
        padDir.current = dir
        tryMove(dir)
      }
    },
    onPointerUp: () => (padDir.current = null),
    onPointerLeave: () => (padDir.current = null),
    onPointerCancel: () => (padDir.current = null),
  })

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-3">
      <div className="relative w-full max-w-[560px]">
        <canvas ref={canvasRef} className="rounded-xl" />

        {toast && (
          <div key={toast.id} className="fade-up absolute inset-x-2 bottom-2 z-10 rounded-xl border border-gold/40 bg-indigo-deep/90 p-3 text-left text-xs leading-relaxed text-white/90 shadow-xl backdrop-blur sm:text-sm">
            <button onClick={() => setToast(null)} className="float-right ml-2 text-white/60 hover:text-white" aria-label="Dismiss">✕</button>
            <p><span className="mr-1">🪙</span>{COIN_MESSAGE}</p>
            {toast.first && <p className="mt-2 italic text-gold/90">{DUTY_LINE}</p>}
          </div>
        )}

        {phase === 'ready' && (
          <Overlay>
            <p className="text-2xl font-black text-gold sm:text-3xl">🪷 The Maya Maze</p>
            <p className="max-w-sm text-sm text-white/75">
              Use Arrow keys / WASD or the D-pad to reach the glowing Divine Lotus at the heart of the maze. Gold coins glitter in the side paths… they add nothing to your true score.
            </p>
            <button onClick={() => { sfx.unlock(); setPhase('play') }} className="rounded-xl bg-gradient-to-r from-saffron to-gold px-5 py-2 font-bold text-cosmic">
              Begin the Journey
            </button>
          </Overlay>
        )}

        {phase === 'levelDone' && summary && (
          <Overlay>
            <p className="text-sm uppercase tracking-[0.3em] text-saffron">Maze {summary.level} complete</p>
            <p className="text-2xl font-black text-gold">You reached the Divine Lotus 🪷</p>
            <div className="glass w-full max-w-xs rounded-2xl p-3 text-left text-sm">
              <Row k="Journey" v={`+${summary.base}`} />
              <Row k={`Swiftness (${summary.seconds.toFixed(1)}s)`} v={`+${summary.timeBonus}`} />
              <Row k={`Clarity (${summary.coinsTotal - summary.chased}/${summary.coinsTotal} coins ignored)`} v={`+${summary.clarity}`} />
              {summary.perfect > 0 && <Row k="Perfect detachment" v={`+${summary.perfect}`} />}
              <div className="mt-2 border-t border-white/15 pt-2"><Row k="Maze total" v={summary.levelScore} bold /></div>
            </div>
            <p className="max-w-sm text-xs italic text-white/60">
              {summary.chased === 0 ? 'Unmoved by glitter — true clarity!' : 'Every detour for a coin was time away from the Lotus.'}
            </p>
            <div className="flex gap-2">
              <button onClick={nextLevel} className="rounded-xl bg-gradient-to-r from-saffron to-gold px-5 py-2 font-bold text-cosmic">Next Maze</button>
              <button onClick={finish} className="rounded-xl bg-white/10 px-5 py-2 font-semibold hover:bg-white/20">Finish Journey</button>
            </div>
          </Overlay>
        )}
      </div>

      <div className="flex w-full max-w-[560px] items-center justify-between gap-3">
        <div className="grid grid-cols-3 gap-1.5 select-none">
          <span />
          <PadBtn {...pad('up')} label="Up"><ChevronUp /></PadBtn>
          <span />
          <PadBtn {...pad('left')} label="Left"><ChevronLeft /></PadBtn>
          <PadBtn {...pad('down')} label="Down"><ChevronDown /></PadBtn>
          <PadBtn {...pad('right')} label="Right"><ChevronRight /></PadBtn>
        </div>
        {phase === 'play' && (
          <button onClick={finish} className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">
            Finish Journey
          </button>
        )}
      </div>
    </div>
  )
}

function Row({ k, v, bold }) {
  return (
    <div className={`flex justify-between gap-3 ${bold ? 'font-bold text-gold' : 'text-white/85'}`}>
      <span>{k}</span>
      <span className="font-mono">{v}</span>
    </div>
  )
}

function PadBtn({ children, label, ...handlers }) {
  return (
    <button aria-label={label} className="flex h-11 w-11 touch-none items-center justify-center rounded-xl bg-white/10 active:bg-gold/40" {...handlers}>
      {children}
    </button>
  )
}

function draw(ctx, s) {
  if (!ctx) return
  const ts = SIZE / s.n
  ctx.fillStyle = '#0d0b2b'
  ctx.fillRect(0, 0, SIZE, SIZE)

  // Floor and walls
  for (let y = 0; y < s.n; y++) {
    for (let x = 0; x < s.n; x++) {
      if (s.grid[y][x]) {
        ctx.fillStyle = (x + y) % 2 ? '#1b1650' : '#1e1957'
        ctx.fillRect(x * ts, y * ts, ts, ts)
      } else {
        ctx.fillStyle = '#3a2f7a'
        ctx.fillRect(x * ts, y * ts, ts, ts)
        ctx.fillStyle = 'rgba(255,209,102,0.12)'
        ctx.fillRect(x * ts, y * ts, ts, 2)
      }
    }
  }

  // Divine light radiating from the lotus
  const gx = (s.goal.x + 0.5) * ts
  const gy = (s.goal.y + 0.5) * ts
  const pulse = 0.5 + Math.sin(s.t * 2) * 0.15
  const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, ts * 4)
  glow.addColorStop(0, `rgba(255,209,102,${pulse})`)
  glow.addColorStop(1, 'rgba(255,209,102,0)')
  ctx.fillStyle = glow
  ctx.fillRect(gx - ts * 4, gy - ts * 4, ts * 8, ts * 8)
  label(ctx, '🪷', gx, gy + 1, { size: ts * 0.85 + Math.sin(s.t * 3) * 2, shadow: null })

  // Footsteps
  for (let i = 0; i < s.trail.length; i++) {
    const p = s.trail[i]
    ctx.fillStyle = `rgba(255,153,51,${(i / s.trail.length) * 0.25})`
    ctx.beginPath()
    ctx.arc((p.x + 0.5) * ts, (p.y + 0.5) * ts, ts * 0.12, 0, Math.PI * 2)
    ctx.fill()
  }

  // Spinning coins
  for (const c of s.coins) {
    const cx = (c.x + 0.5) * ts
    const cy = (c.y + 0.5) * ts
    const w = Math.abs(Math.cos(s.t * 3 + c.x)) * ts * 0.3 + 2
    ctx.save()
    ctx.shadowColor = '#ffd700'
    ctx.shadowBlur = 12
    ctx.fillStyle = '#ffcc33'
    ctx.beginPath()
    ctx.ellipse(cx, cy, w, ts * 0.3, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = '#b8860b'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.ellipse(cx, cy, Math.max(1, w - 3), ts * 0.22, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Player — a small glowing seeker
  const px = (s.rx + 0.5) * ts
  const py = (s.ry + 0.5) * ts
  ctx.save()
  ctx.shadowColor = '#ff9933'
  ctx.shadowBlur = 16
  ctx.fillStyle = '#ff9933'
  ctx.beginPath()
  ctx.arc(px, py, ts * 0.34, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = '#fff4e0'
  ctx.beginPath()
  ctx.arc(px, py - ts * 0.08, ts * 0.12, 0, Math.PI * 2)
  ctx.fill()

  s.floaters.draw(ctx)
}
