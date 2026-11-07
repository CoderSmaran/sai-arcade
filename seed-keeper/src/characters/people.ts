import type { Scene } from 'three'
import { WORLD } from '../game/config'
import { roadZ } from '../world/terrain'
import { VILLAGER_HUTS } from '../world/village'
import { Actor } from './actor'
import { MerchantCart } from './cart'
import { createDhanpal, createMeena, createRavi, createSarathi, createTulsi, createVillager } from './cast'
import type { Figure, Pose } from './figure'
import { Kapi } from './kapi'

/** Each villager sits a step in front of their hut door at the start of the story. */
const VILLAGER_SPOTS = VILLAGER_HUTS.map(([x, z, r, facing]) => [x + Math.sin(facing) * (r + 1.4), z + Math.cos(facing) * (r + 1.4), facing] as const)

/**
 * The whole cast as walking actors, placed at their story-start positions.
 * Levels move them around; this just owns them and updates them each frame.
 */
export class People {
  readonly tulsi: Actor
  readonly sarathi: Actor
  readonly kapi: Actor
  readonly kapiModel = new Kapi()
  readonly ravi: Actor
  readonly meena: Actor
  readonly dhanpal: Actor
  readonly cart: Actor
  readonly cartModel = new MerchantCart()
  readonly villagers: Actor[] = []
  readonly childCans
  private readonly all: Actor[] = []

  constructor(scene: Scene) {
    const add = (actor: Actor) => {
      scene.add(actor.model.root)
      this.all.push(actor)
      return actor
    }

    const hut = WORLD.hut
    this.tulsi = add(new Actor(createTulsi(), hut.x - 1.1, hut.z + 3.0, 0))
    this.tulsi.walkSpeed = 1.1
    this.pose(this.tulsi, 'sit', 0.55)

    // Sarathi sits on the west fence of the field, playing the flute.
    const g = WORLD.garden
    const fenceX = g.x - (g.spacing * 2.5 + 0.8)
    this.sarathi = add(new Actor(createSarathi(), fenceX, g.z - 3, Math.PI / 2))
    this.sarathi.walkSpeed = 2
    this.pose(this.sarathi, 'flute', 0.75)
    this.figure(this.sarathi).curious = false

    this.kapi = add(new Actor(this.kapiModel, g.x + 1, g.z - 10))
    this.kapi.walkSpeed = 3.6
    this.kapi.radius = 0.25
    this.kapi.climbsFences = true

    const ravi = createRavi()
    const meena = createMeena()
    this.childCans = { ravi: ravi.can, meena: meena.can }
    ravi.can.visible = meena.can.visible = false
    const b = WORLD.banyan
    this.ravi = add(new Actor(ravi.figure, b.x + 2.4, b.z + 2.2, Math.PI))
    this.meena = add(new Actor(meena.figure, b.x + 3.6, b.z + 1.6, -2.6))
    this.ravi.walkSpeed = this.meena.walkSpeed = 2.6

    VILLAGER_SPOTS.forEach(([x, z, h], i) => {
      const v = add(new Actor(createVillager(i), x, z, h))
      this.pose(v, 'sad')
      this.villagers.push(v)
    })

    // The merchant and his cart wait off-stage (at the east gate) until Level 3.
    const cz = roadZ(23)
    this.cart = add(new Actor(this.cartModel, 23, cz, -Math.PI / 2))
    this.cart.walkSpeed = 1.4
    this.cart.radius = 1.2
    this.dhanpal = add(new Actor(createDhanpal(), 22.5, cz - 1.6, -Math.PI / 2))
    this.dhanpal.walkSpeed = 1.6
  }

  figure(actor: Actor): Figure {
    return actor.model as Figure
  }

  pose(actor: Actor, pose: Pose, seatHeight = 0): void {
    const f = this.figure(actor)
    f.pose = pose
    f.seatHeight = seatHeight
  }

  setVisible(actor: Actor, visible: boolean): void {
    actor.model.root.visible = visible
  }

  update(dt: number): void {
    for (const a of this.all) if (a.model.root.visible) a.update(dt)
  }
}
