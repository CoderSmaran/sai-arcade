import { Vector3 } from 'three'
import { FRUIT, WORLD } from '../game/config'
import { LEVEL4, GITA_QUOTES } from '../dialogue/lines'
import type { Game } from '../game/Game'
import type { Ending } from '../game/GameState'
import { audio } from '../engine/audio'
import { showTitleCard } from '../ui/titleCard'
import { dissolveIntoParticles, showSteadyHeart, showVerse } from '../ui/finale'
import { groundHeight, roadZ } from '../world/terrain'
import { cameraPath, until, wait } from './helpers'
import { calmWeather, prepareGardenFor } from './setup'
import type { Level } from './types'

/** Fruit per harvested plant: the counter always lands short of 100 (it's also hard-capped). */
const PER_PLANT = 3

/**
 * Level 4 — The Harvest (about 2 minutes), the reveal, the verse, and the ending.
 */
export const level4: Level = {
  id: 4,
  kicker: 'Level 4',
  title: 'The Harvest',
  async run(g) {
    const { people, garden, state } = g
    const sprouts = state.mode === 'sprouts'
    const cleanups: (() => void)[] = []
    prepareGardenFor(g, 4)
    calmWeather(g)
    const ending: Ending = state.ending
    const g0 = WORLD.garden
    const half = g0.spacing * 2.5 + 0.8

    // --- Scene: festival sunset, lanterns and marigolds, villagers gathered by the field.
    g.setTimeOfDay('sunset', 3)
    g.targetSaturation = 0.4 + 0.6 * state.heartProgress
    g.festival.visible = true
    garden.weedsEnabled = false
    garden.harvest = true
    for (const p of garden.plots) {
      if (p.state === 'empty' || p.state === 'destroyed') continue
      p.setState('fruiting')
      p.harvested = false
      p.refresh()
    }
    const gathered = ending === 'livingGarden' ? 6 : ending === 'newShoots' ? 4 : 2
    people.villagers.forEach((v, i) => {
      if (i < gathered) {
        const a = (i / gathered) * Math.PI - Math.PI / 2
        v.teleport(g0.x + Math.sin(a) * (half + 1.6), g0.z + half + 1.2 - Math.abs(Math.cos(a)) * 2, Math.PI)
        people.pose(v, 'stand')
      } else people.pose(v, 'sad')
    })
    people.tulsi.teleport(g0.x - half - 1.2, g0.z + 2, Math.PI / 2)
    people.pose(people.tulsi, 'stand')
    people.sarathi.teleport(g0.x - half - 1.4, g0.z - 1.5, Math.PI / 2)
    people.pose(people.sarathi, 'stand')
    people.childCans.ravi.visible = people.childCans.meena.visible = false
    people.meena.follow(g.player, 1.9, 1.3)
    people.ravi.follow(g.player, 1.9, -1.3)
    if (state.flags.has('dhanpalFarming')) {
      people.setVisible(people.dhanpal, true)
      people.dhanpal.teleport(g0.x + half + 1.2, g0.z + 1, -Math.PI / 2)
      people.pose(people.dhanpal, 'stand')
    } else {
      people.setVisible(people.dhanpal, false)
      people.setVisible(people.cart, false)
    }
    g.kapiBrain.enabled = true
    g.kapiBrain.release()
    g.player.teleport(g0.x, g0.z - half + 0.8, 0)
    g.follow.yaw = Math.PI

    await showTitleCard(g.ui, this.kicker, this.title, 3, GITA_QUOTES[this.id])
    await g.dialogue.say(LEVEL4.start, people.sarathi)

    // --- Harvest: pick fruit, hand baskets to neighbours.
    let baskets = 0
    let gifts = 0
    cleanups.push(garden.onEvent((e) => {
      if (e !== 'harvested') return
      state.addFruit(PER_PLANT)
      baskets++
    }))
    people.villagers.slice(0, gathered).forEach((v, i) => {
      const id = `basket:${i}`
      g.interaction.add({
        id,
        position: v.position,
        radius: 0.6,
        priority: 1,
        hit: [v.model.root],
        label: () => (baskets > 0 ? 'Hand them a basket' : null),
        act: () => {
          baskets--
          audio.heart()
          people.pose(v, 'cheer')
          void wait(g, 2).then(() => people.pose(v, 'stand'))
          // Helping neighbours is sincere effort too (counted twice at most).
          if (gifts++ < 2) state.heart('helpVillager')
          state.remember('help', v.position.x, v.position.z)
        },
      })
      cleanups.push(() => g.interaction.remove(id))
    })
    const toPick = () => garden.count((p) => p.state === 'fruiting' && !p.harvested)
    let elapsed = 0
    cleanups.push(g.onFrame((dt) => {
      elapsed += dt
      const n = toPick()
      g.hud.setObjective(
        baskets > 0 && n === 0
          ? (sprouts ? 'Give your baskets to the neighbours! 🧺' : 'Hand your baskets to the neighbours.')
          : sprouts ? `Pick the fruit! 🍎 (${n} plants left)` : `Pick the fruit (${n} left) and hand baskets to your neighbours.`,
      )
    }))
    const total = garden.count((p) => p.state === 'fruiting')
    await until(g, () => ((toPick() === 0 && (baskets === 0 || elapsed > 150)) || (elapsed > 120 && toPick() <= total / 2)) && !g.player.busy && !g.dialogue.active)
    cleanups.forEach((fn) => fn())
    garden.harvest = false
    g.hud.setObjective(null)
    // The counter always lands short of the goal.
    if (state.fruit >= FRUIT.goal) state.setFruit(FRUIT.hardCap)

    // --- Disappointment
    await wait(g, 0.8)
    g.player.frozen = true
    g.player.figure.pose = 'sad'
    await g.dialogue.say(LEVEL4.short)

    // --- The reveal: Sarathi taps the Fruit Counter and it dissolves into light.
    await people.sarathi.walkToAsync(g.player.position.x - 1.1, g.player.position.z + 0.6)
    g.player.figure.pose = 'stand'
    await g.dialogue.say(LEVEL4.reveal.slice(0, 1), people.sarathi)
    people.pose(people.sarathi, 'offer')
    audio.chime()
    dissolveIntoParticles(g.ui, document.querySelector('.hud-card.fruit'))
    g.hud.dissolveFruit()
    g.hud.showTools(false)
    for (let i = 0; i < 4; i++) g.particles.sparkle(g.player.position.x + (Math.random() - 0.5) * 2, g.player.position.y + 0.5, g.player.position.z + (Math.random() - 0.5) * 2)
    await wait(g, 1.2)
    people.pose(people.sarathi, 'stand')
    await g.dialogue.say(LEVEL4.reveal.slice(1), people.sarathi)
    audio.heart()
    await showSteadyHeart(g.ui, state.steadyHeart, ending, state.mode)

    // --- The village changes, as much as the Steady Heart allows.
    arrangeEnding(g, ending)
    g.targetSaturation = ending === 'livingGarden' ? 1 : ending === 'newShoots' ? 0.8 : 0.6
    const jar = WORLD.hut
    await cameraPath(g, [
      { position: [g0.x - 10, 9, g0.z + 14], lookAt: [g0.x, 0, g0.z], seconds: 3 },
      { position: [jar.x + 4, 3, jar.z + 7], lookAt: [jar.x + 1.2, 1, jar.z + 3], seconds: 2.6 },
      { position: [g0.x + 14, 8, g0.z - 6], lookAt: [g0.x + 2, 0, g0.z], seconds: 2.6 },
    ])

    // --- The verse, over the sunset.
    g.follow.override = { position: new Vector3(g.player.position.x - 3, g.player.position.y + 2.2, g.player.position.z - 4), lookAt: new Vector3(40, 6, 10) }
    await g.dialogue.say(LEVEL4.verseIntro, people.sarathi)
    await showVerse(g.ui, state.mode)
    g.follow.override = null
    await g.dialogue.say([LEVEL4.endings[ending]], people.sarathi)

    // --- Farewell: Sarathi plays his flute and walks off down the road.
    people.pose(people.sarathi, 'flute')
    const phrase = audio.flutePhrase()
    await g.dialogue.say(LEVEL4.farewell, people.sarathi)
    await wait(g, Math.min(3, phrase))
    people.pose(people.sarathi, 'stand')
    people.sarathi.walkTo(-24, roadZ(-24), () => people.setVisible(people.sarathi, false))
    g.follow.override = { position: new Vector3(g0.x - 6, 4, g0.z - 12), lookAt: new Vector3(-16, 1, roadZ(-16)) }
    await wait(g, 5)

    // --- Final shot: Mitra handing seeds to Ravi and Meena.
    const p = g.player.position
    people.meena.stop()
    people.ravi.stop()
    people.meena.teleport(p.x + 0.8, p.z + 1.4, Math.PI)
    people.ravi.teleport(p.x - 0.8, p.z + 1.4, Math.PI)
    g.player.faceTowards(p.x, p.z + 2)
    g.player.figure.pose = 'offer'
    g.follow.override = { position: new Vector3(p.x + 3, p.y + 1.8, p.z + 0.6), lookAt: new Vector3(p.x, p.y + 0.9, p.z + 0.7) }
    await g.dialogue.say(LEVEL4.handSeeds)
    await wait(g, 1.5)
    g.player.figure.pose = 'stand'
    g.follow.override = null
    g.player.frozen = false
  },
}

/** Set the stage for the ending sweep: how much of the village has come back to life. */
function arrangeEnding(g: Game, ending: Ending): void {
  const { people } = g
  const g0 = WORLD.garden
  const half = g0.spacing * 2.5 + 0.8
  // Children always plant their own row.
  people.meena.stop()
  people.ravi.stop()
  people.meena.teleport(g0.x + 1.3, g0.z + half - 0.6, Math.PI)
  people.ravi.teleport(g0.x - 1.3, g0.z + half - 0.6, Math.PI)
  people.pose(people.meena, 'kneel')
  people.pose(people.ravi, 'kneel')
  // Tulsi's jar is refilled.
  const jar = WORLD.hut
  g.particles.sparkle(jar.x + 1.2, groundHeight(jar.x, jar.z) + 1, jar.z + 3)
  const working = ending === 'livingGarden' ? 6 : ending === 'newShoots' ? 4 : 0
  people.villagers.forEach((v, i) => people.pose(v, i < working ? 'work' : ending === 'firstSeed' ? 'sad' : 'stand'))
  if (ending === 'firstSeed') {
    // Tulsi isn't sure yet.
    people.pose(people.tulsi, 'stand')
  } else {
    people.pose(people.tulsi, 'cheer')
  }
  if (ending === 'livingGarden') {
    if (g.state.flags.has('dhanpalFarming')) people.pose(people.dhanpal, 'work')
    // Kapi rides calmly on Mitra's shoulder.
    g.kapiBrain.script()
    people.kapi.stop()
    people.kapiModel.action = 'idle'
    people.kapiModel.root.scale.setScalar(0.62)
    // (Set the model directly after the actor update, so it isn't pulled back to the ground.)
    g.onFrame(() => {
      const pp = g.player.position
      const h = g.player.heading
      people.kapiModel.root.position.set(pp.x + Math.cos(h) * 0.32, pp.y + 1.05, pp.z - Math.sin(h) * 0.32)
      people.kapiModel.root.rotation.y = h
      people.kapiModel.mood = 1
    })
  }
}
