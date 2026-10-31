/**
 * Every sound in the game is synthesised with the Web Audio API: soft flute tones,
 * chimes, water splashes, birdsong, rain, wind and distant thunder. No audio files.
 */

type Bus = 'sfx' | 'music' | 'ambience'

class Audio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private buses = new Map<Bus, GainNode>()
  private noiseBuffer: AudioBuffer | null = null
  private loops = new Map<string, { stop: () => void }>()
  private volumes: Record<Bus | 'master', number> = { master: 0.8, sfx: 0.9, music: 0.55, ambience: 0.6 }
  muted = false

  /** Browsers only allow audio after a user gesture; call this from a click or key press. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      this.ctx = new Ctor()
      this.master = this.ctx.createGain()
      this.master.connect(this.ctx.destination)
      for (const bus of ['sfx', 'music', 'ambience'] as Bus[]) {
        const g = this.ctx.createGain()
        g.connect(this.master)
        this.buses.set(bus, g)
      }
      const len = this.ctx.sampleRate * 2
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
      const data = this.noiseBuffer.getChannelData(0)
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
      this.applyVolumes()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  setVolume(bus: Bus | 'master', v: number): void {
    this.volumes[bus] = Math.max(0, Math.min(1, v))
    this.applyVolumes()
  }

  getVolume(bus: Bus | 'master'): number {
    return this.volumes[bus]
  }

  setMuted(m: boolean): void {
    this.muted = m
    this.applyVolumes()
  }

  private applyVolumes() {
    if (!this.master || !this.ctx) return
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, this.ctx.currentTime, 0.05)
    for (const [bus, g] of this.buses) g.gain.setTargetAtTime(this.volumes[bus], this.ctx.currentTime, 0.05)
  }

  private tone(freq: number, opts: { at?: number; dur?: number; type?: OscillatorType; vol?: number; bus?: Bus; vibrato?: number; attack?: number; slide?: number } = {}) {
    const ctx = this.ctx
    if (!ctx) return
    const { at = 0, dur = 0.3, type = 'sine', vol = 0.2, bus = 'sfx', vibrato = 0, attack = 0.02, slide = 0 } = opts
    const t = ctx.currentTime + at
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur)
    if (vibrato) {
      const lfo = ctx.createOscillator()
      const depth = ctx.createGain()
      lfo.frequency.value = 5.2
      depth.gain.value = vibrato
      lfo.connect(depth).connect(osc.frequency)
      lfo.start(t)
      lfo.stop(t + dur + 0.1)
    }
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(vol, t + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(gain).connect(this.buses.get(bus)!)
    osc.start(t)
    osc.stop(t + dur + 0.05)
  }

  private noise(opts: { at?: number; dur?: number; vol?: number; freq?: number; q?: number; type?: BiquadFilterType; bus?: Bus; attack?: number }) {
    const ctx = this.ctx
    if (!ctx || !this.noiseBuffer) return
    const { at = 0, dur = 0.3, vol = 0.2, freq = 1000, q = 1, type = 'bandpass', bus = 'sfx', attack = 0.01 } = opts
    const t = ctx.currentTime + at
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = freq
    filter.Q.value = q
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(vol, t + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(filter).connect(gain).connect(this.buses.get(bus)!)
    src.start(t, Math.random())
    src.stop(t + dur + 0.05)
  }

  // ---- Sound effects

  splash(): void {
    this.noise({ dur: 0.35, vol: 0.25, freq: 1800, q: 0.8 })
    this.noise({ at: 0.05, dur: 0.25, vol: 0.12, freq: 3500, q: 2 })
  }

  chime(): void {
    ;[880, 1318.5, 1760].forEach((f, i) => this.tone(f, { at: i * 0.07, dur: 1.2, vol: 0.09, type: 'sine' }))
  }

  pluck(): void {
    this.tone(330, { dur: 0.15, type: 'triangle', vol: 0.14, slide: -120 })
    this.noise({ dur: 0.12, vol: 0.08, freq: 600 })
  }

  dig(): void {
    this.noise({ dur: 0.18, vol: 0.18, freq: 400, q: 0.7, type: 'lowpass' })
  }

  refill(): void {
    for (let i = 0; i < 6; i++) this.tone(400 + i * 90, { at: i * 0.06, dur: 0.12, vol: 0.06, type: 'sine' })
    this.noise({ dur: 0.6, vol: 0.12, freq: 1200, q: 0.6 })
  }

  click(): void {
    this.tone(660, { dur: 0.06, type: 'triangle', vol: 0.08 })
  }

  sad(): void {
    this.tone(392, { dur: 0.4, type: 'triangle', vol: 0.08, slide: -60 })
  }

  heart(): void {
    this.tone(523.25, { dur: 0.3, vol: 0.08 })
    this.tone(784, { at: 0.1, dur: 0.5, vol: 0.07 })
  }

  monkey(): void {
    for (let i = 0; i < 3; i++) this.tone(900 + Math.random() * 300, { at: i * 0.09, dur: 0.08, type: 'square', vol: 0.04, slide: 400 })
  }

  thunder(): void {
    this.noise({ dur: 2.8, vol: 0.35, freq: 120, q: 0.4, type: 'lowpass', attack: 0.15, bus: 'ambience' })
  }

  /** A soft, breathy flute note: sine with vibrato plus a little air. */
  fluteNote(freq: number, at = 0, dur = 0.6, vol = 0.12): void {
    this.tone(freq, { at, dur, vol, type: 'sine', vibrato: 4, attack: 0.08, bus: 'music' })
    this.tone(freq * 2, { at, dur, vol: vol * 0.15, type: 'sine', attack: 0.1, bus: 'music' })
    this.noise({ at, dur: dur * 0.8, vol: vol * 0.12, freq: freq * 2, q: 6, bus: 'music', attack: 0.08 })
  }

  /** A gentle phrase in a raga-like pentatonic scale. */
  flutePhrase(seed = Math.random()): number {
    const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25]
    let t = 0
    let idx = Math.floor(seed * 4) + 1
    for (let i = 0; i < 7; i++) {
      idx = Math.max(0, Math.min(scale.length - 1, idx + Math.round((Math.random() - 0.45) * 3)))
      const dur = [0.4, 0.6, 0.9][Math.floor(Math.random() * 3)]
      this.fluteNote(scale[idx], t, dur * 1.2)
      t += dur
    }
    return t
  }

  bird(): void {
    const base = 2200 + Math.random() * 1500
    const n = 2 + Math.floor(Math.random() * 3)
    for (let i = 0; i < n; i++) this.tone(base, { at: i * 0.11, dur: 0.09, vol: 0.035, type: 'sine', slide: 900, bus: 'ambience' })
  }

  // ---- Looping ambience (rain, wind)

  startLoop(name: 'rain' | 'wind', vol = 0.3): void {
    const ctx = this.ctx
    if (!ctx || !this.noiseBuffer || this.loops.has(name)) return
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = name === 'rain' ? 'highpass' : 'lowpass'
    filter.frequency.value = name === 'rain' ? 900 : 500
    const gain = ctx.createGain()
    gain.gain.value = 0.0001
    gain.gain.setTargetAtTime(vol, ctx.currentTime, 1.2)
    src.connect(filter).connect(gain).connect(this.buses.get('ambience')!)
    src.start()
    let lfo: OscillatorNode | null = null
    if (name === 'wind') {
      lfo = ctx.createOscillator()
      const depth = ctx.createGain()
      lfo.frequency.value = 0.15
      depth.gain.value = 300
      lfo.connect(depth).connect(filter.frequency)
      lfo.start()
    }
    this.loops.set(name, {
      stop: () => {
        gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.8)
        src.stop(ctx.currentTime + 3)
        lfo?.stop(ctx.currentTime + 3)
      },
    })
  }

  stopLoop(name: 'rain' | 'wind'): void {
    this.loops.get(name)?.stop()
    this.loops.delete(name)
  }
}

export const audio = new Audio()
