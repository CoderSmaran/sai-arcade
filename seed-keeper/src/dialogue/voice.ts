import { settings } from '../game/settings'

/**
 * Voice-over hook. Every line passes through here with its id, so recorded audio can be
 * plugged in later (e.g. a map from line id to an audio file). For now, when "Read to me"
 * is on, the browser's speech synthesis reads the line aloud.
 */
export function speakLine(lineId: string, text: string, speaker: string): void {
  void lineId
  if (!settings.readAloud || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 0.92
  u.pitch = speaker === 'mitra' || speaker === 'thought' || speaker === 'ravi' || speaker === 'meena' ? 1.35 : speaker === 'tulsi' ? 0.9 : 1.05
  window.speechSynthesis.speak(u)
}

export function stopSpeaking(): void {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
