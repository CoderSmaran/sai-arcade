export default function ScoreTable({ scores, highlightId, limit = 10 }) {
  if (!scores.length) {
    return <p className="py-6 text-center text-sm text-white/50">No scores yet — be the first to play!</p>
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-white/50">
          <tr>
            <th className="py-2 pr-2">#</th>
            <th className="py-2 pr-2">Player</th>
            <th className="py-2 pr-2 text-right">Score</th>
            <th className="hidden py-2 pr-2 sm:table-cell">Difficulty</th>
            <th className="py-2 text-right">Date</th>
          </tr>
        </thead>
        <tbody>
          {scores.slice(0, limit).map((s, i) => (
            <tr
              key={s.id || i}
              className={`border-t border-white/10 ${s.id === highlightId ? 'bg-gold/15 text-gold' : 'text-white/85'}`}
            >
              <td className="py-2 pr-2 font-bold">{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
              <td className="max-w-[8rem] truncate py-2 pr-2">{s.name}</td>
              <td className="py-2 pr-2 text-right font-mono font-bold">{s.score}</td>
              <td className="hidden py-2 pr-2 sm:table-cell">{s.difficulty}</td>
              <td className="py-2 text-right text-xs text-white/60">{new Date(s.date).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
