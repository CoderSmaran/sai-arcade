import { STEADY_HEART, WORLD } from '../game/config'
import { LEVEL3, GITA_QUOTES } from '../dialogue/lines'
import type { Game } from '../game/Game'
import type { Plot } from '../world/plots'
import { audio } from '../engine/audio'
import { showTitleCard } from '../ui/titleCard'
import { groundHeight, roadZ } from '../world/terrain'
import { until, wait } from './helpers'
import { talkTo } from './common'
import { calmWeather, prepareGardenFor } from './setup'
import type { Level } from './types'

/**
 * Level 3 — The Golden Merchant (about 3 minutes).
 * The player's only unguided choice: Sarathi deliberately says nothing.
 */
export const level3: Level = {
  id: 3,
  kicker: 'Level 3',
  title: 'The Golden Merchant',
  async run(g) {
    const { people, garden, state } = g
    const sprouts = state.mode === 'sprouts'
    const cleanups: (() => void)[] = []
    prepareGardenFor(g, 3)
    calmWeather(g)

    // --- Scene: bright golden afternoon; the garden is recovering.
    g.setTimeOfDay('golden', 3)
    cleanups.push(g.onFrame(() => (g.targetSaturation = 0.35 + 0.65 * state.heartProgress)))
    garden.weedsEnabled = true
    g.hud.showFruit(true)
    const g0 = WORLD.garden
    people.sarathi.teleport(g0.x - (g0.spacing * 2.5 + 1.6), g0.z - 2, Math.PI / 2)
    people.pose(people.sarathi, 'stand')
    people.setVisible(people.cart, false)
    people.setVisible(people.dhanpal, false)
    people.cart.teleport(23, roadZ(23), -Math.PI / 2)
    people.dhanpal.teleport(23, roadZ(23) - 1.8, -Math.PI / 2)
    g.kapiBrain.enabled = true
    g.kapiBrain.release()
    if (state.flags.has('kidsJoined')) {
      people.childCans.ravi.visible = people.childCans.meena.visible = true
      people.meena.follow(g.player, 1.9, 1.3)
      people.ravi.follow(g.player, 1.9, -1.3)
    }

    await showTitleCard(g.ui, this.kicker, this.title, 3, GITA_QUOTES[this.id])
    await g.dialogue.say(LEVEL3.start)

    // --- A little tending before the merchant arrives
    g.hud.setObjective(sprouts ? 'Look after your growing garden 🌱' : 'Tend the recovering garden.')
    await wait(g, 18)
    await until(g, () => !g.dialogue.active && !g.player.busy)

    // --- Dhanpal's cart rolls in down the road, piled with glowing golden fruit.
    people.setVisible(people.cart, true)
    people.setVisible(people.dhanpal, true)
    const stopX = g0.x + 5
    people.cart.walkTo(stopX + 1.5, roadZ(stopX + 1.5))
    people.dhanpal.walkTo(stopX - 0.5, roadZ(stopX) + 1.6)
    audio.monkey()
    // Kapi goes wild for the gold.
    g.kapiBrain.script()
    people.kapiModel.mood = 0
    people.kapi.walkTo(stopX + 2.2, roadZ(stopX) - 1.2, () => (people.kapiModel.action = 'grab'), true)
    const chatter = g.onFrame(() => {
      if (Math.random() < 0.01) audio.monkey()
      people.kapiModel.mood = 0
    })
    cleanups.push(chatter)
    // Sarathi watches, and says nothing.
    cleanups.push(g.onFrame(() => people.sarathi.face(people.dhanpal.position.x, people.dhanpal.position.z)))
    await until(g, () => !people.cart.busy)

    g.hud.setObjective(sprouts ? 'Someone is on the road with shiny fruit! ✨' : 'A merchant has stopped on the road.')
    await talkTo(g, 'dhanpal', people.dhanpal, 'Talk to the merchant')
    g.hud.setObjective(null)
    await g.dialogue.say(LEVEL3.arrive, people.dhanpal)
    if (state.mode === 'seeker') await g.dialogue.say(LEVEL3.innerThought)
    const choices = LEVEL3.choices.filter((c) => c.id !== 'invite' || state.steadyHeart >= STEADY_HEART.inviteMerchantMinScore)
    const pick = await g.dialogue.choose(LEVEL3.offer, choices, people.dhanpal)
    state.flags.add(`merchant:${pick}`)
    chatter()

    if (pick === 'take') await tookTheDeal(g)
    else if (pick === 'decline') {
      await g.dialogue.say(LEVEL3.declined, people.dhanpal)
      merchantLeaves(g)
    } else {
      await g.dialogue.say(LEVEL3.invited, people.dhanpal)
      state.flags.add('dhanpalFarming')
      people.setVisible(people.cart, true)
      people.dhanpal.walkTo(g0.x + 8.2, g0.z + 3, () => {
        people.dhanpal.face(g0.x, g0.z)
        people.pose(people.dhanpal, 'work')
      })
    }
    g.kapiBrain.release()

    // --- Grandmother Tulsi brings out her hidden second seed jar.
    people.tulsi.teleport(g0.x - 3, g0.z - 9.5, 0)
    people.pose(people.tulsi, 'stand')
    await people.tulsi.walkToAsync(g.player.position.x - 1.2, g.player.position.z - 1)
    await g.dialogue.say(LEVEL3.tulsi, people.tulsi)
    garden.resize(5)
    g.refreshPlotInteractions()
    for (const pl of garden.plots) if (pl.state === 'empty') pl.fate = 'bloom'
    state.seeds += 8
    state.changed()
    audio.chime()

    // Tulsi plants beside Mitra; villagers return to their fields depending on the Steady Heart.
    const helpers = Math.round(state.heartProgress * people.villagers.length)
    plantHelper(g, people.tulsi, 4, cleanups)
    if (helpers > 0) {
      await g.dialogue.say(LEVEL3.villagers)
      people.villagers.slice(0, helpers).forEach((v, i) => plantHelper(g, v, 3 + i * 2.5, cleanups))
    }
    if (state.flags.has('dhanpalFarming')) plantHelper(g, people.dhanpal, 5, cleanups)

    cleanups.push(g.onFrame(() => {
      const empty = garden.count((pl) => pl.state === 'empty')
      g.hud.setObjective(sprouts ? `Plant Grandmother's seeds! 🫘 (${empty} spots left)` : `Plant Grandmother's seeds in the new rows (${empty} left)`)
      // Fresh seeds in the new rows sprout reliably; the soil has finally turned.
      for (const pl of garden.plots) if (pl.state === 'planted' && !pl.bare) pl.waterIt()
    }))
    await until(g, () => (garden.count((pl) => pl.state === 'empty') === 0 || state.seeds === 0) && !g.player.busy && !g.dialogue.active)
    await wait(g, 2)

    cleanups.forEach((fn) => fn())
    g.hud.setObjective(null)
    await g.dialogue.say(LEVEL3.end, people.sarathi)
    await wait(g, 1)
  },
}

/** Take the deal: the counter jumps to 92… but at sunset the plants have wilted and the gold is hollow wood. */
async function tookTheDeal(g: Game): Promise<void> {
  const { people, garden, state } = g
  const before = state.fruit
  state.setFruit(before + 80)
  audio.chime()
  await wait(g, 1.5)
  await g.dialogue.say(LEVEL3.took)

  // Time passes. Mitra returns at sunset.
  const fade = document.createElement('div')
  fade.className = 'title-card'
  fade.innerHTML = '<div class="title-card-inner"><div class="title-kicker">At sunset…</div></div>'
  g.ui.appendChild(fade)
  await wait(g, 1.4)
  g.setTimeOfDay('sunset', 0)
  for (const p of garden.plots) if (p.growing) p.setState('wilted')
  people.cartModel.revealHollow()
  const g0 = WORLD.garden
  g.player.teleport(g0.x + 3, g0.z - 7, 0)
  fade.classList.add('out')
  setTimeout(() => fade.remove(), 700)
  await wait(g, 1)
  state.setFruit(before) // hollow fruit was never fruit at all
  await g.dialogue.say(LEVEL3.hollow, people.sarathi)
  merchantLeaves(g)

  // Sarathi's second chance: water the wilted plants back to life.
  g.state.refill()
  const off = g.onFrame(() => {
    const n = garden.count((p) => p.state === 'wilted')
    g.hud.setObjective(g.state.mode === 'sprouts' ? `Give the droopy plants water 💧 (${n} left)` : `Water the wilted plants back to life (${n} left)`)
  })
  await until(g, () => garden.count((p) => p.state === 'wilted') === 0 && !g.player.busy)
  off()
  g.hud.setObjective(null)
  g.setTimeOfDay('golden', 3)
}

/** The merchant and his cart roll away east and disappear. */
function merchantLeaves(g: Game): void {
  const { people } = g
  people.dhanpal.walkTo(24, roadZ(24) - 1.5, () => people.setVisible(people.dhanpal, false))
  people.cart.walkTo(24.5, roadZ(24.5), () => people.setVisible(people.cart, false))
}

/** A helper who plants some of the empty plots (Tulsi, returning villagers, Dhanpal). */
function plantHelper(g: Game, helper: import('../characters/actor').Actor, delay: number, cleanups: (() => void)[]): void {
  let cooldown = delay
  let busy = false
  g.people.pose(helper, 'stand')
  cleanups.push(g.onFrame((dt) => {
    if (busy || g.dialogue.active) return
    cooldown -= dt
    if (cooldown > 0) return
    cooldown = 7 + Math.random() * 3
    const plot: Plot | undefined = g.garden.plots.find((p) => p.state === 'empty' && !p.claimed && Math.hypot(p.x - g.player.position.x, p.z - g.player.position.z) > 1.5)
    if (!plot) {
      g.people.pose(helper, 'work')
      return
    }
    plot.claimed = true
    busy = true
    helper.walkTo(plot.x + 0.7, plot.z - 0.7, () => {
      helper.face(plot.x, plot.z)
      g.people.pose(helper, 'kneel')
      void wait(g, 1.6).then(() => {
        plot.claimed = false
        if (plot.state === 'empty') {
          plot.fate = 'bloom'
          plot.plantSeed()
          plot.waterIt()
          g.particles.dust(plot.x, groundHeight(plot.x, plot.z), plot.z)
        }
        g.people.pose(helper, 'stand')
        busy = false
      })
    })
  }))
}
