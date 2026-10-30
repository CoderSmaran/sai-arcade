// Global leaderboard backed by Supabase's REST API (PostgREST).
// Without VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY the app uses the per-device board only.
const URL_BASE = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isOnline = Boolean(URL_BASE && KEY)

const endpoint = `${URL_BASE}/rest/v1/scores`
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }

const toEntry = (row) => ({
  id: `g${row.id}`,
  name: row.name,
  score: row.score,
  difficulty: row.difficulty,
  note: row.note,
  date: row.created_at,
})

async function request(url, init) {
  const res = await fetch(url, { ...init, headers: { ...headers, ...init?.headers } })
  if (!res.ok) throw new Error(`Leaderboard request failed (${res.status})`)
  return res
}

export async function fetchTop(gameId, limit = 10) {
  const q = new URLSearchParams({
    select: 'id,name,score,difficulty,note,created_at',
    game_id: `eq.${gameId}`,
    order: 'score.desc,created_at.asc',
    limit: String(limit),
  })
  const res = await request(`${endpoint}?${q}`)
  return (await res.json()).map(toEntry)
}

/** Saves a score and returns { id, rank } where rank is 1-based across all players. */
export async function submitScore(gameId, { name, score, difficulty, note }) {
  const res = await request(endpoint, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ game_id: gameId, name: name.trim().slice(0, 20) || 'Seeker', score, difficulty, note: note?.slice(0, 120) ?? null }),
  })
  const [row] = await res.json()
  const q = new URLSearchParams({ select: 'id', game_id: `eq.${gameId}`, score: `gt.${score}` })
  const countRes = await request(`${endpoint}?${q}`, { method: 'HEAD', headers: { Prefer: 'count=exact' } })
  const above = Number(countRes.headers.get('content-range')?.split('/')[1] ?? 0)
  return { id: `g${row.id}`, rank: above + 1 }
}
