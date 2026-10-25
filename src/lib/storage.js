const PREFIX = 'saiArcade:'
const MAX_ENTRIES = 20

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Storage may be unavailable (private mode); the app still works in-memory.
  }
}

export const getPlayer = () => read('player', 'Seeker')
export const setPlayer = (name) => write('player', name)

export const getMuted = () => read('muted', false)
export const setMuted = (muted) => write('muted', muted)

export const getAllScores = () => read('scores', {})

export function getScores(gameId) {
  return getAllScores()[gameId] || []
}

/** Adds a score and returns its 1-based rank in that game's table (or null if it didn't place). */
export function addScore(gameId, entry) {
  const all = getAllScores()
  const list = all[gameId] || []
  const record = { ...entry, date: new Date().toISOString(), id: Math.random().toString(36).slice(2) }
  list.push(record)
  list.sort((a, b) => b.score - a.score)
  all[gameId] = list.slice(0, MAX_ENTRIES)
  write('scores', all)
  const rank = all[gameId].findIndex((e) => e.id === record.id)
  return { rank: rank === -1 ? null : rank + 1, id: record.id }
}

export function getPersonalBest(gameId, player) {
  return getScores(gameId)
    .filter((e) => e.name === player)
    .reduce((best, e) => Math.max(best, e.score), 0)
}

export function getGlobalTotal(gameIds, player) {
  return gameIds.reduce((sum, id) => sum + getPersonalBest(id, player), 0)
}

export function resetScores() {
  write('scores', {})
}
