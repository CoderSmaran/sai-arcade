import { useMemo, useRef, useState } from 'react'
import { useCanvas } from '../hooks/useCanvas'
import { useGameLoop } from '../hooks/useGameLoop'
import { useKeys } from '../hooks/useKeys'
import { sfx } from '../lib/audio'
import { clamp, createFloaters, hudPusher, label, pick, rand, roundRect } from '../lib/draw'
import Overlay from '../components/Overlay'

const W = 960
const H = 600
const CX = W / 2
const CY = H / 2 + 10

const TOOLS = [
  { id: 1, name: 'Patch', done: 'Patched', full: 'Patch Vulnerability', color: '#4ee6c8', cooldown: 0.6, counters: 'Zero-Days' },
  { id: 2, name: 'Firewall', done: 'Firewalled', full: 'Firewall Block', color: '#ff9933', cooldown: 0.8, counters: 'DDoS swarms' },
  { id: 3, name: 'Verify', done: 'Verified', full: 'Encrypt / Verify Truth', color: '#7aa2ff', cooldown: 0.3, counters: 'Phishing' },
  { id: 4, name: 'Quarantine', done: 'Quarantined', full: 'Quarantine Bad Action', color: '#ff6b9d', cooldown: 0.45, counters: 'Malware & Bullying' },
]

const THREATS = {
  phishing: { name: 'Phishing', vice: 'Deception', emoji: '🎣', color: '#ff9f43', tool: 3, points: 20, damage: 10, r: 17, fromWave: 1 },
  bully: { name: 'Cyberbully', vice: 'Toxicity', emoji: '💬', color: '#e74c3c', tool: 4, points: 20, damage: 10, r: 17, fromWave: 1 },
  malware: { name: 'Malware', vice: 'Corrupt Intent', emoji: '🦠', color: '#d63384', tool: 4, points: 25, damage: 14, r: 17, fromWave: 2 },
  ddos: { name: 'DDoS Swarm', vice: 'Desire / Anger', emoji: '🌪️', color: '#ff7043', tool: 2, points: 40, damage: 20, r: 28, fromWave: 3 },
  zeroday: { name: 'Zero-Day', vice: 'Complacency', emoji: '🕳️', color: '#c0392b', tool: 1, points: 30, damage: 15, r: 22, fromWave: 3 },
}
const LEGIT = [
  { name: 'Knowledge Sharing', emoji: '📚' },
  { name: 'Encrypted Seva', emoji: '🔐' },
  { name: 'Authentic Comms', emoji: '🤝' },
]

const NODE_NAMES = ['Family', 'School', 'Friends', 'Satsang', 'Work', 'Self', 'Elders', 'Community']
const NODES = NODE_NAMES.map((name, i) => {
  const a = (i / NODE_NAMES.length) * Math.PI * 2 - Math.PI / 2
  return { name, x: CX + Math.cos(a) * 320, y: CY + Math.sin(a) * 200, hit: 0 }
})

const REFLECTIONS = [
  'Elevate yourself through the power of your mind, and do not degrade yourself. (Gita 6.5)',
  'For one who has conquered the mind, the mind is the best of friends. (Gita 6.6)',
  'Verify before you trust; pause before you post. Truth is the strongest encryption.',
  'Anger and desire overwhelm like a flood of packets — a calm mind is the best firewall.',
  'Complacency is an unpatched door. Keep practicing, keep improving.',
]

const comboMult = (c) => Math.min(2.5, 1 + Math.floor(c / 4) * 0.25)

function waveConfig(n) {
  return {
    count: 8 + n * 4,
    interval: Math.max(0.32, 1.35 - n * 0.1),
    speed: 55 + n * 9,
    threatRatio: Math.min(0.78, 0.58 + n * 0.03),
    zeroDayTime: Math.max(3.5, 7.5 - n * 0.4),
  }
}

function newState() {
  NODES.forEach((n) => (n.hit = 0))
  return {
    t: 0,
    wave: 1,
    cfg: waveConfig(1),
    spawned: 0,
    spawnCd: 1,
    packets: [],
    integrity: 100,
    score: 0,
    combo: 0,
    neutralized: 0,
    cooldowns: [0, 0, 0, 0],
    pointer: { x: -100, y: -100 },
    flash: 0,
    floaters: createFloaters(),
    ended: false,
  }
}

function spawnPacket(s) {
  const { cfg, wave } = s
  const threat = Math.random() < cfg.threatRatio
  const nodeIdx = Math.floor(Math.random() * NODES.length)
  const node = NODES[nodeIdx]
  if (threat) {
    const pool = Object.entries(THREATS).filter(([, d]) => d.fromWave <= wave)
    const [type, def] = pick(pool)
    if (type === 'zeroday') {
      return { type, def, threat: true, x: node.x, y: node.y, node: nodeIdx, timer: cfg.zeroDayTime, maxTimer: cfg.zeroDayTime, id: Math.random() }
    }
    return travelling(s, type, def, true, node)
  }
  return travelling(s, 'legit', { ...pick(LEGIT), color: '#4ee6c8', r: 16 }, false, node)
}

function travelling(s, type, def, threat, node) {
  // enter from the screen edge beyond the target node
  const a = Math.atan2(node.y - CY, node.x - CX) + rand(-0.25, 0.25)
  const start = { x: CX + Math.cos(a) * 700, y: CY + Math.sin(a) * 520 }
  start.x = clamp(start.x, -30, W + 30)
  start.y = clamp(start.y, -30, H + 30)
  const speed = s.cfg.speed * (type === 'ddos' ? 0.8 : type === 'legit' ? 0.9 : 1) * rand(0.85, 1.2)
  return { type, def, threat, path: [start, node, { x: CX, y: CY }], seg: 0, segT: 0, x: start.x, y: start.y, speed, id: Math.random() }
}

export default function CyberDharma({ paused, onHud, onGameOver, shake }) {
  const { canvasRef, ctxRef, toLocal } = useCanvas(W, H)
  const [phase, setPhase] = useState('ready') // ready | play | intermission
  const [tool, setTool] = useState(3)
  const [cooldownView, setCooldownView] = useState([0, 0, 0, 0])
  const [intermission, setIntermission] = useState(null)
  const g = useRef(newState())
  const toolRef = useRef(3)
  const push = useMemo(() => hudPusher(onHud), [onHud])
  const playing = phase === 'play' && !paused
  const lastCdKey = useRef('')

  const selectTool = (id) => {
    toolRef.current = id
    setTool(id)
  }

  const apply = (toolId, pk) => {
    const s = g.current
    const ti = toolId - 1
    if (s.cooldowns[ti] > 0) {
      s.floaters.add('cooling down…', pk.x, pk.y - 26, '#a0a0c0', 13)
      return
    }
    s.cooldowns[ti] = TOOLS[ti].cooldown
    if (!pk.threat) {
      s.packets = s.packets.filter((p) => p !== pk)
      s.score = Math.max(0, s.score - 15)
      s.integrity -= 5
      s.combo = 0
      s.flash = 0.25
      s.floaters.add(`-15 Blocked ${pk.def.name}!`, pk.x, pk.y - 24, '#ff6b6b', 16)
      sfx.hit()
      shake()
      return
    }
    if (pk.def.tool === toolId) {
      s.packets = s.packets.filter((p) => p !== pk)
      s.combo++
      s.neutralized++
      const pts = Math.round(pk.def.points * comboMult(s.combo))
      s.score += pts
      s.floaters.add(`+${pts} ${TOOLS[ti].done} ${pk.def.vice}`, pk.x, pk.y - 24, TOOLS[ti].color, 16)
      sfx.zap()
    } else {
      s.score = Math.max(0, s.score - 5)
      s.combo = 0
      s.floaters.add(`Wrong tool! Needs ${TOOLS[pk.def.tool - 1].name}`, pk.x, pk.y - 24, '#ffb3b3', 14)
      sfx.hit()
    }
  }

  useKeys((k) => {
    const n = Number(k)
    if (n >= 1 && n <= 4) {
      selectTool(n)
      if (!playing) return
      const pk = nearest(g.current, g.current.pointer)
      if (pk) apply(n, pk)
    }
  }, phase === 'play')

  const start = () => {
    sfx.unlock()
    g.current = newState()
    setPhase('play')
  }

  const nextWave = () => {
    const s = g.current
    s.wave++
    s.cfg = waveConfig(s.wave)
    s.spawned = 0
    s.spawnCd = 1
    setIntermission(null)
    setPhase('play')
    sfx.click()
  }

  useGameLoop((dt) => {
    const s = g.current
    s.t += dt
    if (playing) update(s, dt)
    draw(ctxRef.current, s, toolRef.current, phase === 'play')
  }, false)

  function update(s, dt) {
    s.flash = Math.max(0, s.flash - dt)
    for (let i = 0; i < 4; i++) s.cooldowns[i] = Math.max(0, s.cooldowns[i] - dt)
    for (const n of NODES) n.hit = Math.max(0, n.hit - dt)

    // Spawning
    s.spawnCd -= dt
    if (s.spawned < s.cfg.count && s.spawnCd <= 0) {
      s.spawnCd = s.cfg.interval * rand(0.6, 1.3)
      s.packets.push(spawnPacket(s))
      s.spawned++
    }

    // Movement / arrival
    const arrived = []
    for (const pk of s.packets) {
      if (pk.type === 'zeroday') {
        pk.timer -= dt
        if (pk.timer <= 0) arrived.push(pk)
        continue
      }
      const a = pk.path[pk.seg]
      const b = pk.path[pk.seg + 1]
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
      pk.segT += (pk.speed * dt) / len
      if (pk.segT >= 1) {
        if (pk.seg === 0 && pk.threat) b.hit = 0.4
        pk.seg++
        pk.segT = 0
        if (pk.seg >= pk.path.length - 1) {
          arrived.push(pk)
          continue
        }
      }
      const p0 = pk.path[pk.seg]
      const p1 = pk.path[pk.seg + 1]
      pk.x = p0.x + (p1.x - p0.x) * pk.segT
      pk.y = p0.y + (p1.y - p0.y) * pk.segT
    }
    for (const pk of arrived) {
      s.packets = s.packets.filter((p) => p !== pk)
      if (pk.threat) {
        s.integrity -= pk.def.damage
        s.combo = 0
        s.flash = 0.35
        s.floaters.add(`-${pk.def.damage}% ${pk.def.vice} breached!`, pk.x, pk.y - 30, '#ff6b6b', 16)
        sfx.hit()
        shake()
      } else {
        s.score += 10
        s.integrity = Math.min(100, s.integrity + 1)
        s.floaters.add(`+10 ${pk.def.name}`, CX, CY - 60, '#4ee6c8', 14)
        sfx.collect()
      }
    }

    s.integrity = Math.max(0, s.integrity)
    s.floaters.update(dt)

    push({ score: s.score, lives: `${Math.round(s.integrity)}%`, livesLabel: 'Dharma Shield', status: `${s.wave}`, statusLabel: 'Wave' })
    const cdKey = s.cooldowns.map((c) => Math.ceil(c * 10)).join(',')
    if (cdKey !== lastCdKey.current) {
      lastCdKey.current = cdKey
      setCooldownView(s.cooldowns.map((c, i) => c / TOOLS[i].cooldown))
    }

    if (s.integrity <= 0 && !s.ended) {
      s.ended = true
      setPhase('over')
      onGameOver(s.score, `Reached wave ${s.wave} · ${s.neutralized} threats neutralized`)
      return
    }

    if (s.spawned >= s.cfg.count && s.packets.length === 0) {
      const bonus = Math.round(s.integrity * 2 + s.wave * 50)
      s.score += bonus
      s.integrity = Math.min(100, s.integrity + 10)
      sfx.levelComplete()
      setIntermission({ wave: s.wave, bonus, reflection: REFLECTIONS[(s.wave - 1) % REFLECTIONS.length], integrity: s.integrity })
      setPhase('intermission')
      push({ score: s.score, lives: `${Math.round(s.integrity)}%` })
    }
  }

  const onPointerMove = (e) => {
    g.current.pointer = toLocal(e)
  }
  const onPointerDown = (e) => {
    if (!playing) return
    const p = toLocal(e)
    g.current.pointer = p
    const pk = nearest(g.current, p)
    if (pk) apply(toolRef.current, pk)
  }

  return (
    <div>
      <div className="relative">
        <canvas ref={canvasRef} onPointerMove={onPointerMove} onPointerDown={onPointerDown} className="cursor-crosshair" />

        {phase === 'ready' && (
          <Overlay>
            <p className="text-2xl font-black text-gold sm:text-3xl">🛡️ Cyber Dharma</p>
            <p className="max-w-lg text-sm text-white/75">
              Threats travel through the community nodes toward the <b>Dharma Core</b>. Select the right tool (toolbar or keys <b>1–4</b>) and click the threat — or hover a threat and press its number for speed. Let teal <b>legitimate traffic</b> pass untouched.
            </p>
            <Legend />
            <button onClick={start} className="rounded-xl bg-gradient-to-r from-saffron to-gold px-5 py-2 font-bold text-cosmic">
              Defend the Network
            </button>
          </Overlay>
        )}

        {phase === 'intermission' && intermission && (
          <Overlay>
            <p className="text-sm uppercase tracking-[0.3em] text-saffron">Wave {intermission.wave} secured</p>
            <p className="text-2xl font-black text-gold">+{intermission.bonus} integrity bonus</p>
            <p className="max-w-md text-sm italic text-white/80">“{intermission.reflection}”</p>
            <p className="text-xs text-white/60">Dharma Shield restored to {Math.round(intermission.integrity)}% · next wave is faster and fiercer.</p>
            <button onClick={nextWave} className="rounded-xl bg-gradient-to-r from-saffron to-gold px-5 py-2 font-bold text-cosmic">
              Start Wave {intermission.wave + 1}
            </button>
          </Overlay>
        )}
      </div>

      {/* Toolbar */}
      <div className="grid grid-cols-2 gap-2 border-t border-white/10 bg-black/30 p-2 sm:grid-cols-4">
        {TOOLS.map((t, i) => (
          <button
            key={t.id}
            onClick={() => { sfx.click(); selectTool(t.id) }}
            className={`relative overflow-hidden rounded-xl border px-2 py-2 text-left transition ${
              tool === t.id ? 'border-white/70 bg-white/15' : 'border-white/10 bg-white/5 hover:bg-white/10'
            }`}
            style={{ boxShadow: tool === t.id ? `0 0 18px ${t.color}66` : undefined }}
          >
            <div className="absolute inset-y-0 left-0 bg-white/15" style={{ width: `${cooldownView[i] * 100}%` }} />
            <div className="relative flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-sm font-black text-cosmic" style={{ background: t.color }}>
                {t.id}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold">{t.full}</span>
                <span className="block truncate text-[11px] text-white/55">vs {t.counters}</span>
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

function Legend() {
  return (
    <div className="grid max-w-lg grid-cols-1 gap-1 text-left text-xs text-white/80 sm:grid-cols-2">
      {Object.values(THREATS).map((d) => (
        <div key={d.name} className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1">
          <span>{d.emoji}</span>
          <span className="flex-1">{d.name} <span className="text-white/50">({d.vice})</span></span>
          <b style={{ color: TOOLS[d.tool - 1].color }}>{d.tool}</b>
        </div>
      ))}
      <div className="flex items-center gap-2 rounded-lg bg-teal-glow/10 px-2 py-1 sm:col-span-2">
        <span>📚🔐🤝</span>
        <span className="flex-1">Knowledge Sharing, Encrypted Seva, Authentic Communication</span>
        <b className="text-teal-glow">let pass</b>
      </div>
    </div>
  )
}

function draw(ctx, s, toolId, active) {
  if (!ctx) return
  ctx.fillStyle = '#070720'
  ctx.fillRect(0, 0, W, H)

  // Circuit grid
  ctx.strokeStyle = 'rgba(78,230,200,0.06)'
  ctx.lineWidth = 1
  for (let x = 0; x < W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke()
  }
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
  }

  // Links with flowing pulses
  for (const n of NODES) {
    ctx.strokeStyle = n.hit > 0 ? 'rgba(255,107,107,0.6)' : 'rgba(78,230,200,0.25)'
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(CX, CY); ctx.stroke()
    const f = (s.t * 0.4 + n.x * 0.001) % 1
    ctx.fillStyle = 'rgba(78,230,200,0.6)'
    ctx.beginPath()
    ctx.arc(n.x + (CX - n.x) * f, n.y + (CY - n.y) * f, 2.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Nodes
  for (const n of NODES) {
    ctx.save()
    ctx.translate(n.x, n.y)
    ctx.fillStyle = n.hit > 0 ? '#5a1f2e' : '#14244a'
    ctx.strokeStyle = n.hit > 0 ? '#ff6b6b' : '#4ee6c8'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    label(ctx, n.name, n.x, n.y + 38, { size: 12, color: '#a8f5e6' })
  }

  // Dharma Core with shield ring
  const integ = s.integrity / 100
  const shieldColor = integ > 0.6 ? '#4ee6c8' : integ > 0.3 ? '#ffd166' : '#ff6b6b'
  ctx.save()
  ctx.shadowColor = shieldColor
  ctx.shadowBlur = 25
  ctx.strokeStyle = shieldColor
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(CX, CY, 58, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * integ)
  ctx.stroke()
  ctx.restore()
  ctx.fillStyle = '#1a1446'
  ctx.beginPath(); ctx.arc(CX, CY, 46, 0, Math.PI * 2); ctx.fill()
  label(ctx, '🪷', CX, CY - 8, { size: 34, shadow: null })
  label(ctx, 'Dharma Core', CX, CY + 24, { size: 11, color: '#ffd166' })

  // Packets
  const hoverPk = active ? nearest(s, s.pointer) : null
  for (const pk of s.packets) {
    const r = pk.def.r
    ctx.save()
    if (pk.type === 'ddos') {
      for (let i = 0; i < 6; i++) {
        const a = s.t * 3 + (i / 6) * Math.PI * 2
        ctx.fillStyle = pk.def.color
        ctx.beginPath()
        ctx.arc(pk.x + Math.cos(a) * 18, pk.y + Math.sin(a) * 18, 7, 0, Math.PI * 2)
        ctx.fill()
      }
    } else if (pk.type === 'zeroday') {
      const k = pk.timer / pk.maxTimer
      ctx.strokeStyle = '#ff4d4d'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(pk.x, pk.y, r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k)
      ctx.stroke()
      ctx.fillStyle = `rgba(192,57,43,${0.5 + Math.sin(s.t * 10) * 0.3})`
      ctx.beginPath(); ctx.arc(pk.x, pk.y, r, 0, Math.PI * 2); ctx.fill()
    } else {
      ctx.shadowColor = pk.def.color
      ctx.shadowBlur = pk.threat ? 10 : 16
      ctx.fillStyle = pk.threat ? pk.def.color : 'rgba(78,230,200,0.85)'
      if (pk.threat) {
        ctx.beginPath(); ctx.arc(pk.x, pk.y, r, 0, Math.PI * 2); ctx.fill()
      } else {
        roundRect(ctx, pk.x - r, pk.y - r * 0.75, r * 2, r * 1.5, 6)
        ctx.fill()
      }
    }
    ctx.restore()
    label(ctx, pk.def.emoji, pk.x, pk.y, { size: pk.type === 'ddos' ? 20 : 16, shadow: null })
    label(ctx, pk.def.name, pk.x, pk.y + r + 11, { size: 10, color: pk.threat ? '#ffd1c4' : '#b8fff0' })

    if (pk === hoverPk) {
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 1.5
      ctx.setLineDash([4, 4])
      ctx.beginPath(); ctx.arc(pk.x, pk.y, r + 10, 0, Math.PI * 2); ctx.stroke()
      ctx.setLineDash([])
    }
  }

  // Cursor reticle tinted with the selected tool
  if (active && s.pointer.x > 0) {
    const t = TOOLS[toolId - 1]
    ctx.strokeStyle = t.color
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(s.pointer.x, s.pointer.y, 14, 0, Math.PI * 2); ctx.stroke()
    label(ctx, `${t.id}`, s.pointer.x + 20, s.pointer.y - 16, { size: 12, color: t.color })
  }

  // Integrity bar
  roundRect(ctx, 16, 14, 220, 14, 7)
  ctx.fillStyle = 'rgba(255,255,255,0.1)'
  ctx.fill()
  roundRect(ctx, 16, 14, Math.max(14, 220 * integ), 14, 7)
  ctx.fillStyle = shieldColor
  ctx.fill()
  label(ctx, `Dharma Shield ${Math.round(s.integrity)}%`, 16, 40, { size: 12, align: 'left', color: '#e8e6ff' })
  label(ctx, `Wave ${s.wave} · ${Math.max(0, s.cfg.count - s.spawned) + s.packets.length} packets left`, W - 16, 21, { size: 12, align: 'right', color: '#e8e6ff' })
  if (s.combo >= 4) label(ctx, `Combo x${comboMult(s.combo)}`, W - 16, 42, { size: 13, align: 'right', color: '#ffd166' })

  s.floaters.draw(ctx)

  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255,40,60,${s.flash * 0.6})`
    ctx.fillRect(0, 0, W, H)
  }
}

function nearest(s, p) {
  let best = null
  let bestD = Infinity
  for (const pk of s.packets) {
    const d = Math.hypot(pk.x - p.x, pk.y - p.y)
    if (d < pk.def.r + 12 && d < bestD) {
      best = pk
      bestD = d
    }
  }
  return best
}
