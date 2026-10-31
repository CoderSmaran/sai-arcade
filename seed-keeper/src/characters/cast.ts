import { BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry } from 'three'
import { Figure, addWateringCan, wateringCan } from './figure'

/**
 * Every human character in the story, built from the shared Figure rig.
 * Colours follow the storybook palette: earthy greens, terracotta, saffron and gold.
 */

const SKIN = { warm: 0xc68a5c, deep: 0x9a6440, light: 0xd9a57a, elder: 0xb98563 }

/** Mitra, the player: a small round-headed child with a green scarf. Gender is left open. */
export function createMitra(): { figure: Figure; can: ReturnType<typeof wateringCan> } {
  const figure = new Figure({
    skin: SKIN.warm,
    top: 0xf1e2c2,
    bottom: 0x8a5a36,
    hairStyle: 'short',
    dress: ({ body, dims }) => {
      // Green scarf wrapped at the neck, with a tail hanging behind
      body.add(new TorusGeometry(0.21, 0.075, 5, 10), 0x3f9b5a, { position: [0, dims.neckY - 0.06, 0], rotation: [Math.PI / 2, 0, 0] })
      body.add(new BoxGeometry(0.14, 0.4, 0.05), 0x3f9b5a, { position: [0.08, dims.neckY - 0.28, -0.25], rotation: [0.25, 0, 0] })
    },
  })
  const can = wateringCan()
  figure.armR.add(can)
  return { figure, can }
}

/**
 * Sarathi: inspired by Krishna as Arjuna's charioteer and friend. Portrayed with warmth and dignity:
 * blue-toned skin, yellow garment, a peacock feather, a flute and a small chariot-wheel pendant.
 */
export function createSarathi(): Figure {
  return new Figure({
    skin: 0x5a7fc0,
    top: 0xf2c43a,
    bottom: 0xf2c43a,
    hair: 0x1b1a2a,
    hairStyle: 'short',
    scale: 1.32,
    skirt: 0.5,
    dress: ({ body, head, handR, dims }) => {
      // Gold crown band with a single peacock feather rising from it
      head.add(new CylinderGeometry(dims.headR * 1.02, dims.headR * 1.04, 0.09, 12, 1, true), 0xe5b53a, { position: [0, dims.headR * 1.25, 0] })
      head.add(new ConeGeometry(0.06, 0.62, 5), 0x2e8b57, { position: [0.06, dims.headR * 1.9, -0.12], rotation: [-0.35, 0, -0.15], scale: [1, 1, 0.4] })
      head.add(new SphereGeometry(0.075, 8, 6), 0x1f3f8f, { position: [0.12, dims.headR * 2.15, -0.22], scale: [1, 1.2, 0.35] })
      head.add(new SphereGeometry(0.04, 8, 6), 0x2bb5a0, { position: [0.12, dims.headR * 2.15, -0.2], scale: [1, 1.2, 0.35] })
      // Shawl over one shoulder and a marigold garland
      body.add(new BoxGeometry(0.12, 0.75, 0.42), 0xe08a2c, { position: [-0.12, dims.shoulderY - 0.3, 0], rotation: [0, 0, 0.55] })
      for (let i = 0; i < 9; i++) {
        const a = (i / 8) * Math.PI
        body.add(new SphereGeometry(0.05, 5, 4), i % 2 ? 0xf29a2e : 0xf5c242, { position: [Math.cos(a) * dims.torsoW * 0.9, dims.neckY - 0.12 - Math.sin(a) * 0.32, dims.torsoW * 0.75] })
      }
      // Small chariot-wheel pendant: a gold ring with spokes
      body.add(new TorusGeometry(0.06, 0.012, 4, 12), 0xffd166, { position: [0, dims.neckY - 0.4, dims.torsoW * 0.95] })
      body.add(new BoxGeometry(0.11, 0.012, 0.012), 0xffd166, { position: [0, dims.neckY - 0.4, dims.torsoW * 0.96] })
      body.add(new BoxGeometry(0.012, 0.11, 0.012), 0xffd166, { position: [0, dims.neckY - 0.4, dims.torsoW * 0.96] })
      // The flute, held in the right hand (raised to the lips in the flute pose)
      handR.add(new CylinderGeometry(0.018, 0.018, 0.55, 6), 0x8a5a36, { position: [-0.18, -0.46, 0.05], rotation: [0, 0, Math.PI / 2] })
    },
  })
}

/** Grandmother Tulsi: hunched, shawl over a cream saree, grey bun, walking stick. */
export function createTulsi(): Figure {
  return new Figure({
    skin: SKIN.elder,
    top: 0xe9e1cf,
    bottom: 0xe9e1cf,
    hair: 0xb9b4ac,
    hairStyle: 'bun',
    scale: 1.15,
    hunch: 0.65,
    skirt: 0.5,
    dress: ({ body, handR, dims }) => {
      body.add(new CylinderGeometry(dims.torsoW * 1.25, dims.torsoW * 1.35, 0.08, 10, 1, true), 0xd9772e, { position: [0, -0.28, 0] })
      body.add(new SphereGeometry(dims.torsoW * 1.15, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x9c6b8a, { position: [0, dims.shoulderY - 0.04, -0.02], scale: [1.05, 0.7, 1.05] })
      handR.add(new CylinderGeometry(0.025, 0.03, 1.15, 5), 0x6b4a2b, { position: [0, -0.62, 0.1] })
    },
  })
}

export function createRavi(): { figure: Figure; can: ReturnType<typeof wateringCan> } {
  const figure = new Figure({ skin: SKIN.deep, top: 0x3d7cc9, bottom: 0x6b4a2b, hairStyle: 'curly', scale: 0.74 })
  const can = wateringCan(0.7, 0xd9772e)
  figure.armR.add(can)
  return { figure, can }
}

export function createMeena(): { figure: Figure; can: ReturnType<typeof wateringCan> } {
  const figure = new Figure({ skin: SKIN.light, top: 0xd9536f, bottom: 0xd9536f, hairStyle: 'braid', scale: 0.7, skirt: 0.32 })
  const can = wateringCan(0.7, 0x7a5fc4)
  figure.armR.add(can)
  return { figure, can }
}

/** Dhanpal the merchant: plump, a tall turban, a purple kurta with a gold vest. */
export function createDhanpal(): Figure {
  return new Figure({
    skin: SKIN.light,
    top: 0x7b3f8c,
    bottom: 0xf1e2c2,
    hairStyle: 'none',
    scale: 1.3,
    girth: 1.6,
    dress: ({ body, head, dims }) => {
      head.add(new SphereGeometry(dims.headR * 1.1, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), 0xd9452e, { position: [0, dims.headR * 1.1, 0], scale: [1, 1.15, 1] })
      head.add(new TorusGeometry(dims.headR * 0.95, 0.07, 5, 12), 0xf2a33a, { position: [0, dims.headR * 1.25, 0], rotation: [Math.PI / 2, 0, 0] })
      head.add(new SphereGeometry(0.06, 6, 5), 0xffd166, { position: [0, dims.headR * 1.45, dims.headR * 0.95] })
      head.add(new BoxGeometry(0.26, 0.05, 0.06), 0x2f2119, { position: [0, dims.headR * 0.68, dims.headR * 0.98] })
      body.add(new CylinderGeometry(dims.torsoW * 0.9, dims.torsoW * 1.22, 0.5, 9, 1, true), 0xe5b53a, { position: [0, 0.34, 0] })
    },
  })
}

/** Villagers: simple variations of the base figure. */
export function createVillager(i: number): Figure {
  const looks = [
    { skin: SKIN.deep, top: 0xc8673e, bottom: 0xf1e2c2, hairStyle: 'short' as const, scale: 1.3 },
    { skin: SKIN.warm, top: 0x3f8f6e, bottom: 0x3f8f6e, hairStyle: 'bun' as const, scale: 1.25, skirt: 0.5 },
    { skin: SKIN.light, top: 0xe9c46a, bottom: 0x6b4a2b, hairStyle: 'short' as const, scale: 1.35, girth: 1.2 },
    { skin: SKIN.deep, top: 0x9c4f8a, bottom: 0x9c4f8a, hairStyle: 'braid' as const, scale: 1.22, skirt: 0.5 },
    { skin: SKIN.warm, top: 0x5a7a9a, bottom: 0xf1e2c2, hairStyle: 'none' as const, scale: 1.32 },
    { skin: SKIN.elder, top: 0xd9a05b, bottom: 0xd9a05b, hairStyle: 'bun' as const, scale: 1.2, skirt: 0.5, hair: 0x9a958d },
  ]
  const look = looks[i % looks.length]
  return new Figure({
    ...look,
    dress: look.hairStyle === 'none'
      ? ({ head, dims }) => head.add(new TorusGeometry(dims.headR * 0.95, 0.09, 5, 12), 0xf1e2c2, { position: [0, dims.headR * 1.3, 0], rotation: [Math.PI / 2, 0, 0] }).add(new IcosahedronGeometry(dims.headR * 0.9, 1), 0xf1e2c2, { position: [0, dims.headR * 1.35, 0], scale: [1, 0.5, 1] })
      : undefined,
  })
}

export { addWateringCan }
