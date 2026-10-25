// Tiny Web Audio synthesizer for retro arcade blips — no audio files needed.
import { getMuted, setMuted } from './storage'

let ctx = null
let muted = getMuted()

function ac() {
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq, { at = 0, dur = 0.12, type = 'square', vol = 0.12, slide = 0 } = {}) {
  if (muted) return
  const a = ac()
  if (!a) return
  const t = a.currentTime + at
  const osc = a.createOscillator()
  const gain = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(gain).connect(a.destination)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

function noise(dur = 0.2, vol = 0.15) {
  if (muted) return
  const a = ac()
  if (!a) return
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  const src = a.createBufferSource()
  const gain = a.createGain()
  gain.gain.value = vol
  src.buffer = buf
  src.connect(gain).connect(a.destination)
  src.start()
}

export const sfx = {
  collect() {
    tone(660, { dur: 0.08, type: 'triangle' })
    tone(990, { at: 0.07, dur: 0.12, type: 'triangle' })
  },
  hit() {
    tone(220, { dur: 0.25, type: 'sawtooth', slide: -150, vol: 0.1 })
    noise(0.15, 0.08)
  },
  coin() {
    // soft, contemplative chime for the Maya coin message
    tone(1046, { dur: 0.5, type: 'sine', vol: 0.08 })
    tone(1568, { at: 0.08, dur: 0.6, type: 'sine', vol: 0.05 })
  },
  levelComplete() {
    ;[523, 659, 784, 1046].forEach((f, i) => tone(f, { at: i * 0.1, dur: 0.18, type: 'triangle', vol: 0.12 }))
  },
  click() {
    tone(880, { dur: 0.04, type: 'square', vol: 0.05 })
  },
  zap() {
    tone(1200, { dur: 0.12, type: 'square', slide: -900, vol: 0.08 })
  },
  gameOver() {
    ;[523, 440, 349, 262].forEach((f, i) => tone(f, { at: i * 0.15, dur: 0.25, type: 'triangle', vol: 0.1 }))
  },
  unlock() {
    ac()
  },
}

export const isMuted = () => muted
export function toggleMute() {
  muted = !muted
  setMuted(muted)
  return muted
}
