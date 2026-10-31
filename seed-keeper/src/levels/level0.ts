import { WORLD } from '../game/config'
import { roadZ } from '../world/terrain'
import { LEVEL0, GITA_QUOTES } from '../dialogue/lines'
import { showTitleCard } from '../ui/titleCard'
import { cameraPath, until, wait } from './helpers'
import { fluteWhileNear, talkTo } from './common'
import type { Level } from './types'

/**
 * Prologue — The Empty Jar (about 1 minute).
 * Grey, dry morning. Teaches walking and talking: meet Grandmother Tulsi (seeds) and Sarathi (a promise).
 */
export const level0: Level = {
  id: 0,
  kicker: 'Prologue',
  title: 'The Empty Jar',
  async run(g) {
    const { people } = g
    const garden = WORLD.garden

    // --- Scene setup: drained colour, idle villagers, Sarathi on the fence
    g.setTimeOfDay('dawn', 0)
    g.targetSaturation = 0.12
    g.hud.showFruit(false)
    g.hud.showTools(false)
    g.player.can.visible = false
    g.gardeningEnabled = false
    g.player.teleport(-17, roadZ(-17), Math.PI / 2)
    g.follow.yaw = -Math.PI / 2
    g.follow.snap(g.player.position.clone().setY(g.player.position.y + 1.1))
    people.villagers.forEach((v) => people.pose(v, 'sad'))
    people.pose(people.ravi, 'sad')
    people.pose(people.meena, 'sad')
    people.setVisible(people.cart, false)
    people.setVisible(people.dhanpal, false)
    const fenceX = garden.x - (garden.spacing * 2.5 + 0.8)
    people.sarathi.teleport(fenceX, garden.z - 3, Math.PI / 2)
    people.pose(people.sarathi, 'flute', 0.75)
    people.kapi.teleport(fenceX + 0.2, garden.z - 1.7, Math.PI / 2)
    g.kapiBrain.enabled = false
    g.kapiBrain.script()
    const stopFlute = fluteWhileNear(g)

    await until(g, () => !g.panelOpen)
    await showTitleCard(g.ui, this.kicker, this.title, 3, GITA_QUOTES[this.id])
    await g.dialogue.say(LEVEL0.opening)

    // --- Walk to Grandmother Tulsi
    const mobile = window.matchMedia('(pointer: coarse)').matches
    g.hud.setObjective(g.state.mode === 'sprouts' ? 'Go and see Grandmother 👵🏽' : `Walk to Grandmother's hut${mobile ? ' (use the joystick or tap the ground)' : ' (WASD / arrow keys)'}`)
    await talkTo(g, 'tulsi', people.tulsi, 'Talk to Grandmother')
    g.hud.setObjective(null)
    await g.dialogue.say(LEVEL0.tulsi, people.tulsi)
    g.giveTools(9)

    // --- Follow the flute to Sarathi
    g.hud.setObjective(g.state.mode === 'sprouts' ? 'Someone is playing music by the field 🎶' : 'Someone is playing a flute by the field. Go and see.')
    await talkTo(g, 'sarathi', people.sarathi, 'Talk to the flute player')
    g.hud.setObjective(null)
    people.pose(people.sarathi, 'stand')
    await g.dialogue.say(LEVEL0.sarathiIntro, people.sarathi)
    let answer = await g.dialogue.choose(LEVEL0.promise.prompt, LEVEL0.promise.choices, people.sarathi)
    if (answer === 'why') {
      await g.dialogue.say(LEVEL0.promise.why, people.sarathi)
      answer = await g.dialogue.choose(LEVEL0.promise.prompt, LEVEL0.promise.choices.slice(0, 1), people.sarathi)
    }
    await g.dialogue.say(LEVEL0.promise.after, people.sarathi)

    // Kapi tags along from now on.
    g.kapiBrain.enabled = true
    g.kapiBrain.release()

    // --- Exit: the Fruit Counter fades in at 0 / 100, and the camera sweeps over the empty field.
    stopFlute()
    g.hud.showFruit(true)
    g.hud.fadeInFruit()
    await cameraPath(g, [
      { position: [garden.x - 11, 7, garden.z - 11], lookAt: [garden.x, 0, garden.z], seconds: 2.6 },
      { position: [garden.x + 11, 6, garden.z - 2], lookAt: [garden.x, 0, garden.z + 1], seconds: 2.6 },
      { position: [garden.x + 2, 13, garden.z + 13], lookAt: [garden.x, 0, garden.z], seconds: 2.4 },
    ])
    await g.dialogue.say(LEVEL0.goal)
    await wait(g, 0.5)
  },
}
