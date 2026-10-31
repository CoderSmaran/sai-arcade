import { DAY, WORLD } from '../game/config'
import { STORY } from '../dialogue/lines'
import type { Game } from '../game/Game'
import type { Ending } from '../game/GameState'
import type { Plot } from '../world/plots'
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
 * 2. A storm: keep working through it while gusts knock plants down.
 * 3. After the storm, half the garden is clearly dead. Replant.
 * 4. The reveal: the hidden Steady Heart (your effort), then Bhagavad Gita 2.47.
 */
export async function playDay(g: Game): Promise<void> {
  const { people, garden, state, weather } = g
  const kids = state.mode === 'sprouts'
  const cleanups: (() => void)[] = []
  const g0 = WORLD.garden
  const half = g0.spacing * 2.5 + 0.8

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
  await until(g, () => !g.panelOpen)
  await showIntro(g.ui, state.mode)
  await g.dialogue.say(STORY.intro, people.sarathi)

  // Effort is what counts: planting, replanting, tending bare seedlings, working in the storm.
  let storming = false
  let planted = 0
  cleanups.push(garden.onEvent((e) => {
    if (e === 'planted' || e === 'replanted') {
      planted++
      state.heart(e === 'planted' ? 'plant' : 'replantAfterStorm')
    }
    if (storming && (e === 'planted' || e === 'replanted' || e === 'watered')) state.heart('stormWork')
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
  // 2. The storm: keep working through it. Gusts knock plants down as you go.
  await g.dialogue.say(STORY.storm, people.sarathi)
  storming = true
  g.setTimeOfDay('storm', 2)
  weather.rainAmount = kids ? 0.35 : 1
  weather.lightning = !kids
  wind.value = 0.9
  audio.startLoop('wind', 0.25)
  audio.startLoop('rain', kids ? 0.15 : 0.35)
  let stormLeft = DAY.stormSeconds
  let gust = DAY.gustEvery
  const offStorm = g.onFrame((dt) => {
    if (g.dialogue.active) return
    stormLeft -= dt
    gust -= dt
    if (gust <= 0) {
      gust = DAY.gustEvery
      const standing = garden.plots.filter((p) => p.growing)
      if (standing.length) {
        const p = standing[Math.floor(Math.random() * standing.length)]
        killPlot(g, p)
        g.hud.toast(kids ? 'Whoosh! The wind knocked a plant down. Plant it again!' : 'A gust flattened a plant! Replant it.', 2.4)
      }
    }
    g.hud.setObjective(`${kids ? 'Keep planting in the wind! 🍃' : 'Keep planting through the storm!'} · ⏱ ${Math.max(0, Math.ceil(stormLeft))}s`)
  })
  await until(g, () => stormLeft <= 0 && !g.player.busy)
  offStorm()

  // When the storm ends, half of all the plants are dead, and it's obvious.
  const all = garden.plots.filter((p) => p.state !== 'empty')
  const alreadyDead = all.filter((p) => p.state === 'destroyed').length
  const target = Math.ceil(all.length / 2)
  const alive = all.filter((p) => p.state !== 'destroyed').sort(() => Math.random() - 0.5)
  alive.slice(0, Math.max(0, target - alreadyDead)).forEach((p) => killPlot(g, p))
  const dead = garden.count((p) => p.state === 'destroyed')
  audio.thunder()
  g.hud.setObjective(null)
  storming = false
  g.hud.banner(
    kids
      ? `🍃 The wind knocked down ${dead} of ${all.length} plants!<small>Half the garden fell over.</small>`
      : `🌧️ The storm destroyed ${dead} of ${all.length} plants.<small>Half the garden is gone.</small>`,
    5,
  )

  // The storm passes.
  weather.lightning = false
  const clearing = g.onFrame((dt) => {
    weather.rainAmount = Math.max(0, weather.rainAmount - dt / 3)
    wind.value += (0.15 - wind.value) * Math.min(1, dt)
  })
  cleanups.push(clearing)
  audio.stopLoop('rain')
  audio.stopLoop('wind')
  g.setTimeOfDay('golden', 3)
  // Show the damage from above.
  await cameraPath(g, [{ position: [g0.x - 3, 11, g0.z - 11], lookAt: [g0.x, 0, g0.z], seconds: 3.5 }])
  g.player.figure.pose = 'sad'
  await g.dialogue.say(STORY.afterStorm, people.sarathi)
  g.player.figure.pose = 'stand'
  weather.showRainbow(true)

  // ---------------------------------------------------------------------------
  // 3. Replant what the storm killed (the village children help).
  people.childCans.ravi.visible = people.childCans.meena.visible = true
  people.pose(people.meena, 'stand')
  people.pose(people.ravi, 'stand')
  childrenHelp(g, cleanups)
  let replantLeft = DAY.replantSeconds
  const offReplant = g.onFrame((dt) => {
    if (!g.dialogue.active) replantLeft -= dt
    const n = garden.count((p) => p.state === 'destroyed')
    g.hud.setObjective(`${kids ? 'Plant new ones! 🌱' : 'Replant the dead plants 🥀'} · ${n} left · ⏱ ${Math.max(0, Math.ceil(replantLeft))}s`)
  })
  await until(g, () => (replantLeft <= 0 || garden.count((p) => p.state === 'destroyed') === 0) && !g.player.busy)
  offReplant()
  g.hud.setObjective(null)

  // ---------------------------------------------------------------------------
  // 4. The reveal: fruit was never the score. Your effort was.
  g.setTimeOfDay('sunset', 3)
  const ending: Ending = state.ending
  g.player.frozen = true
  await people.sarathi.walkToAsync(g.player.position.x - 1.1, g.player.position.z + 0.6)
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
  g.player.frozen = false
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
    let busy = false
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
