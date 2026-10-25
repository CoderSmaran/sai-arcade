import { useEffect, useState } from 'react'
import { X, Trash2, Trophy } from 'lucide-react'
import { GAMES } from '../data/games'
import { getScores, resetScores } from '../lib/storage'
import ScoreTable from './ScoreTable'

export default function LeaderboardModal({ onClose, onReset }) {
  const [tab, setTab] = useState(GAMES[0].id)
  const [confirm, setConfirm] = useState(false)
  const [, force] = useState(0)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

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
        aria-label="Global leaderboard"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-2xl font-black text-gold">
            <Trophy /> Global Leaderboard
          </h2>
          <button onClick={onClose} className="rounded-xl p-2 hover:bg-white/10" aria-label="Close">
            <X />
          </button>
        </div>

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

        <ScoreTable scores={getScores(tab)} />

        <div className="mt-6 flex justify-end">
          {confirm ? (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-white/70">Erase all scores for every game?</span>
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
          )}
        </div>
      </div>
    </div>
  )
}
