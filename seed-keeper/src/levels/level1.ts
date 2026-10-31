import { LEVEL1 as PACE, WORLD } from '../game/config'
import { LEVEL1, GITA_QUOTES } from '../dialogue/lines'
import type { Game } from '../game/Game'
import type { Actor } from '../characters/actor'
import type { Plot, PlotFate } from '../world/plots'
import { groundHeight } from '../world/terrain'
import { audio } from '../engine/audio'
import { showTitleCard } from '../ui/titleCard'
import { wind } from '../world/grass'
import { until, wait } from './helpers'
import type { Level } from './types'

/**
 * Level 1 — Planting (about 3 minutes).
 * Teaches every gardening action. Some plots sprout and some stay bare, no matter how well they're tended.
 */
export const level1: Level = {
  id: 1,
  kicker: 'Level 1',
  title: 'Planting',
  async run(g) {
    const { people, garden, state } = g
    const sprouts = state.mode === 'sprouts'
    const cleanups: (() => void)[] = []

    // --- Scene setup: morning; colour recovers as the Steady Heart grows.
    g.setTimeOfDay('morning', 3)
    cleanups.push(g.onFrame(() => (g.targetSaturation = 0.3 + 0.7 * state.heartProgress)))
    g.hud.showFruit(true)
    if (state.seeds === 0 && garden.count((p) => p.state === 'empty') === garden.plots.length) g.giveTools(9)
    g.enableGardening()
    g.hintRetired = true
    const g0 = WORLD.garden
    people.sarathi.teleport(g0.x - (g0.spacing * 2.5 + 1.6), g0.z - 1, Math.PI / 2)
    people.pose(people.sarathi, 'stand')
    g.kapiBrain.enabled = true
    g.kapiBrain.release()

    // Scripted luck: some plots will bloom, some take their time, one is stubborn.
    // Level 1 is gentle: most plots are sure to sprout; one is stubborn (a story moment), a few are left to luck.
    const fates: PlotFate[] = ['bloom', 'bloom', 'bloom', 'stubborn', 'bloom', 'bloom', 'normal', 'normal', 'normal']
    const shuffled = [...garden.plots].sort(() => Math.random() - 0.5)
    shuffled.forEach((p, i) => (p.fate = fates[i] ?? 'normal'))
    // The stubborn plot is never one that's already sprouted (e.g. from a save).
    const stubborn = shuffled[3]

    await showTitleCard(g.ui, this.kicker, this.title, 3, GITA_QUOTES[this.id])
    await g.dialogue.say(LEVEL1.start, people.sarathi)

    // --- Objectives that follow what the player is doing
    cleanups.push(g.onFrame(() => {
      if (garden.plots.some((p) => p.state === 'empty') && state.seeds > 0) g.hud.setObjective(sprouts ? 'Plant the seeds! Tap a brown plot 🫘' : 'Plant the seeds in the field (E, or tap a plot).')
      else if (garden.plots.some((p) => p.state === 'planted' && !p.bare)) g.hud.setObjective(sprouts ? 'Give each seed some water 💧' : 'Water each seed. Refill the can at the well when it runs dry.')
      else g.hud.setObjective(sprouts ? 'Let\'s grow 100 fruit for the village! 🍎' : 'Grow 100 fruit to save Vrindagram.')
    }))

    // --- Story beats driven by garden events
    let firstWaterAt = -1
    let elapsed = 0
    let complained = false
    let stubbornAsked = false
    cleanups.push(g.onFrame((dt) => (elapsed += dt)))
    cleanups.push(garden.onEvent((e, plot) => {
      if (e === 'watered' && firstWaterAt < 0) firstWaterAt = elapsed
      if (e === 'watered') kidsCopy(g, plot)
      if (e === 'stayedBare' && !complained && garden.count((p) => p.growing) > 0) {
        complained = true
        void g.dialogue.queue(() => g.dialogue.say(LEVEL1.complaint, people.sarathi))
      }
      if (e === 'tendBare' && plot === stubborn && plot.bareWaterCount >= 3 && !stubbornAsked) {
        stubbornAsked = true
        void g.dialogue.queue(async () => {
          const pick = await g.dialogue.choose(LEVEL1.stubborn.prompt, LEVEL1.stubborn.choices)
          state.flags.add(`stubborn:${pick}`)
          if (pick === 'rip') {
            plot.digUp()
            audio.dig()
            g.particles.dust(plot.x, groundHeight(plot.x, plot.z), plot.z)
          }
          await g.dialogue.say(LEVEL1.stubborn[pick as 'keep' | 'skip' | 'rip'], people.sarathi)
        })
      }
    }))

    // --- Kapi digs up a bare seed to check on it
    let kapiDone = false
    cleanups.push(g.onFrame(() => {
      if (kapiDone || firstWaterAt < 0 || elapsed - firstWaterAt < PACE.kapiDigAfter || g.dialogue.active) return
      const target = garden.plots.find((p) => p.state === 'planted' && p.bare && p !== stubborn && !p.claimed)
      if (!target) return
      kapiDone = true
      void kapiDigEvent(g, target)
    }))

    // --- Ravi and Meena join if the player keeps tending calmly
    let kidsJoined = false
    cleanups.push(g.onFrame(() => {
      if (kidsJoined || state.steadyHeart < PACE.kidsJoinAt || g.dialogue.active) return
      kidsJoined = true
      void kidsJoin(g, cleanups)
    }))

    // --- Gentle safety nets so no one gets stuck
    let helpTimer = 0
    cleanups.push(g.onFrame((dt) => {
      if (elapsed > PACE.helpAfter) {
        helpTimer += dt
        if (helpTimer > 10) {
          helpTimer = 0
          const p = garden.plots.find((p) => p.bare && p.fate === 'normal' && p.state === 'planted')
          if (p) p.fate = 'bloom'
        }
      }
      const alive = garden.count((p) => p.growing || p.state === 'planted' || p.state === 'watered')
      if (state.seeds === 0 && alive < 3 && state.fruit < PACE.exitFruit && garden.count((p) => p.state === 'empty') > 0) {
        state.seeds += 3
        state.changed()
        g.hud.toast(sprouts ? 'Grandmother found 3 more seeds! 🫘' : 'Grandmother found three more seeds in her shawl.')
      }
    }))

    await until(g, () => state.fruit >= PACE.exitFruit && !g.dialogue.active && !g.player.busy)

    // --- Exit: "Good. Tomorrow will test you." Clouds roll in.
    cleanups.forEach((fn) => fn())
    g.hud.setObjective(null)
    await g.dialogue.say(LEVEL1.exit, people.sarathi)
    g.setTimeOfDay('storm', 9)
    const startWind = wind.value
    let t = 0
    const off = g.onFrame((dt) => {
      t += dt
      wind.value = startWind + Math.min(1, t / 8) * (0.45 - startWind)
    })
    audio.startLoop('wind', 0.18)
    await wait(g, 6)
    off()
  },
}

/** Kapi runs to a bare plot and digs. The player has a few seconds to call him back. */
async function kapiDigEvent(g: Game, plot: Plot): Promise<void> {
  const { people } = g
  const sprouts = g.state.mode === 'sprouts'
  g.kapiBrain.script()
  plot.claimed = true
  audio.monkey()
  await people.kapi.walkToAsync(plot.x + 0.6, plot.z, true)
  people.kapiModel.action = 'dig'
  g.hud.toast(sprouts ? 'Oh no! The monkey is digging! 🐒' : 'The monkey is digging up a seed to see if it\'s growing!', PACE.kapiCallWindow)

  const called = await new Promise<boolean>((resolve) => {
    const button = document.createElement('button')
    button.className = 'event-button'
    button.type = 'button'
    button.textContent = window.matchMedia('(pointer: coarse)').matches ? '🐒 Call the monkey back!' : '🐒 Call the monkey back! (Q)'
    g.ui.appendChild(button)
    let time = 0
    const finish = (v: boolean) => {
      off()
      window.removeEventListener('keydown', onKey)
      button.remove()
      resolve(v)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyQ') finish(true)
    }
    button.addEventListener('click', () => finish(true))
    window.addEventListener('keydown', onKey)
    const off = g.onFrame((dt) => {
      if (Math.floor(time * 3) !== Math.floor((time + dt) * 3)) g.particles.dust(plot.x + 0.3, groundHeight(plot.x, plot.z), plot.z)
      time += dt
      if (time >= PACE.kapiCallWindow) finish(false)
    })
  })

  plot.claimed = false
  if (called) {
    g.state.heart('callKapiBack')
    g.state.remember('kapi', plot.x, plot.z)
    audio.heart()
    g.kapiBrain.release()
    await g.dialogue.queue(() => g.dialogue.say(LEVEL1.kapiCalled, people.sarathi))
  } else {
    // In Little Sprouts nothing is ever really lost: Kapi pats the seed back in.
    if (!sprouts) plot.digUp()
    g.particles.dust(plot.x, groundHeight(plot.x, plot.z), plot.z)
    g.kapiBrain.release()
    await g.dialogue.queue(() => g.dialogue.say(LEVEL1.kapiDamaged, people.sarathi))
  }
}

/** Ravi and Meena arrive with tiny watering cans and start copying Mitra. */
async function kidsJoin(g: Game, cleanups: (() => void)[]): Promise<void> {
  const { people, player } = g
  people.childCans.ravi.visible = people.childCans.meena.visible = true
  people.pose(people.ravi, 'stand')
  people.pose(people.meena, 'stand')
  g.state.flags.add('kidsJoined')
  await Promise.all([
    people.meena.walkToAsync(player.position.x + 1.4, player.position.z - 1.2, true),
    people.ravi.walkToAsync(player.position.x - 1.4, player.position.z - 1.2, true),
  ])
  await g.dialogue.queue(() => g.dialogue.say(LEVEL1.kidsJoin, people.meena))
  people.meena.follow(player, 1.9, 1.3)
  people.ravi.follow(player, 1.9, -1.3)
  // Every few seconds each child waters a thirsty plant near Mitra.
  const helpers: { kid: Actor; side: number; cooldown: number; busy: boolean }[] = [
    { kid: people.meena, side: 1.3, cooldown: 5, busy: false },
    { kid: people.ravi, side: -1.3, cooldown: 8, busy: false },
  ]
  cleanups.push(g.onFrame((dt) => {
    for (const h of helpers) {
      if (h.busy) continue
      h.cooldown -= dt
      if (h.cooldown > 0) continue
      h.cooldown = 7 + Math.random() * 4
      const near = g.garden.plots.filter((p) => !p.claimed && ((p.growing && p.moisture < 0.7) || p.state === 'wilted') && Math.hypot(p.x - player.position.x, p.z - player.position.z) < 7)
      if (!near.length) continue
      const plot = near[Math.floor(Math.random() * near.length)]
      plot.claimed = true
      h.busy = true
      h.kid.walkTo(plot.x + h.side * 0.5, plot.z - 0.9, () => {
        h.kid.face(plot.x, plot.z)
        people.pose(h.kid, 'water')
        void wait(g, 1.1).then(() => {
          plot.waterIt()
          plot.claimed = false
          g.particles.splash(plot.x, groundHeight(plot.x, plot.z), plot.z)
          audio.splash()
          people.pose(h.kid, 'stand')
          h.kid.follow(player, 1.9, h.side)
          h.busy = false
        })
      })
    }
  }))
}

/** When Mitra waters, nearby children mimic the motion with their tiny cans. */
function kidsCopy(g: Game, plot: Plot): void {
  if (!g.state.flags.has('kidsJoined')) return
  for (const kid of [g.people.ravi, g.people.meena]) {
    if (kid.busy || Math.hypot(kid.position.x - plot.x, kid.position.z - plot.z) > 5) continue
    kid.face(plot.x, plot.z)
    g.people.pose(kid, 'water')
    void wait(g, 0.9).then(() => g.people.pose(kid, 'stand'))
  }
}
