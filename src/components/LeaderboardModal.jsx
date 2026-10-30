import { useEffect, useState } from 'react'
import { X, Trash2, Trophy, Globe, Smartphone, RefreshCw } from 'lucide-react'
import { GAMES } from '../data/games'
import { getScores, resetScores } from '../lib/storage'
import { fetchTop, isOnline } from '../lib/leaderboard'
import ScoreTable from './ScoreTable'

export default function LeaderboardModal({ onClose, onReset }) {
  const [tab, setTab] = useState(GAMES[0].id)
  const [scope, setScope] = useState(isOnline ? 'global' : 'local')
  const [confirm, setConfirm] = useState(false)
  const [, force] = useState(0)
  const [remote, setRemote] = useState({ status: 'idle', scores: [] })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (scope !== 'global') return
    let cancelled = false
    setRemote({ status: 'loading', scores: [] })
    fetchTop(tab, 10)
      .then((scores) => !cancelled && setRemote({ status: 'ready', scores }))
      .catch(() => !cancelled && setRemote({ status: 'error', scores: [] }))
    return () => {
      cancelled = true
    }
  }, [tab, scope, reloadKey])

  const doReset = () => {
    resetScores()
    setConfirm(false)
    force((n) => n + 1)
    onReset()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass fade-up max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-indigo-deep/80 p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Leaderboard"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-2xl font-black text-gold">
            <Trophy /> Leaderboard
          </h2>
          <button onClick={onClose} className="rounded-xl p-2 hover:bg-white/10" aria-label="Close">
            <X />
          </button>
        </div>

        {isOnline && (
          <div className="mb-4 inline-flex rounded-full bg-white/5 p-1 text-sm">
            <ScopeBtn active={scope === 'global'} onClick={() => setScope('global')}><Globe size={15} /> All players</ScopeBtn>
            <ScopeBtn active={scope === 'local'} onClick={() => setScope('local')}><Smartphone size={15} /> This device</ScopeBtn>
          </div>
        )}

        <div className="mb-4 flex flex-wrap gap-2">
          {GAMES.map((g) => (
            <button
              key={g.id}
              onClick={() => setTab(g.id)}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                tab === g.id ? 'bg-gold text-cosmic' : 'bg-white/5 text-white/80 hover:bg-white/10'
              }`}
            >
              {g.emoji} {g.title}
            </button>
          ))}
        </div>

        {scope === 'global' ? (
          remote.status === 'loading' ? (
            <p className="py-6 text-center text-sm text-white/60">Loading scores from all players…</p>
          ) : remote.status === 'error' ? (
            <div className="py-6 text-center text-sm text-rose-200">
              Couldn't reach the online leaderboard.
              <button onClick={() => setReloadKey((k) => k + 1)} className="ml-2 inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-white hover:bg-white/20">
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          ) : (
            <ScoreTable scores={remote.scores} />
          )
        ) : (
          <ScoreTable scores={getScores(tab)} />
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-white/45">
            {isOnline
              ? scope === 'global' ? 'Top 10 across everyone who has played.' : 'Scores saved in this browser only.'
              : 'Scores are saved in this browser only.'}
          </p>
          {scope === 'local' &&
            (confirm ? (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-white/70">Erase this device's scores?</span>
                <button onClick={doReset} className="rounded-xl bg-rose-500 px-3 py-1.5 font-bold text-white">Yes, reset</button>
                <button onClick={() => setConfirm(false)} className="rounded-xl bg-white/10 px-3 py-1.5">Cancel</button>
              </div>
            ) : (
              <button
                onClick={() => setConfirm(true)}
                className="flex items-center gap-1.5 rounded-xl border border-rose-400/40 px-3 py-1.5 text-sm text-rose-200 hover:bg-rose-500/20"
              >
                <Trash2 size={15} /> Reset Scores
              </button>
            ))}
        </div>
      </div>
    </div>
  )
}

function ScopeBtn({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition ${active ? 'bg-gold text-cosmic' : 'text-white/75 hover:text-white'}`}
    >
      {children}
    </button>
  )
}
