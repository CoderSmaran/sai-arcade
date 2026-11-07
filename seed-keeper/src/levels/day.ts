import { Vector3 } from 'three'
import { DAY, WORLD } from '../game/config'
import { STORY, VERSE } from '../dialogue/lines'
import type { Game } from '../game/Game'
import type { Ending } from '../game/GameState'
import type { Plot } from '../world/plots'
import type { Actor } from '../characters/actor'
import { audio } from '../engine/audio'
import { showIntro } from '../ui/intro'
import { dissolveIntoParticles, showSteadyHeart, showVerse } from '../ui/finale'
import { wind } from '../world/grass'
import { groundHeight } from '../world/terrain'
import { cameraPath, until, wait } from './helpers'

export const LEVEL_NAMES = { sprouts: 'Little Sprouts', gardener: 'Gardener', seeker: 'Seeker' } as const

/**
 * The whole game: one short day in the garden (about three minutes).
 * 1. Plant as many seeds as you can (some sprout, some don't).
 * 2. A storm you can only watch: half the garden is destroyed, one plant at a time.
 * 3. Then you put in the work and replant.
 * Bhagavad Gita 2.47 stays on screen through the storm and the replanting.
 * 4. The reveal: the hidden Steady Heart (your effort), then Bhagavad Gita 2.47.
 */
export async function playDay(g: Game): Promise<void> {
  const { people, garden, state, weather } = g
  const kids = state.mode === 'sprouts'
  const cleanups: (() => void)[] = []
  const g0 = WORLD.garden
  const half = g0.spacing * 2.5 + 0.8
  /** Scenes and screens lock Mitra: no walking and no gardening behind them. */
  const lock = (locked: boolean) => {
    g.player.frozen = locked
    g.interaction.enabled = !locked
    if (locked) g.hud.setPrompt(null)
  }

  // ---------------------------------------------------------------------------
  // Setup: a clear morning at a big, empty field.
  g.setTimeOfDay('morning', 0)
  cleanups.push(g.onFrame(() => (g.targetSaturation = 0.4 + 0.6 * state.heartProgress)))
  people.setVisible(people.cart, false)
  people.setVisible(people.dhanpal, false)
  people.villagers.forEach((v) => people.pose(v, 'sad'))
  people.sarathi.teleport(g0.x - 2.2, g0.z - half - 1.2, 0)
  people.pose(people.sarathi, 'stand')
  people.ravi.teleport(WORLD.banyan.x + 2.4, WORLD.banyan.z + 2.2, Math.PI)
  people.meena.teleport(WORLD.banyan.x + 3.6, WORLD.banyan.z + 1.6, -2.6)
  garden.resize(DAY.fieldSize)
  g.refreshPlotInteractions()
  // Little Sprouts get luckier seeds; everyone else gets ordinary luck (about 60% sprout).
  for (const p of garden.plots) p.fate = kids && Math.random() < 0.5 ? 'bloom' : 'normal'
  g.player.teleport(g0.x + 0.5, g0.z - half - 1.6, 0)
  g.follow.yaw = Math.PI
  g.follow.snap(g.player.position.clone().setY(g.player.position.y + 1.1))
  g.kapiBrain.enabled = true
  g.kapiBrain.release()
  g.hud.showFruit(true)
  g.enableGardening(0)

  // The opening message: focus on the effort, not the outcome.
  lock(true)
  await until(g, () => !g.panelOpen)
  await showIntro(g.ui, state.mode)
  await g.dialogue.say(STORY.intro, people.sarathi)
  lock(false)

  // Effort is what counts: planting, tending bare seedlings, and replanting after the storm.
  let planted = 0
  cleanups.push(garden.onEvent((e) => {
    if (e === 'planted' || e === 'replanted') {
      planted++
      state.heart(e === 'planted' ? 'plant' : 'replantAfterStorm')
    }
  }))

  // ---------------------------------------------------------------------------
  // 1. Calm planting.
  let left = DAY.calmSeconds
  let explained = false
  const offCalm = g.onFrame((dt) => {
    if (!g.dialogue.active) left -= dt
    g.hud.setObjective(`${kids ? 'Plant lots of seeds! 🌱' : 'Plant as many seeds as you can'} · ${planted} planted · ⏱ ${Math.max(0, Math.ceil(left))}s`)
  })
  const offBare = garden.onEvent((e) => {
    if (e === 'stayedBare' && !explained) {
      explained = true
      void g.dialogue.queue(() => g.dialogue.say(STORY.bare, people.sarathi))
    }
  })
  await until(g, () => left <= 0 && !g.player.busy && !g.dialogue.active)
  offCalm()
  offBare()

  // ---------------------------------------------------------------------------
  // 2. The storm. Nothing can be done: you can only watch half the garden be destroyed.
  //    Bhagavad Gita 2.47 stays on screen the whole time.
  await g.dialogue.say(STORY.storm, people.sarathi)
  lock(true)
  g.setTimeOfDay('storm', 2)
  weather.rainAmount = kids ? 0.35 : 1
  weather.lightning = !kids
  wind.value = 0.95
  audio.startLoop('wind', 0.28)
  audio.startLoop('rain', kids ? 0.15 : 0.38)
  g.follow.override = { position: new Vector3(g0.x - 3, 10, g0.z - 12), lookAt: new Vector3(g0.x, 0, g0.z) }
  let stormLeft = DAY.stormSeconds
  const offStormTimer = g.onFrame((dt) => {
    stormLeft -= dt
    const secs = Math.max(0, Math.ceil(stormLeft))
    g.hud.setObjective(kids ? `A big wind is here. We can only watch… 🍃 · ⏱ ${secs}s` : `The storm is here. There is nothing you can do but watch. · ⏱ ${secs}s`)
  })
  g.hud.showVerseCaption(true)
  // "Stand with me": the guide comes over to you.
  void walkInto(people.sarathi, g.player.position.x - 1.1, g.player.position.z + 0.3)

  // Half of everything planted is destroyed, one plant after another.
  const all = garden.plots.filter((p) => p.state !== 'empty')
  const victims = [...all].sort(() => Math.random() - 0.5).slice(0, Math.ceil(all.length / 2))
  // The whole storm lasts DAY.stormSeconds: a moment to build, the destruction, a moment after.
  const step = (DAY.stormSeconds - 2) / Math.max(1, victims.length)
  await wait(g, 1.5)
  // The village children wait just out of shot, ready to help afterwards.
  people.meena.teleport(g0.x + 1.5, g0.z - half - 7, 0)
  people.ravi.teleport(g0.x - 1.5, g0.z - half - 7, 0)
  if (!victims.length) await wait(g, DAY.stormSeconds - 2) // nothing planted: the storm still takes its time
  for (const p of victims) {
    killPlot(g, p)
    await wait(g, step)
  }
  await wait(g, 0.5)

  // The storm passes. The damage is plain to see.
  offStormTimer()
  g.hud.showVerseCaption(false)
  const dead = garden.count((p) => p.state === 'destroyed')
  if (!kids) audio.thunder() // nothing scary for little kids
  g.hud.setObjective(null)
  g.hud.banner(
    (!all.length
      ? '🌧️ The storm passed over an empty field.'
      : kids
      ? `🍃 The wind knocked down ${dead} of ${all.length} plants!<small>Half the garden fell over.</small>`
      : `🌧️ The storm destroyed ${dead} of ${all.length} plants.<small>Half the garden is gone.</small>`) +
      `<small class="banner-verse">“${VERSE.english}” — ${VERSE.reference}</small>`,
    7,
  )
  weather.lightning = false
  const clearing = g.onFrame((dt) => {
    weather.rainAmount = Math.max(0, weather.rainAmount - dt / 3)
    wind.value += (0.15 - wind.value) * Math.min(1, dt)
  })
  cleanups.push(clearing)
  audio.stopLoop('rain')
  audio.stopLoop('wind')
  g.setTimeOfDay('golden', 3)
  await wait(g, 4)
  g.follow.override = null
  g.player.figure.pose = 'sad'
  await g.dialogue.say(STORY.afterStorm, people.sarathi)
  g.player.figure.pose = 'stand'
  lock(false)
  weather.showRainbow(true)

  // ---------------------------------------------------------------------------
  // 3. Now put in the work: replant what the storm killed (the village children help).
  people.childCans.ravi.visible = people.childCans.meena.visible = true
  people.pose(people.meena, 'stand')
  people.pose(people.ravi, 'stand')
  childrenHelp(g, cleanups)
  g.hud.showVerseTop(true)
  let replantLeft = DAY.replantSeconds
  const offReplant = g.onFrame((dt) => {
    if (!g.dialogue.active) replantLeft -= dt
    const n = garden.count((p) => p.state === 'destroyed')
    g.hud.setObjective(`${kids ? 'Plant new ones! 🌱' : 'Put in the work: replant the dead plants 🥀'} · ${n} left · ⏱ ${Math.max(0, Math.ceil(replantLeft))}s`)
  })
  await until(g, () => (replantLeft <= 0 || garden.count((p) => p.state === 'destroyed') === 0) && !g.player.busy)
  offReplant()
  g.hud.showVerseTop(false)
  g.hud.setObjective(null)

  // ---------------------------------------------------------------------------
  // 4. The reveal: fruit was never the score. Your effort was.
  g.setTimeOfDay('sunset', 3)
  const ending: Ending = state.ending
  lock(true)
  await walkInto(people.sarathi, g.player.position.x - 1.1, g.player.position.z + 0.6)
  await g.dialogue.say(STORY.reveal.slice(0, 1), people.sarathi)
  people.pose(people.sarathi, 'offer')
  audio.chime()
  dissolveIntoParticles(g.ui, document.querySelector('.hud-card.fruit'))
  g.hud.dissolveFruit()
  for (let i = 0; i < 4; i++) g.particles.sparkle(g.player.position.x + (Math.random() - 0.5) * 2, g.player.position.y + 0.5, g.player.position.z + (Math.random() - 0.5) * 2)
  await wait(g, 1)
  people.pose(people.sarathi, 'stand')
  await g.dialogue.say(STORY.reveal.slice(1), people.sarathi)
  audio.heart()
  await showSteadyHeart(g.ui, state.steadyHeart, ending, state.mode)

  // The village answers, as much as the effort allows.
  const working = ending === 'livingGarden' ? 6 : ending === 'newShoots' ? 3 : 0
  people.villagers.forEach((v, i) => people.pose(v, i < working ? 'work' : 'sad'))
  g.targetSaturation = ending === 'livingGarden' ? 1 : ending === 'newShoots' ? 0.8 : 0.6
  cleanups.forEach((fn) => fn())
  await cameraPath(g, [{ position: [g0.x - 10, 9, g0.z + 13], lookAt: [g0.x, 0, g0.z], seconds: 3 }])

  // The one message.
  await g.dialogue.say(STORY.verseIntro, people.sarathi)
  await showVerse(g.ui, state.mode)
  await g.dialogue.say([STORY.endings[ending]], people.sarathi)
  // Mitra stays locked: the end screen comes next.
}

/** Walk someone to a spot, going through the field's gate if the fence is in the way. */
async function walkInto(actor: Actor, x: number, z: number): Promise<void> {
  const g0 = WORLD.garden
  const half = g0.spacing * 2.5 + 0.8
  const inField = (px: number, pz: number) => Math.abs(px - g0.x) < half && Math.abs(pz - g0.z) < half
  const fromInside = inField(actor.position.x, actor.position.z)
  if (fromInside !== inField(x, z)) {
    const [first, second] = fromInside ? [0.9, -0.9] : [-0.9, 0.9]
    await actor.walkToAsync(g0.x, g0.z - half + first, true)
    await actor.walkToAsync(g0.x, g0.z - half + second, true)
  }
  await actor.walkToAsync(x, z, true)
}

/** A plant is killed by the storm: flattened, darkened, marked 🥀, with a burst of leaves. */
function killPlot(g: Game, p: Plot): void {
  p.destroy()
  const y = groundHeight(p.x, p.z)
  g.particles.leaves(p.x, y, p.z)
  g.particles.burst(p.x, y + 0.4, p.z, { count: 10, color: [0x5a4632, 0x3a2a1a], speed: 1.4, up: 1.6, life: 0.8 })
  audio.dig()
}

/** The two village children replant storm-killed plots alongside you. */
function childrenHelp(g: Game, cleanups: (() => void)[]): void {
  for (const [kid, delay] of [[g.people.meena, 4], [g.people.ravi, 7]] as const) {
    let cooldown: number = delay
    // Come in through the gate first, so they never get stuck behind the fence.
    let busy = true
    void walkInto(kid, g.garden.plots[12].x, g.garden.plots[12].z - 2).then(() => (busy = false))
    cleanups.push(g.onFrame((dt) => {
      if (busy || g.dialogue.active) return
      cooldown -= dt
      if (cooldown > 0) return
      cooldown = 7
      const plot = g.garden.plots.find((p) => p.state === 'destroyed' && !p.claimed && Math.hypot(p.x - g.player.position.x, p.z - g.player.position.z) > 2)
      if (!plot) return
      plot.claimed = true
      busy = true
      kid.walkTo(plot.x + 0.6, plot.z - 0.8, () => {
        if (plot.state !== 'destroyed') {
          // You got there first.
          plot.claimed = false
          busy = false
          return
        }
        kid.face(plot.x, plot.z)
        g.people.pose(kid, 'kneel')
        void wait(g, 1.2).then(() => {
          if (plot.state === 'destroyed') {
            plot.plantSeed()
            plot.waterIt()
          }
          plot.claimed = false
          g.particles.dust(plot.x, groundHeight(plot.x, plot.z), plot.z)
          g.people.pose(kid, 'stand')
          busy = false
        })
      })
    }))
  }
}
