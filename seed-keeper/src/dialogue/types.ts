import type { HeartReason, Mode } from '../game/GameState'

/** Text that can differ per age mode. A plain string is the same in every mode. */
export type ModeText = string | ({ default: string } & Partial<Record<Mode, string>>)

export type SpeakerId = 'mitra' | 'thought' | 'sarathi' | 'tulsi' | 'kapi' | 'dhanpal' | 'ravi' | 'meena' | 'villager' | 'narrator'

export interface Line {
  /** Stable id, used for voice-over hooks (recorded audio can be keyed on it later). */
  id: string
  speaker: SpeakerId
  text: ModeText
}

export interface Choice {
  id: string
  label: ModeText
  /** Optional Steady Heart change, applied when picked. */
  heart?: HeartReason
  /** Optional story flag set when picked. */
  flag?: string
}

export const SPEAKERS: Record<SpeakerId, { name: string; icon: string }> = {
  mitra: { name: 'You', icon: '🧒🏽' },
  thought: { name: 'You (thinking)', icon: '💭' },
  sarathi: { name: 'The Guide', icon: '🪈' },
  tulsi: { name: 'Grandmother', icon: '👵🏽' },
  kapi: { name: 'The Monkey', icon: '🐒' },
  dhanpal: { name: 'The Merchant', icon: '👳🏽‍♂️' },
  ravi: { name: 'Village Boy', icon: '👦🏽' },
  meena: { name: 'Village Girl', icon: '👧🏽' },
  villager: { name: 'Villager', icon: '🧑🏽‍🌾' },
  narrator: { name: '', icon: '📖' },
}

export function resolveText(text: ModeText, mode: Mode): string {
  if (typeof text === 'string') return text
  return text[mode] ?? text.default
}
