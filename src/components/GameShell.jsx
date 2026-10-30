import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Pause, Play, RotateCcw, Volume2, VolumeX, Trophy, Timer, Heart } from 'lucide-react'
import { DIFFICULTY_STYLE } from '../data/games'
import { addScore, getScores } from '../lib/storage'
import { fetchTop, isOnline, submitScore } from '../lib/leaderboard'
import { sfx } from '../lib/audio'
import ScoreTable from './ScoreTable'
import Overlay from './Overlay'
import ValuesFishing from '../games/ValuesFishing'
import MayaMaze from '../games/MayaMaze'
import DharmaReflex from '../games/DharmaReflex'
import CyberDharma from '../games/CyberDharma'

const COMPONENTS = { fishing: ValuesFishing, maze: MayaMaze, reflex: DharmaReflex, cyber: CyberDharma }

export default function GameShell({ game, player, muted, onToggleMute, onExit, onScoreSaved }) {
  const [runKey, setRunKey] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hud, setHud] = useState({ score: 0 })
  const [result, setResult] = useState(null)
  const [shaking, setShaking] = useState(false)
  const shakeTimer = useRef(null)
  const roundId = useRef(0)

  const Game = COMPONENTS[game.id]

  const restart = () => {
    sfx.click()
    roundId.current++
    setResult(null)
    setPaused(false)
    setHud({ score: 0 })
    setRunKey((k) => k + 1)
  }

  const onHud = useCallback((next) => setHud((prev) => ({ ...prev, ...next })), [])

  const onGameOver = useCallback(
    (score, note) => {
      const final = Math.max(0, Math.round(score))
      const entry = { name: player, score: final, difficulty: game.difficulty, note }
      // Always keep a local copy (personal bests, offline play); also post to the global board when configured.
      const { rank, id } = addScore(game.id, entry)
      sfx.gameOver()
      setResult({ score: final, note, rank, id, global: isOnline ? { status: 'saving' } : null })
      onScoreSaved()
      if (!isOnline) return
      const round = roundId.current
      submitScore(game.id, entry)
        .then(async ({ id: gid, rank: grank }) => {
          const top = await fetchTop(game.id, 5)
          if (round === roundId.current) setResult((r) => r && { ...r, global: { status: 'ready', id: gid, rank: grank, top } })
        })
        .catch(() => {
          if (round === roundId.current) setResult((r) => r && { ...r, global: { status: 'error' } })
        })
    },
    [game.id, game.difficulty, player, onScoreSaved],
  )

  const shake = useCallback(() => {
    setShaking(false)
    clearTimeout(shakeTimer.current)
    requestAnimationFrame(() => setShaking(true))
    shakeTimer.current = setTimeout(() => setShaking(false), 320)
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (result) return
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault()
        setPaused((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [result])

  // Auto-pause when the tab is hidden so timers don't run away.
  useEffect(() => {
    const onVis = () => document.hidden && !result && setPaused(true)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [result])

  const isPaused = paused || !!result

  return (
    <div className="mx-auto flex max-w-5xl flex-col px-4 py-4 sm:px-6 sm:py-6">
      <div className="glass rounded-[2rem] border-2 border-gold/30 p-3 shadow-2xl shadow-saffron/10 sm:p-4">
        {/* Top bar */}
        <div className="mb-3 flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={() => { sfx.click(); onExit() }}
            className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20"
          >
            <ArrowLeft size={16} /> <span className="hidden sm:inline">Back to Lobby</span><span className="sm:hidden">Lobby</span>
          </button>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-black text-gold sm:text-xl">
              {game.emoji} {game.title}
            </h2>
          </div>
          <span className={`hidden rounded-full border px-2.5 py-0.5 text-xs font-bold sm:inline ${DIFFICULTY_STYLE[game.difficulty]}`}>
            {game.difficulty}
          </span>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <Stat icon={<Trophy size={15} />} label="Score" value={hud.score ?? 0} accent />
          {hud.timer != null && <Stat icon={<Timer size={15} />} label="Time" value={`${Math.ceil(hud.timer)}s`} />}
          {hud.lives != null && <Stat icon={hud.livesLabel ? null : <Heart size={15} />} label={hud.livesLabel || 'Lives'} value={hud.lives} />}
          {hud.status && <Stat label={hud.statusLabel || 'Status'} value={hud.status} />}
          <div className="ml-auto flex gap-2">
            <IconBtn onClick={() => { sfx.click(); setPaused((p) => !p) }} label={paused ? 'Resume' : 'Pause'} disabled={!!result}>
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </IconBtn>
            <IconBtn onClick={restart} label="Restart">
              <RotateCcw size={18} />
            </IconBtn>
            <IconBtn onClick={onToggleMute} label={muted ? 'Unmute' : 'Mute'}>
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </IconBtn>
          </div>
        </div>

        {/* Playfield */}
        <div className={`relative overflow-hidden rounded-2xl border border-white/10 bg-black/40 ${shaking ? 'shake' : ''}`}>
          <Game
            key={runKey}
            paused={isPaused}
            onHud={onHud}
            onGameOver={onGameOver}
            shake={shake}
          />

          {paused && !result && (
            <Overlay>
              <p className="text-3xl font-black text-gold">Paused</p>
              <p className="max-w-sm text-center text-sm text-white/70">Take a breath. Press P / Esc or the button to resume.</p>
              <button onClick={() => setPaused(false)} className="rounded-xl bg-gradient-to-r from-saffron to-gold px-5 py-2 font-bold text-cosmic">
                Resume
              </button>
            </Overlay>
          )}

          {result && (
            <div className="fade-up fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-cosmic/90 p-4 text-center backdrop-blur-md">
              <p className="text-sm uppercase tracking-[0.3em] text-saffron">Round complete</p>
              <p className="text-glow text-5xl font-black text-gold">{result.score}</p>
              {result.note && <p className="text-sm text-white/70">{result.note}</p>}
              <ResultBoard result={result} player={player} gameId={game.id} />
              <div className="flex gap-2">
                <button onClick={restart} className="rounded-xl bg-gradient-to-r from-saffron to-gold px-5 py-2 font-bold text-cosmic">
                  Play Again
                </button>
                <button onClick={onExit} className="rounded-xl bg-white/10 px-5 py-2 font-semibold hover:bg-white/20">
                  Lobby
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Wisdom banner */}
        <div className="mt-3 rounded-2xl border border-gold/25 bg-gradient-to-r from-saffron/10 via-gold/10 to-lotus/10 px-4 py-3 text-center">
          <p className="text-sm italic leading-relaxed text-gold/95 sm:text-base">“{game.quote}”</p>
          <p className="mt-1 text-xs text-white/55">— {game.source}</p>
        </div>
      </div>
    </div>
  )
}

function Stat({ icon, label, value, accent }) {
  return (
    <div className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 ${accent ? 'bg-gold/15 text-gold' : 'bg-white/8 text-white/90'}`}>
      {icon}
      <span className="text-xs text-white/60">{label}</span>
      <b className="font-mono">{value}</b>
    </div>
  )
}

function IconBtn({ children, onClick, label, disabled }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      disabled={disabled}
      className="rounded-xl bg-white/10 p-2 transition hover:bg-white/20 disabled:opacity-40"
    >
      {children}
    </button>
  )
}

function ResultBoard({ result, player, gameId }) {
  const g = result.global
  if (g?.status === 'saving') {
    return <p className="text-sm text-white/70">Saving your score to the global leaderboard…</p>
  }
  const online = g?.status === 'ready'
  const rank = online ? g.rank : result.rank
  return (
    <>
      <p className="text-sm text-white/80">
        {online ? (
          <>You're <b className="text-gold">#{rank}</b> of all players worldwide, {player}!</>
        ) : rank ? (
          <>You placed <b className="text-gold">#{rank}</b> on this device's leaderboard, {player}!</>
        ) : (
          <>Well played, {player}. Keep practicing!</>
        )}
      </p>
      {g?.status === 'error' && (
        <p className="text-xs text-rose-200">Couldn't reach the global leaderboard; your score was saved on this device.</p>
      )}
      <div className="glass w-full max-w-md rounded-2xl p-3">
        <p className="mb-1 text-left text-xs uppercase tracking-wider text-white/50">{online ? 'Top players' : 'This device'}</p>
        <ScoreTable scores={online ? g.top : getScores(gameId)} highlightId={online ? g.id : result.id} limit={5} />
      </div>
    </>
  )
}
