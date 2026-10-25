import { Play, Trophy } from 'lucide-react'
import { DIFFICULTY_STYLE } from '../data/games'
import { getPersonalBest } from '../lib/storage'

export default function GameCard({ game, player, index, onPlay }) {
  const best = getPersonalBest(game.id, player)
  return (
    <article
      className="glass fade-up group flex flex-col overflow-hidden rounded-3xl transition hover:-translate-y-1 hover:border-gold/50"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className={`relative flex h-32 items-center justify-center bg-gradient-to-br ${game.accent}`}>
        <span className="text-6xl drop-shadow-lg transition group-hover:scale-110">{game.emoji}</span>
        <span className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-xs font-bold ${DIFFICULTY_STYLE[game.difficulty]}`}>
          {game.difficulty}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h2 className="text-xl font-extrabold text-white">{game.title}</h2>
          {game.subtitle && <p className="text-sm text-saffron">{game.subtitle}</p>}
        </div>
        <p className="text-sm leading-relaxed text-white/75">{game.description}</p>
        <blockquote className="mt-auto border-l-2 border-gold/60 pl-3 text-xs italic leading-relaxed text-gold/90">
          “{game.quote}”
          <span className="mt-1 block not-italic text-white/50">— {game.source}</span>
        </blockquote>
        <div className="flex items-center justify-between pt-2">
          <span className="flex items-center gap-1.5 text-sm text-white/70">
            <Trophy size={15} className="text-gold" /> Best: <b className="text-white">{best}</b>
          </span>
          <button
            onClick={onPlay}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-saffron to-gold px-4 py-2 text-sm font-bold text-cosmic shadow-md shadow-saffron/30 transition hover:scale-105"
          >
            <Play size={16} fill="currentColor" /> Play
          </button>
        </div>
      </div>
    </article>
  )
}
