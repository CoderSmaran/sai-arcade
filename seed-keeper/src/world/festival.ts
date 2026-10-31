import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, PointLight, SphereGeometry, type Scene } from 'three'
import { WORLD } from '../game/config'
import { gradeMaterial } from '../engine/colorGrade'
import { SceneryBuilder } from './builder'
import { terrainHeight } from './terrain'

/** Level 4's festival decorations: glowing lanterns on poles and marigold garlands along the fence. */
export function buildFestival(scene: Scene): Group {
  const group = new Group()
  group.name = 'festival'
  const g = WORLD.garden
  const half = g.spacing * 2.5 + 0.8

  // Marigold garlands draped along the fence rails
  const b = new SceneryBuilder()
  for (const [x1, z1, x2, z2] of [[g.x - half, g.z + half, g.x + half, g.z + half], [g.x - half, g.z - half, g.x - half, g.z + half], [g.x + half, g.z - half, g.x + half, g.z + half]] as const) {
    const n = 36
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const x = x1 + (x2 - x1) * t
      const z = z1 + (z2 - z1) * t
      const sag = Math.sin((t * 6) % 1 * Math.PI) * 0.18
      b.add(new SphereGeometry(0.09, 5, 4), i % 3 === 0 ? 0xf5c242 : 0xf29a2e, { position: [x, terrainHeight(x, z) + 0.85 - sag, z] })
    }
  }
  // Lantern poles around the field
  const lanternSpots: [number, number][] = []
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [-1, 0], [1, 0]] as const) lanternSpots.push([g.x + x * (half + 0.6), g.z + z * (half + 0.6)])
  for (const [x, z] of lanternSpots) b.add(new CylinderGeometry(0.05, 0.06, 2.4, 5), 0x5e3b22, { position: [x, terrainHeight(x, z) + 1.2, z] })
  group.add(b.build('garlands'))

  const glow = gradeMaterial(new MeshStandardMaterial({ color: 0xffc46b, emissive: 0xff9a2e, emissiveIntensity: 1.6, flatShading: true }))
  for (const [x, z] of lanternSpots) {
    const lantern = new Mesh(new SphereGeometry(0.22, 8, 6), glow)
    lantern.scale.set(1, 1.3, 1)
    lantern.position.set(x, terrainHeight(x, z) + 2.5, z)
    group.add(lantern)
  }
  // Two warm point lights (kept few for performance)
  for (const [x, z] of [[g.x - half, g.z], [g.x + half, g.z]]) {
    const light = new PointLight(0xffa04a, 6, 16, 1.6)
    light.position.set(x, 3, z)
    group.add(light)
  }
  group.visible = false
  scene.add(group)
  return group
}
