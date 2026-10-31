import { loadSettingsRaw, saveSettingsRaw } from '../save'

/** Player preferences (pause menu → Settings). Persisted between visits. */
export interface Settings {
  readAloud: boolean
  reducedMotion: boolean
  /** Dialogue text scale: 1 = 20px. */
  textSize: number
  master: number
  music: number
  sfx: number
  ambience: number
}

export const settings: Settings = {
  readAloud: false,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  textSize: 1,
  master: 0.8,
  music: 0.55,
  sfx: 0.9,
  ambience: 0.6,
  ...loadSettingsRaw<Settings>(),
}

export function saveSettings(): void {
  saveSettingsRaw(settings)
  document.documentElement.style.setProperty('--text-scale', String(settings.textSize))
}

document.documentElement.style.setProperty('--text-scale', String(settings.textSize))
