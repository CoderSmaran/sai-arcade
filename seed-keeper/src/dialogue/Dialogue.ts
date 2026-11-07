import { Vector3 } from 'three'
import type { Game } from '../game/Game'
import { DialogueBox } from '../ui/dialogueBox'
import { type Choice, type Line, type ModeText, resolveText, SPEAKERS } from './types'
import { speakLine, stopSpeaking } from './voice'
import type { Actor } from '../characters/actor'

/**
 * Plays lines and choices. While a conversation is open the player can't walk,
 * and the camera frames Mitra and whoever is speaking.
 */
export class Dialogue {
  readonly box: DialogueBox
  private depth = 0
  private chain: Promise<unknown> = Promise.resolve()
  /** What to go back to afterwards, so a conversation inside a locked scene doesn't unlock it. */
  private before = { frozen: false, interaction: true, override: null as Game['follow']['override'] }

  constructor(private readonly game: Game) {
    this.box = new DialogueBox(game.ui)
    game.onFrame((dt) => this.box.update(dt))
  }

  get active(): boolean {
    return this.depth > 0
  }

  /** Start a conversation (freezes the player; optionally frames a partner). */
  private begin(partner?: Actor) {
    if (this.depth++ > 0) return
    const g = this.game
    this.before = { frozen: g.player.frozen, interaction: g.interaction.enabled, override: g.follow.override }
    g.player.frozen = true
    g.interaction.enabled = false
    g.hud.setPrompt(null)
    if (partner) {
      g.player.faceTowards(partner.position.x, partner.position.z)
      partner.face(g.player.position.x, g.player.position.z)
      // Over-the-shoulder framing of both characters
      const p = g.player.position
      const q = partner.position
      const mid = new Vector3((p.x + q.x) / 2, (p.y + q.y) / 2 + 1.1, (p.z + q.z) / 2)
      const side = new Vector3(q.z - p.z, 0, -(q.x - p.x)).normalize()
      // Pull back further when they're far apart, so both stay in frame.
      const apart = Math.hypot(q.x - p.x, q.z - p.z)
      g.follow.override = { position: mid.clone().add(side.multiplyScalar(Math.max(4.2, apart * 0.9))).add(new Vector3(0, 1.6 + apart * 0.15, 0)), lookAt: mid }
    }
  }

  private end() {
    if (--this.depth > 0) return
    const g = this.game
    this.box.hide()
    stopSpeaking()
    g.player.frozen = this.before.frozen
    g.interaction.enabled = this.before.interaction
    g.follow.override = this.before.override
  }

  private showLine(line: Line): Promise<void> {
    const s = SPEAKERS[line.speaker]
    const text = resolveText(line.text, this.game.state.mode)
    speakLine(line.id, text, line.speaker)
    return this.box.show(s.name, s.icon, text, line.speaker === 'thought')
  }

  /** Play a list of lines in order. */
  async say(lines: Line[], partner?: Actor): Promise<void> {
    this.begin(partner)
    try {
      for (const line of lines) await this.showLine(line)
    } finally {
      this.end()
    }
  }

  /**
   * Ask a question: show the prompt line (if any), then choice buttons.
   * Applies the chosen option's Steady Heart change and flag, and returns its id.
   */
  async choose(prompt: Line | null, choices: Choice[], partner?: Actor): Promise<string> {
    this.begin(partner)
    try {
      if (prompt) {
        const s = SPEAKERS[prompt.speaker]
        const text = resolveText(prompt.text, this.game.state.mode)
        speakLine(prompt.id, text, prompt.speaker)
        void this.box.show(s.name, s.icon, text, prompt.speaker === 'thought')
      } else {
        void this.box.show('', '🤔', '')
      }
      const mode = this.game.state.mode
      const i = await this.box.choose(choices.map((c) => resolveText(c.label, mode)))
      const c = choices[i]
      if (c.heart) this.game.state.heart(c.heart)
      if (c.flag) this.game.state.flags.add(c.flag)
      return c.id
    } finally {
      this.end()
    }
  }

  /** Run conversations one after another, so story beats never talk over each other. */
  queue<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.chain.then(fn, fn)
    this.chain = next.catch(() => undefined)
    return next
  }

  /** Convenience for one-off text (e.g. Kapi chatter). */
  async line(id: string, speaker: Line['speaker'], text: ModeText, partner?: Actor): Promise<void> {
    await this.say([{ id, speaker, text }], partner)
  }
}
