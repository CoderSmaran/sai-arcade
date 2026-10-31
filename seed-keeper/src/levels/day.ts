import { Vector3 } from 'three'
import { DAY, FRUIT, WORLD } from '../game/config'
import { STORY } from '../dialogue/lines'
import type { Game } from '../game/Game'
import type { Ending } from '../game/GameState'
import type { PlotFate } from '../world/plots'
import { audio } from '../engine/audio'
import { showTitleCard } from '../ui/titleCard'
import { dissolveIntoParticles, showSteadyHeart, showVerse } from '../ui/finale'
import { wind } from '../world/grass'
import { groundHeight } from '../world/terrain'
import { cameraPath, until, wait } from './helpers'

export const LEVEL_NAMES = { sprouts: 'Little Sprouts', gardener: 'Gardener', seeker: 'Seeker' } as const

/**
 * The whole game: one short day in the garden (about three minutes).
 * Plant and water → a storm takes half → choose to replant → the reveal and Bhagavad Gita 2.47.
 * The level (age mode) changes the tone, the difficulty and how much is said, not the story.
 */
export async function playDay(g: Game): Promise<void> {
  const { people, garden, state, weather } = g
  const kids = state.mode === 'sprouts'
  const cleanups: (() => void)[] = []
  const g0 = WORLD.garden
  const half = g0.spacing * 2.5 + 0.8

  // ---------------------------------------------------------------------------
  // Setup: a clear morning at the field. The guide stands by the fence.
  g.setTimeOfDay('morning', 0)
  cleanups.push(g.onFrame(() => (g.targetSaturation = 0.35 + 0.65 * state.heartProgress)))
  people.setVisible(people.cart, false)
  people.setVisible(people.dhanpal, false)
  people.villagers.forEach((v) => people.pose(v, 'sad'))
  people.sarathi.teleport(g0.x - 2.2, g0.z - half - 1.2, 0)
  people.pose(people.sarathi, 'stand')
  people.ravi.teleport(WORLD.banyan.x + 2.4, WORLD.banyan.z + 2.2, Math.PI)
  people.meena.teleport(WORLD.banyan.x + 3.6, WORLD.banyan.z + 1.6, -2.6)
  g.player.teleport(g0.x + 0.5, g0.z - half - 1.6, 0)
  g.follow.yaw = Math.PI
  g.follow.snap(g.player.position.clone().setY(g.player.position.y + 1.1))
  g.kapiBrain.enabled = true
  g.kapiBrain.release()
  g.hud.showFruit(true)
  g.enableGardening(9)

  // Scripted luck: some plots are sure to sprout, the rest are left to chance.
  const fates: PlotFate[] = kids ? ['bloom', 'bloom', 'bloom', 'bloom', 'bloom', 'bloom', 'normal', 'normal', 'normal'] : ['bloom', 'bloom', 'bloom', 'bloom', 'normal', 'normal', 'normal', 'normal', 'normal']
  ;[...garden.plots].sort(() => Math.random() - 0.5).forEach((p, i) => (p.fate = fates[i] ?? 'normal'))

  await until(g, () => !g.panelOpen)
  await showTitleCard(g.ui, LEVEL_NAMES[state.mode], 'The Seed Keeper')
  await g.dialogue.say(STORY.intro, people.sarathi)

  // ---------------------------------------------------------------------------
  // 1. Plant and water. Some seeds sprout and some don't, however well they're tended.
  let elapsed = 0
  let complained = false
  cleanups.push(g.onFrame((dt) => {
    if (!g.dialogue.active) elapsed += dt
    const need = garden.plots.some((p) => p.state === 'empty') && state.seeds > 0 ? (kids ? 'Plant the seeds 🫘' : 'Plant the seeds') : kids ? 'Water the seeds 💧' : 'Water the seeds'
    g.hud.setObjective(`${need} · ${kids ? 'Grow 20 fruit! 🍎' : 'Grow 20 fruit'} (${state.fruit}/${FRUIT.goal})`)
  }))
  cleanups.push(garden.onEvent((e) => {
    if (e === 'stayedBare' && !complained && garden.count((p) => p.growing) > 0) {
      complained = true
      void g.dialogue.queue(() => g.dialogue.say(STORY.bare, people.sarathi))
    }
  }))
  await until(g, () => (state.fruit >= DAY.growTarget || elapsed >= DAY.growMaxSeconds) && !g.player.busy && !g.dialogue.active)
  cleanups.splice(1).forEach((fn) => fn())

  // ---------------------------------------------------------------------------
  // 2. The storm (in Little Sprouts, just a big wind). Effort is real; the outcome is not ours.
  await g.dialogue.say(STORY.storm, people.sarathi)
  g.setTimeOfDay('storm', 2)
  weather.rainAmount = kids ? 0.1 : 1
  weather.lightning = !kids
  wind.value = kids ? 0.7 : 0.95
  audio.startLoop('wind', 0.25)
  if (!kids) audio.startLoop('rain', 0.35)
  garden.storm = true
  const offProtect = garden.onEvent((e) => {
    if (e === 'covered' || e === 'tied') state.heart('protectPlant')
  })
  let left = kids ? DAY.stormSecondsKids : DAY.stormSeconds
  const offTimer = g.onFrame((dt) => {
    if (!g.dialogue.active) left -= dt
    const secs = Math.max(0, Math.ceil(left))
    g.hud.setObjective(kids ? `Help the plants in the wind! 🍃 ${secs}s` : `Storm! ⏱ ${secs}s · cover the seedlings, tie the tall plants`)
  })
  await wait(g, 2)
  weather.knockPots()
  await until(g, () => left <= 0 && !g.player.busy)
  offTimer()
  offProtect()
  garden.storm = false
  g.hud.setObjective(null)

  // Whatever was done, about half the garden is lost.
  audio.thunder()
  const living = garden.plots.filter((p) => p.state !== 'empty')
  const lost = [...living].sort(() => Math.random() - 0.5).slice(0, Math.ceil(living.length / 2))
  for (const p of lost) {
    if (kids) p.setState('wilted') // nothing is ever destroyed for little kids
    else p.destroy()
    g.particles.leaves(p.x, groundHeight(p.x, p.z), p.z)
  }
  for (const p of garden.plots) p.uncover()
  state.setFruit(Math.round(state.fruit * 0.5))
  await wait(g, 1.2)

  // ---------------------------------------------------------------------------
  // 3. The low moment, and the choice.
  g.player.frozen = true
  g.player.figure.pose = 'sad'
  g.kapiBrain.script()
  people.kapi.walkTo(g.player.position.x + 0.9, g.player.position.z + 0.4, () => (people.kapiModel.action = 'curl'))
  await people.sarathi.walkToAsync(g.player.position.x - 1.1, g.player.position.z + 0.3)
  await g.dialogue.say(STORY.afterStorm, people.sarathi)

  let prompt = STORY.choice.prompt
  let walkedAway = false
  for (;;) {
    const options = kids ? STORY.choice.kidsChoices : STORY.choice.choices.filter((c) => !(walkedAway && c.id === 'leave'))
    const pick = await g.dialogue.choose(prompt, options, people.sarathi)
    if (pick === 'replant') break
    prompt = STORY.choice.again
    if (pick === 'leave') {
      walkedAway = true
      // The children keep trying alone.
      const plot = lost[0] ?? garden.plots[4]
      people.meena.teleport(plot.x + 0.7, plot.z - 0.6, -0.6)
      people.ravi.teleport(plot.x - 0.7, plot.z - 0.6, 0.6)
      people.pose(people.meena, 'kneel')
      people.pose(people.ravi, 'kneel')
      g.player.teleport(g0.x, g0.z - half - 4, 0)
      g.follow.override = { position: new Vector3(plot.x + 2, groundHeight(plot.x, plot.z) + 2.2, plot.z - 4), lookAt: new Vector3(plot.x, 0.5, plot.z) }
      await wait(g, 1)
      await g.dialogue.say(STORY.walkedAway)
      g.follow.override = null
    } else await wait(g, 1.5)
  }

  // ---------------------------------------------------------------------------
  // 4. Replant in the rain, with the children.
  g.player.figure.pose = 'stand'
  g.player.frozen = false
  g.kapiBrain.release()
  await g.dialogue.say(STORY.replant, people.sarathi)
  people.pose(people.sarathi, 'stand')
  people.childCans.ravi.visible = people.childCans.meena.visible = true
  people.pose(people.meena, 'stand')
  people.pose(people.ravi, 'stand')
  const toFix = () => garden.plots.filter((p) => (kids ? p.state === 'wilted' : p.state === 'destroyed'))
  if (!kids) {
    state.seeds = toFix().length
    state.changed()
  }
  let replantTime = 0
  cleanups.push(g.onFrame((dt) => {
    replantTime += dt
    const n = toFix().length
    g.hud.setObjective(kids ? `Give the droopy plants water 💧 (${n} left)` : `Replant the garden (${n} left)`)
    // The rain waters fresh seeds for you.
    for (const p of garden.plots) if (p.state === 'planted' && !p.bare) p.waterIt()
  }))
  childrenHelp(g, toFix, cleanups)
  await until(g, () => (toFix().length === 0 || replantTime > DAY.replantMaxSeconds) && !g.player.busy)
  // Anything left, the children finish.
  for (const p of toFix()) {
    if (kids) p.waterIt()
    else p.plantSeed()
  }
  cleanups.splice(1).forEach((fn) => fn())
  g.hud.setObjective(null)

  // The storm clears; a rainbow.
  weather.lightning = false
  const clearing = g.onFrame((dt) => {
    weather.rainAmount = Math.max(0, weather.rainAmount - dt / 3)
    wind.value += (0.15 - wind.value) * Math.min(1, dt)
  })
  audio.stopLoop('rain')
  audio.stopLoop('wind')
  g.setTimeOfDay('sunset', 4)
  weather.showRainbow(true)
  await wait(g, 2.5)
  clearing()

  // ---------------------------------------------------------------------------
  // 5. The reveal: the Fruit Counter was never the real score.
  if (state.fruit >= FRUIT.goal) state.setFruit(FRUIT.hardCap)
  const ending: Ending = state.ending
  g.player.frozen = true
  g.player.figure.pose = 'sad'
  await g.dialogue.say(STORY.short)
  await people.sarathi.walkToAsync(g.player.position.x - 1.1, g.player.position.z + 0.6)
  g.player.figure.pose = 'stand'
  await g.dialogue.say(STORY.reveal.slice(0, 1), people.sarathi)
  people.pose(people.sarathi, 'offer')
  audio.chime()
  dissolveIntoParticles(g.ui, document.querySelector('.hud-card.fruit'))
  g.hud.dissolveFruit()
  g.hud.showTools(false)
  for (let i = 0; i < 4; i++) g.particles.sparkle(g.player.position.x + (Math.random() - 0.5) * 2, g.player.position.y + 0.5, g.player.position.z + (Math.random() - 0.5) * 2)
  await wait(g, 1)
  people.pose(people.sarathi, 'stand')
  await g.dialogue.say(STORY.reveal.slice(1), people.sarathi)
  audio.heart()
  await showSteadyHeart(g.ui, state.steadyHeart, ending, state.mode)

  // The village answers, as much as the Steady Heart allows.
  const working = ending === 'livingGarden' ? 6 : ending === 'newShoots' ? 3 : 0
  people.villagers.forEach((v, i) => people.pose(v, i < working ? 'work' : 'sad'))
  people.pose(people.meena, 'kneel')
  people.pose(people.ravi, 'kneel')
  g.targetSaturation = ending === 'livingGarden' ? 1 : ending === 'newShoots' ? 0.8 : 0.6
  cleanups.forEach((fn) => fn())
  await cameraPath(g, [{ position: [g0.x - 10, 9, g0.z + 13], lookAt: [g0.x, 0, g0.z], seconds: 3 }])

  // The one message.
  await g.dialogue.say(STORY.verseIntro, people.sarathi)
  await showVerse(g.ui, state.mode)
  await g.dialogue.say([STORY.endings[ending]], people.sarathi)
  g.player.frozen = false
}

/** The two village children replant (or water) damaged plots alongside you. */
function childrenHelp(g: Game, toFix: () => import('../world/plots').Plot[], cleanups: (() => void)[]): void {
  const kids = g.state.mode === 'sprouts'
  for (const [kid, delay] of [[g.people.meena, 3], [g.people.ravi, 6]] as const) {
    let cooldown: number = delay
    let busy = false
    cleanups.push(g.onFrame((dt) => {
      if (busy || g.dialogue.active) return
      cooldown -= dt
      if (cooldown > 0) return
      cooldown = 6
      const plot = toFix().find((p) => !p.claimed)
      if (!plot) return
      plot.claimed = true
      busy = true
      kid.walkTo(plot.x + 0.6, plot.z - 0.8, () => {
        kid.face(plot.x, plot.z)
        g.people.pose(kid, kids ? 'water' : 'kneel')
        void wait(g, 1.2).then(() => {
          if (kids) plot.waterIt()
          else if (plot.state === 'destroyed') plot.plantSeed()
          plot.claimed = false
          g.particles.dust(plot.x, groundHeight(plot.x, plot.z), plot.z)
          g.people.pose(kid, 'stand')
          busy = false
        })
      })
    }))
  }
}
