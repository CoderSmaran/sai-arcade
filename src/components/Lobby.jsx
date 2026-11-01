import { useMemo, useState } from 'react'
import { Trophy, User, Volume2, VolumeX, Sparkles } from 'lucide-react'
import { GAMES, DIFFICULTIES } from '../data/games'
import { getGlobalTotal } from '../lib/storage'
import { sfx } from '../lib/audio'
import { isOnline } from '../lib/leaderboard'
import GameCard from './GameCard'

export default function Lobby({ player, setPlayer, muted, onToggleMute, onPlay, onOpenBoard, scoreVersion }) {
  const [filter, setFilter] = useState('All')
  const [draft, setDraft] = useState(player)

  const total = useMemo(
    () => getGlobalTotal(GAMES.map((g) => g.id), player),
    // scoreVersion forces a recompute after a game saves a score
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player, scoreVersion],
  )

  const commitName = () => {
    const name = draft.trim().slice(0, 20) || 'Seeker'
    setDraft(name)
    setPlayer(name)
  }

  const visible = filter === 'All' ? GAMES : GAMES.filter((g) => g.difficulty === filter)

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="glass fade-up mb-8 rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-1 flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-saffron">
              <Sparkles size={14} /> Sathya · Dharma · Shanti · Prema · Ahimsa
            </p>
            <h1 className="text-glow text-3xl font-black tracking-tight text-gold sm:text-5xl">
              Sai Arcade: <span className="text-white">Play with Values</span>
            </h1>
            <blockquote className="mt-3 max-w-2xl border-l-2 border-gold/60 pl-3 text-sm italic leading-relaxed text-gold/90">
              “You have a right to your actions alone, but never to their fruits. Let not the fruits of action be your motive, nor let yourself be attached to inaction.”
              <span className="mt-1 block not-italic text-white/55">— Bhagavad Gita 2.47</span>
            </blockquote>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="glass flex items-center gap-2 rounded-2xl px-3 py-2">
              <User size={18} className="text-saffron" />
              <span className="sr-only">Player name</span>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitName}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                maxLength={20}
                placeholder="Your name"
                className="w-32 bg-transparent text-white placeholder-white/40 outline-none sm:w-40"
              />
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-2 font-bold text-gold">
              <Trophy size={18} /> {total.toLocaleString()}
              <span className="text-xs font-normal text-gold/70">total</span>
            </div>
            <button
              onClick={() => { sfx.click(); onOpenBoard() }}
              className="rounded-2xl bg-gradient-to-r from-saffron to-gold px-4 py-2 font-bold text-cosmic shadow-lg shadow-saffron/30 transition hover:scale-105"
            >
              Leaderboard
            </button>
            <button
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="glass rounded-2xl p-2.5 transition hover:bg-white/15"
            >
              {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
          </div>
        </div>
      </header>

      <div className="mb-6 flex flex-wrap gap-2">
        {['All', ...DIFFICULTIES].map((d) => (
          <button
            key={d}
            onClick={() => setFilter(d)}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
              filter === d
                ? 'border-gold bg-gold text-cosmic'
                : 'border-white/20 bg-white/5 text-white/80 hover:bg-white/10'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {visible.map((g, i) => (
          <GameCard key={g.id} game={g} player={player} index={i} scoreVersion={scoreVersion} onPlay={() => { sfx.unlock(); sfx.click(); onPlay(g.id) }} />
        ))}
      </div>

      <footer className="mt-10 text-center text-sm text-white/40">
        “Love all, serve all.” — {isOnline ? 'scores are shared on the global leaderboard.' : 'scores are saved on this device.'}
      </footer>
    </div>
  )
}
