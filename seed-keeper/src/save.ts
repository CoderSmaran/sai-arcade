import type { GameState } from './game/GameState'

/**
 * Progress and settings live in localStorage. Every access is wrapped in try/catch:
 * private windows and blocked storage simply mean nothing is remembered.
 */
const SAVE_KEY = 'seedKeeper:save'
const SETTINGS_KEY = 'seedKeeper:settings'

export type SaveData = ReturnType<GameState['snapshot']>

export function loadGame(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    return raw ? (JSON.parse(raw) as SaveData) : null
  } catch {
    return null
  }
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state.snapshot()))
  } catch {
    // Storage unavailable; the playthrough continues without saving.
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY)
  } catch {
    // nothing to clear
  }
}

/** A snapshot of the state at the start of each level, so "Replay a level" can rewind to it. */
export function saveLevelStart(level: number, state: GameState): void {
  try {
    localStorage.setItem(`seedKeeper:levelStart:${level}`, JSON.stringify(state.snapshot()))
  } catch {
    // not persisted
  }
}

export function loadLevelStart(level: number): SaveData | null {
  try {
    const raw = localStorage.getItem(`seedKeeper:levelStart:${level}`)
    return raw ? (JSON.parse(raw) as SaveData) : null
  } catch {
    return null
  }
}

export function loadSettingsRaw<T>(): Partial<T> {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<T>
  } catch {
    return {}
  }
}

export function saveSettingsRaw<T>(settings: T): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // not persisted
  }
}
