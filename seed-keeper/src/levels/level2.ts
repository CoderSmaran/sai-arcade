import { BoxGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { WORLD } from '../game/config'
import { LEVEL2, GITA_QUOTES } from '../dialogue/lines'
import { resolveText } from '../dialogue/types'
import type { Game } from '../game/Game'
import type { Moment } from '../game/GameState'
import { gradeMaterial } from '../engine/colorGrade'
import { audio } from '../engine/audio'
import { showTitleCard } from '../ui/titleCard'
import { Flashback } from '../ui/finale'
import { wind } from '../world/grass'
import { groundHeight, roadZ } from '../world/terrain'
import { until, wait } from './helpers'
import { prepareGardenFor } from './setup'
import type { Level } from './types'

/**
 * Level 2 — The Storm (about 3 minutes).
 * A frantic, timed effort to protect the garden. The outcome is scripted: about half is lost no matter what.
 * Then the despair moment, Sarathi's flashback, and the choice to replant, wait, or walk away.
 */
export const level2: Level = {
  id: 2,
  kicker: 'Level 2',
  title: 'The Storm',
  async run(g) {
    const { people, garden, state, weather } = g
    const sprouts = state.mode === 'sprouts'
    const cleanups: (() => void)[] = []
    prepareGardenFor(g, 2)

    // --- Scene: dark sky, heavy rain, wind bending the plants. In Little Sprouts it's just a big windy day.
    g.setTimeOfDay('storm', 2)
    cleanups.push(g.onFrame(() => (g.targetSaturation = 0.2 + 0.4 * state.heartProgress)))
    weather.rainAmount = sprouts ? 0.12 : 1
    weather.lightning = !sprouts
    wind.value = sprouts ? 0.75 : 0.95
    audio.startLoop('wind', 0.25)
    if (!sprouts) audio.startLoop('rain', 0.35)
    garden.storm = true
    garden.weedsEnabled = false
    g.hud.showFruit(true)
    const g0 = WORLD.garden
    people.sarathi.teleport(g0.x - (g0.spacing * 2.5 + 1.6), g0.z - 1, Math.PI / 2)
    people.pose(people.sarathi, 'stand')
    people.villagers.forEach((v) => people.pose(v, 'sad'))
    g.kapiBrain.enabled = true
    g.kapiBrain.release()
    if (g.player.position.distanceTo(new Vector3(g0.x, 0, g0.z)) > 9) g.player.teleport(g0.x, g0.z - 5.5, 0)

    await showTitleCard(g.ui, this.kicker, this.title, 3, GITA_QUOTES[this.id])
    await g.dialogue.say(LEVEL2.start, people.sarathi)

    // --- Drainage channels to dig (alongside tying stems and covering seedlings)
    const trenchMat = gradeMaterial(new MeshStandardMaterial({ color: 0x4a3020, flatShading: true }))
    const drains = [[g0.x - 8.6, g0.z - 2], [g0.x + 8.6, g0.z + 2], [g0.x, g0.z - 8.4]] as const
    let dug = 0
    drains.forEach(([x, z], i) => {
      const id = `drain:${i}`
      g.interaction.add({
        id,
        position: new Vector3(x, 0, z),
        radius: 0.8,
        label: () => (garden.storm ? 'Dig a drainage channel' : null),
        act: () =>
          g.player.perform('kneel', 1.2, { x, z }, () => {
            const trench = new Mesh(new BoxGeometry(i === 2 ? 3 : 0.5, 0.08, i === 2 ? 0.5 : 3), trenchMat)
            trench.position.set(x, groundHeight(x, z) + 0.02, z)
            g.scene.add(trench)
            audio.dig()
            g.particles.dust(x, groundHeight(x, z), z)
            state.remember('help', x, z)
            dug++
            g.interaction.remove(id)
          }),
      })
      cleanups.push(() => g.interaction.remove(id))
    })

    // --- The timed, frantic part
    const duration = sprouts ? 40 : 60
    let left = duration
    let knocked = false
    cleanups.push(g.onFrame((dt) => {
      if (!g.dialogue.active) left -= dt
      if (!knocked && duration - left > 8) {
        knocked = true
        weather.knockPots()
        audio.thunder()
      }
      const secs = Math.max(0, Math.ceil(left))
      g.hud.setObjective(sprouts ? `Help the plants in the wind! 🍃 ${secs}s` : `Protect the garden! ⏱ ${secs}s · tie stems, cover seedlings, dig drainage`)
    }))
    await until(g, () => left <= 0 && !g.player.busy && !g.dialogue.active)
    void dug

    // --- The outcome is the same whatever was done: about half the garden is lost.
    garden.storm = false
    g.hud.setObjective(null)
    audio.thunder()
    const living = garden.plots.filter((p) => p.state !== 'empty')
    const lost = [...living].sort(() => Math.random() - 0.5).slice(0, Math.ceil(living.length / 2))
    for (const p of lost) {
      if (sprouts) p.setState('wilted') // a windy day: plants droop but nothing is destroyed
      else p.destroy()
      g.particles.leaves(p.x, groundHeight(p.x, p.z), p.z)
    }
    for (const p of garden.plots) {
      p.uncover()
    }
    state.setFruit(Math.round(state.fruit * (sprouts ? 0.7 : 0.4)))
    await wait(g, 1.5)

    // --- Despair: Mitra sits in the mud, Kapi curls up.
    g.player.frozen = true
    g.player.figure.pose = 'sad'
    g.kapiBrain.script()
    people.kapi.walkTo(g.player.position.x + 0.9, g.player.position.z + 0.4, () => (people.kapiModel.action = 'curl'))
    await g.dialogue.say(LEVEL2.despair)

    // --- Sarathi sits beside Mitra, not above.
    const p = g.player.position
    await people.sarathi.walkToAsync(p.x - 1, p.z + 0.2)
    people.sarathi.face(p.x, p.z)
    people.pose(people.sarathi, 'sit')
    await g.dialogue.say(LEVEL2.sarathiSits, people.sarathi)

    // --- Flashback: the player's own best moments from Level 1.
    await flashback(g)
    await g.dialogue.say(LEVEL2.afterFlashback, people.sarathi)

    // --- The choice: replant, wait (asked again), or walk away (once).
    let prompt = LEVEL2.choice.prompt
    let walkedAway = false
    for (;;) {
      const options = LEVEL2.choice.choices.filter((c) => !(walkedAway && c.id === 'leave'))
      const pick = await g.dialogue.choose(prompt, options, people.sarathi)
      if (pick === 'replant') break
      prompt = LEVEL2.choice.again
      if (pick === 'wait') {
        await wait(g, 2)
        continue
      }
      walkedAway = true
      await nightScene(g)
    }

    // --- Replant in the rain, with the children.
    g.player.figure.pose = 'stand'
    g.player.frozen = false
    people.pose(people.sarathi, 'stand')
    g.kapiBrain.release()
    people.childCans.ravi.visible = people.childCans.meena.visible = true
    people.pose(people.ravi, 'stand')
    people.pose(people.meena, 'stand')
    state.flags.add('kidsJoined')
    people.meena.teleport(g0.x + 2, g0.z - 6, 0)
    people.ravi.teleport(g0.x - 2, g0.z - 6, 0)
    await g.dialogue.say(LEVEL2.replantGo, people.meena)
    const toFix = () => garden.plots.filter((pl) => (sprouts ? pl.state === 'wilted' : pl.state === 'destroyed'))
    state.seeds = sprouts ? state.seeds : toFix().length
    state.changed()
    // Rain waters newly planted seeds, and they're the ones that come up.
    cleanups.push(g.onFrame(() => {
      const n = toFix().length
      g.hud.setObjective(sprouts ? `Give the droopy plants some water 💧 (${n} left)` : `Replant the garden in the rain (${n} left)`)
      for (const pl of garden.plots) {
        if (pl.state === 'planted' && !pl.bare) {
          pl.fate = 'bloom'
          pl.waterIt()
        }
      }
    }))
    childrenReplant(g, toFix, cleanups)
    await until(g, () => toFix().length === 0 && !g.player.busy)

    // --- The storm clears. A rainbow.
    cleanups.forEach((fn) => fn())
    g.hud.setObjective(null)
    g.setTimeOfDay('morning', 6)
    weather.lightning = false
    let t = 0
    const clear = g.onFrame((dt) => {
      t += dt
      weather.rainAmount = Math.max(0, weather.rainAmount - dt / 4)
      wind.value += (0.15 - wind.value) * Math.min(1, dt)
    })
    audio.stopLoop('rain')
    audio.stopLoop('wind')
    await wait(g, 3)
    weather.showRainbow(true)
    g.targetSaturation = 0.45 + 0.55 * state.heartProgress
    people.kapiModel.action = 'cheer'
    g.follow.override = { position: new Vector3(g.player.position.x - 6, 4, g.player.position.z - 7), lookAt: new Vector3(40, 10, -10) }
    await wait(g, 3)
    g.follow.override = null
    await g.dialogue.say(LEVEL2.rainbow, people.sarathi)
    clear()
    void t
    await wait(g, 1)
  },
}

/** Replays up to four of the player's own moments from Level 1, in warm light. */
async function flashback(g: Game): Promise<void> {
  const fb = new Flashback(g.ui)
  const order: Moment['kind'][] = ['tendBare', 'kapi', 'sprout', 'help', 'plant', 'weed', 'water']
  const picks: Moment[] = []
  for (const kind of order) {
    const m = [...g.state.moments].reverse().find((mm) => mm.kind === kind)
    if (m) picks.push(m)
    if (picks.length >= 4) break
  }
  if (!picks.length) picks.push({ kind: 'plant', x: WORLD.garden.x, z: WORLD.garden.z, time: 0 })

  const savedRain = g.weather.rainAmount
  g.weather.rainAmount = 0
  g.setTimeOfDay('morning', 0.6)
  g.targetSaturation = 1
  fb.set(true)
  for (const m of picks) {
    const y = groundHeight(m.x, m.z)
    g.follow.override = { position: new Vector3(m.x + 3.2, y + 2.6, m.z - 3.4), lookAt: new Vector3(m.x, y + 0.4, m.z) }
    fb.say(resolveText(LEVEL2.flashback[m.kind as keyof typeof LEVEL2.flashback] ?? LEVEL2.flashback.plant, g.state.mode))
    g.particles.sparkle(m.x, y, m.z)
    await wait(g, 2.8)
  }
  fb.set(false)
  g.follow.override = null
  g.setTimeOfDay('storm', 0.6)
  g.weather.rainAmount = savedRain
  g.targetSaturation = 0.2 + 0.4 * g.state.heartProgress
}

/** Walking away: a night scene of Ravi and Meena trying to save one plant alone. */
async function nightScene(g: Game): Promise<void> {
  const { people, garden } = g
  const fade = document.createElement('div')
  fade.className = 'title-card'
  fade.innerHTML = '<div class="title-card-inner"><div class="title-kicker">That night…</div></div>'
  g.ui.appendChild(fade)
  await wait(g, 1.2)
  g.setTimeOfDay('night', 0)
  g.player.figure.pose = 'stand'
  g.player.teleport(-6, roadZ(-6) - 1, Math.PI * 0.8)
  const plant = garden.plots.find((p) => p.growing || p.state === 'wilted') ?? garden.plots[4]
  people.ravi.teleport(plant.x - 0.7, plant.z - 0.6, 0.6)
  people.meena.teleport(plant.x + 0.7, plant.z - 0.6, -0.6)
  people.pose(people.ravi, 'kneel')
  people.pose(people.meena, 'kneel')
  g.follow.override = { position: new Vector3(plant.x + 2, groundHeight(plant.x, plant.z) + 2.2, plant.z - 4), lookAt: new Vector3(plant.x, 0.5, plant.z) }
  fade.classList.add('out')
  setTimeout(() => fade.remove(), 700)
  await wait(g, 1.5)
  await g.dialogue.say(LEVEL2.night)
  g.follow.override = null
  g.player.teleport(plant.x, plant.z - 3.2, 0)
  people.pose(people.ravi, 'stand')
  people.pose(people.meena, 'stand')
  g.setTimeOfDay('storm', 1)
}

/** Ravi and Meena replant (or water) some of the damaged plots too. */
function childrenReplant(g: Game, toFix: () => import('../world/plots').Plot[], cleanups: (() => void)[]): void {
  const sprouts = g.state.mode === 'sprouts'
  for (const [kid, delay] of [[g.people.meena, 6], [g.people.ravi, 10]] as const) {
    let cooldown: number = delay
    let busy = false
    cleanups.push(g.onFrame((dt) => {
      if (busy || g.dialogue.active) return
      cooldown -= dt
      if (cooldown > 0) return
      cooldown = 9
      const plot = toFix().find((p) => !p.claimed)
      if (!plot) return
      plot.claimed = true
      busy = true
      kid.walkTo(plot.x + 0.6, plot.z - 0.8, () => {
        kid.face(plot.x, plot.z)
        g.people.pose(kid, sprouts ? 'water' : 'kneel')
        void wait(g, 1.4).then(() => {
          if (sprouts) plot.waterIt()
          else plot.plantSeed()
          plot.claimed = false
          g.particles.dust(plot.x, groundHeight(plot.x, plot.z), plot.z)
          g.people.pose(kid, 'stand')
          busy = false
        })
      })
    }))
  }
}
