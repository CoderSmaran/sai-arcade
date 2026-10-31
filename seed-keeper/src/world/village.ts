import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
} from 'three'
import { worldRandom } from '../engine/random'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { WORLD } from '../game/config'
import { gradeMaterial, shaderTime } from '../engine/colorGrade'
import { SceneryBuilder, sceneryMaterial } from './builder'
import { addObstacle, addSegment, obstacles } from './collision'
import { BRIDGE, gardenDistance, riverDistance, riverX, roadDistance, roadZ, surfaceAt, terrainHeight } from './terrain'

/** Storybook palette. */
export const PALETTE = {
  grass: 0x86b553,
  grassDark: 0x6a9a44,
  hill: 0x79a84c,
  road: 0xc29262,
  field: 0x8a5634,
  sand: 0xb7a27c,
  terracotta: 0xc8673e,
  clay: 0xb4553a,
  thatch: 0xd9b25f,
  wood: 0x8a5a36,
  woodDark: 0x5e3b22,
  stone: 0x9a978d,
  leaf: 0x4f8f3e,
  leafDark: 0x3c7433,
  river: 0x3f8fc4,
  saffron: 0xf29a2e,
  gold: 0xf2c14e,
  white: 0xf4efe4,
} as const

export interface Village {
  root: Group
  terrain: Mesh
  water: Mesh
  swing: Object3D
  clouds: Group
}

const rand = worldRandom.range

export function buildVillage(): Village {
  const root = new Group()
  root.name = 'Vrindagram'

  const terrain = buildTerrain()
  root.add(terrain)

  const water = buildRiver()
  root.add(water)

  const b = new SceneryBuilder()
  buildBridge(b)
  buildTulsiHut(b)
  buildVillagerHuts(b)
  buildWell(b)
  const swing = buildBanyan(b)
  buildFieldFence(b)
  buildBoundaryGates(b)
  scatterTreesAndRocks(b)
  root.add(b.build('village-scenery'))
  root.add(swing)

  const clouds = buildClouds()
  root.add(clouds)

  return { root, terrain, water, swing, clouds }
}

// ---------------------------------------------------------------------------
// Terrain: one mesh, coloured per triangle by what kind of ground it is.

function buildTerrain(): Mesh {
  const size = WORLD.half * 2 + 10
  const plane = new PlaneGeometry(size, size, 120, 120)
  plane.rotateX(-Math.PI / 2)
  const pos = plane.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, terrainHeight(pos.getX(i), pos.getZ(i)))

  const g = plane.toNonIndexed()
  g.deleteAttribute('uv')
  const p = g.attributes.position
  const colors = new Float32Array(p.count * 3)
  const c = new Color()
  for (let i = 0; i < p.count; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3
    const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3
    const surface = surfaceAt(cx, cz)
    c.set(
      surface === 'road' ? PALETTE.road
        : surface === 'field' ? PALETTE.field
          : surface === 'riverbed' ? PALETTE.sand
            : surface === 'hill' ? PALETTE.hill
              : worldRandom.next() < 0.5 ? PALETTE.grass : PALETTE.grassDark,
    )
    if (surface === 'hill') c.offsetHSL(0.01 * cy, 0, Math.min(0.12, cy * 0.012))
    const k = 1 + (worldRandom.next() - 0.5) * 0.08
    for (let v = 0; v < 3; v++) {
      colors[(i + v) * 3] = c.r * k
      colors[(i + v) * 3 + 1] = c.g * k
      colors[(i + v) * 3 + 2] = c.b * k
    }
  }
  g.setAttribute('color', new BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const mesh = new Mesh(g, sceneryMaterial)
  mesh.name = 'terrain'
  mesh.receiveShadow = true
  return mesh
}

// ---------------------------------------------------------------------------
// River: a strip that follows the river's centre line, with gentle shader ripples.

function buildRiver(): Mesh {
  const segments = 90
  const across = 6
  const width = WORLD.river.halfWidth + 0.5
  const positions: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= segments; i++) {
    const z = -WORLD.half - 6 + (i / segments) * (WORLD.half * 2 + 12)
    const cx = riverX(z)
    for (let j = 0; j <= across; j++) positions.push(cx - width + (j / across) * width * 2, -0.28, z)
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * (across + 1) + j
      const b = a + across + 1
      indices.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  g.setIndex(indices)
  g.computeVertexNormals()

  const material = new MeshStandardMaterial({ color: PALETTE.river, roughness: 0.55, metalness: 0, transparent: true, opacity: 0.88, flatShading: true })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shaderTime
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float uTime;\nvoid main() {')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.y += sin(position.z * 1.3 + uTime * 1.6) * 0.05 + sin(position.x * 2.3 - uTime * 1.1) * 0.03;`,
      )
  }
  material.customProgramCacheKey = () => 'sk-water'
  const mesh = new Mesh(g, gradeMaterial(material))
  mesh.name = 'river'
  mesh.receiveShadow = true
  return mesh
}

// ---------------------------------------------------------------------------
// Landmarks

function buildBridge(b: SceneryBuilder) {
  const { x, z, halfLength, halfWidth, deck } = BRIDGE
  // Follow the road's direction across the river.
  const angle = -Math.atan((roadZ(x + 1) - roadZ(x - 1)) / 2)
  const planks = 11
  for (let i = 0; i < planks; i++) {
    const t = (i / (planks - 1)) * 2 - 1
    const px = x + Math.cos(angle) * t * halfLength
    const pz = z - Math.sin(angle) * t * halfLength
    const arch = (1 - t * t) * 0.25
    b.add(new BoxGeometry(0.55, 0.12, halfWidth * 2), i % 2 ? PALETTE.wood : PALETTE.woodDark, { position: [px, deck - 0.1 + arch, pz], rotation: [0, angle, 0] }, 0.1)
  }
  for (const side of [-1, 1]) {
    for (const t of [-1, -0.33, 0.33, 1]) {
      const px = x + Math.cos(angle) * t * halfLength - Math.sin(angle) * side * halfWidth
      const pz = z - Math.sin(angle) * t * halfLength - Math.cos(angle) * side * halfWidth
      b.add(new CylinderGeometry(0.09, 0.11, 1.9, 5), PALETTE.woodDark, { position: [px, deck - 0.2, pz] })
    }
    const rx = x - Math.sin(angle) * side * halfWidth
    const rz = z - Math.cos(angle) * side * halfWidth
    b.add(new BoxGeometry(halfLength * 2, 0.09, 0.09), PALETTE.wood, { position: [rx, deck + 0.7, rz], rotation: [0, angle, 0] })
  }
}

function hut(b: SceneryBuilder, x: number, z: number, radius: number, facing: number, wall: number = PALETTE.terracotta) {
  const y = terrainHeight(x, z)
  b.add(new CylinderGeometry(radius, radius * 1.05, 2.1, 9), wall, { position: [x, y + 1.05, z] }, 0.08)
  b.add(new ConeGeometry(radius * 1.38, 1.9, 9), PALETTE.thatch, { position: [x, y + 3.0, z] }, 0.14)
  b.add(new ConeGeometry(radius * 0.25, 0.5, 6), PALETTE.woodDark, { position: [x, y + 4.1, z] })
  // Door, facing the given direction
  const dx = Math.sin(facing) * radius
  const dz = Math.cos(facing) * radius
  b.add(new BoxGeometry(0.8, 1.45, 0.12), PALETTE.woodDark, { position: [x + dx, y + 0.72, z + dz], rotation: [0, facing, 0] })
  // A painted saffron band
  b.add(new CylinderGeometry(radius * 1.01, radius * 1.01, 0.16, 9, 1, true), PALETTE.saffron, { position: [x, y + 1.75, z] })
  addObstacle(x, z, radius + 0.35)
}

function buildTulsiHut(b: SceneryBuilder) {
  const { x, z } = WORLD.hut
  const facing = 0 // door faces south, toward the road and garden
  hut(b, x, z, 2.2, facing)
  const y = terrainHeight(x, z)
  // Porch platform, posts and a little roof
  b.add(new BoxGeometry(4.2, 0.25, 1.8), PALETTE.clay, { position: [x, y + 0.12, z + 2.9] }, 0.06)
  for (const px of [-1.9, 1.9]) b.add(new CylinderGeometry(0.1, 0.12, 2.25, 6), PALETTE.woodDark, { position: [x + px, y + 1.2, z + 3.6] })
  b.add(new BoxGeometry(4.6, 0.14, 2.2), PALETTE.thatch, { position: [x, y + 2.4, z + 2.85], rotation: [0.16, 0, 0] }, 0.1)
  // The clay seed jar on the porch
  b.add(new SphereGeometry(0.42, 8, 6), PALETTE.clay, { position: [x + 1.2, y + 0.62, z + 3.0], scale: [1, 1.15, 1] }, 0.06)
  b.add(new CylinderGeometry(0.2, 0.26, 0.22, 8), PALETTE.terracotta, { position: [x + 1.2, y + 1.08, z + 3.0] })
  // A low charpai (string bed) where Tulsi sits
  b.add(new BoxGeometry(1.4, 0.12, 0.8), PALETTE.thatch, { position: [x - 1.1, y + 0.55, z + 3.0] })
  for (const [px, pz] of [[-1.7, 2.7], [-0.5, 2.7], [-1.7, 3.3], [-0.5, 3.3]]) b.add(new BoxGeometry(0.08, 0.45, 0.08), PALETTE.woodDark, { position: [x + px, y + 0.35, z + pz] })
  addObstacle(x, z + 3, 1.1)
}

/** Villager huts: x, z, radius, door facing. Villagers sit in front of these doors. */
export const VILLAGER_HUTS: [number, number, number, number][] = [
    [-19, -10, 1.7, 0.2],
    [-2, -13, 1.6, 0],
    [5, -11.5, 1.8, -0.15],
    [-20, 3, 1.6, Math.PI / 2],
    [21, -14, 1.7, -0.6],
    [21, 8, 1.6, -1.2],
]

function buildVillagerHuts(b: SceneryBuilder) {
  VILLAGER_HUTS.forEach(([x, z, r, f], i) => {
    hut(b, x, z, r, f, i % 2 ? 0xd98a5c : PALETTE.terracotta)
    // Haystack and clay pots beside some huts
    const y = terrainHeight(x + r + 1, z)
    if (i % 2 === 0) b.add(new ConeGeometry(0.9, 1.4, 7), PALETTE.thatch, { position: [x + r + 1.2, y + 0.7, z - 0.5] }, 0.15)
    else b.add(new SphereGeometry(0.35, 7, 5), PALETTE.clay, { position: [x + r + 0.6, y + 0.3, z + 0.8] }, 0.08)
  })
}

function buildWell(b: SceneryBuilder) {
  const { x, z } = WORLD.well
  const y = terrainHeight(x, z)
  b.add(new CylinderGeometry(1.0, 1.08, 0.9, 10), PALETTE.stone, { position: [x, y + 0.45, z] }, 0.18)
  b.add(new CylinderGeometry(0.78, 0.78, 0.05, 10), 0x2c5d7a, { position: [x, y + 0.82, z] })
  for (const side of [-1, 1]) b.add(new CylinderGeometry(0.08, 0.1, 2.2, 6), PALETTE.woodDark, { position: [x + side * 0.95, y + 1.1, z] })
  b.add(new CylinderGeometry(0.07, 0.07, 2.0, 6), PALETTE.wood, { position: [x, y + 1.85, z], rotation: [0, 0, Math.PI / 2] })
  b.add(new ConeGeometry(1.5, 0.8, 4), PALETTE.thatch, { position: [x, y + 2.55, z], rotation: [0, Math.PI / 4, 0] }, 0.1)
  b.add(new CylinderGeometry(0.18, 0.14, 0.3, 7), PALETTE.wood, { position: [x + 0.3, y + 1.3, z] })
  addObstacle(x, z, 1.25)
}

/** The banyan tree, with aerial roots and a swing (returned separately so it can sway). */
function buildBanyan(b: SceneryBuilder): Object3D {
  const { x, z } = WORLD.banyan
  const y = terrainHeight(x, z)
  b.add(new CylinderGeometry(1.0, 1.5, 4.2, 8), PALETTE.woodDark, { position: [x, y + 2.1, z] }, 0.12)
  // Big spreading branches
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4
    b.add(new CylinderGeometry(0.28, 0.45, 4.2, 6), PALETTE.woodDark, { position: [x + Math.cos(a) * 1.8, y + 4.4, z + Math.sin(a) * 1.8], rotation: [Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0] })
  }
  // Canopy blobs
  for (let i = 0; i < 14; i++) {
    const a = rand(0, Math.PI * 2)
    const d = rand(0, 4.2)
    b.add(new IcosahedronGeometry(rand(1.8, 2.6), 0), i % 3 ? PALETTE.leaf : PALETTE.leafDark, { position: [x + Math.cos(a) * d, y + rand(5.2, 6.6), z + Math.sin(a) * d], rotation: [rand(0, 3), rand(0, 3), 0] }, 0.18)
  }
  // Aerial roots hanging down
  for (let i = 0; i < 9; i++) {
    const a = rand(0, Math.PI * 2)
    const d = rand(2.4, 4.4)
    const len = rand(2.2, 4.5)
    b.add(new CylinderGeometry(0.05, 0.08, len, 4), 0x7a5a3c, { position: [x + Math.cos(a) * d, y + 5.2 - len / 2, z + Math.sin(a) * d] })
  }
  addObstacle(x, z, 1.7)

  // Swing hanging from the eastern branch
  const swing = new Group()
  swing.name = 'swing'
  swing.position.set(x + 3.1, y + 4.8, z + 0.4)
  const rope = new MeshStandardMaterial({ color: PALETTE.thatch, flatShading: true })
  const seatMat = new MeshStandardMaterial({ color: PALETTE.wood, flatShading: true })
  gradeMaterial(rope)
  gradeMaterial(seatMat)
  for (const side of [-0.45, 0.45]) {
    const r = new Mesh(new CylinderGeometry(0.03, 0.03, 4.1, 4), rope)
    r.position.set(0, -2.05, side)
    swing.add(r)
  }
  const seat = new Mesh(new BoxGeometry(0.45, 0.08, 1.05), seatMat)
  seat.position.y = -4.1
  seat.castShadow = true
  swing.add(seat)
  return swing
}

/** Low wooden fence around the 5 × 5 field, with an opening facing the road. */
function buildFieldFence(b: SceneryBuilder) {
  const g = WORLD.garden
  const half = g.spacing * 2.5 + 0.8
  const post = new CylinderGeometry(0.07, 0.09, 0.9, 5)
  const sides: [number, number, number, number][] = [
    [g.x - half, g.z - half, g.x + half, g.z - half], // north (gap in the middle)
    [g.x - half, g.z + half, g.x + half, g.z + half], // south
    [g.x - half, g.z - half, g.x - half, g.z + half], // west (where Sarathi sits)
    [g.x + half, g.z - half, g.x + half, g.z + half], // east
  ]
  sides.forEach(([x1, z1, x2, z2], side) => {
    if (side === 0) {
      // North side: two fence runs with the entrance between them
      addSegment(x1, z1, x1 + (x2 - x1) * 0.35, z1)
      addSegment(x1 + (x2 - x1) * 0.65, z1, x2, z2)
    } else addSegment(x1, z1, x2, z2)
    const len = Math.hypot(x2 - x1, z2 - z1)
    const steps = Math.round(len / 1.6)
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      if (side === 0 && Math.abs(t - 0.5) < 0.15) continue
      const px = x1 + (x2 - x1) * t
      const pz = z1 + (z2 - z1) * t
      b.add(post, PALETTE.woodDark, { position: [px, terrainHeight(px, pz) + 0.45, pz] })
      if (i < steps && !(side === 0 && Math.abs(t + 0.5 / steps - 0.5) < 0.15)) {
        const mx = px + ((x2 - x1) / steps) * 0.5
        const mz = pz + ((z2 - z1) / steps) * 0.5
        const rot = Math.atan2(x2 - x1, z2 - z1)
        for (const h of [0.35, 0.7]) b.add(new BoxGeometry(0.06, 0.07, len / steps), PALETTE.wood, { position: [mx, terrainHeight(mx, mz) + h, mz], rotation: [0, rot, 0] })
      }
    }
  })
}

/** Wooden gates where the road leaves the map, so the edge reads as a boundary, not a wall. */
function buildBoundaryGates(b: SceneryBuilder) {
  for (const x of [-WORLD.walkHalf - 0.6, WORLD.walkHalf + 0.6]) {
    const z = roadZ(x)
    const y = terrainHeight(x, z)
    for (const dz of [-2.2, 2.2]) b.add(new CylinderGeometry(0.14, 0.16, 2.4, 6), PALETTE.woodDark, { position: [x, y + 1.2, z + dz] })
    b.add(new BoxGeometry(0.16, 0.16, 4.8), PALETTE.wood, { position: [x, y + 2.3, z] })
    b.add(new BoxGeometry(0.1, 0.1, 4.4), PALETTE.wood, { position: [x, y + 0.7, z] })
    b.add(new BoxGeometry(0.4, 0.3, 1.3), PALETTE.saffron, { position: [x, y + 2.6, z] })
  }
}

function clearOfLandmarks(x: number, z: number, margin: number): boolean {
  if (roadDistance(x, z) < 2.4 || riverDistance(x, z) < WORLD.river.halfWidth + 1.2 || gardenDistance(x, z) < 2.2) return false
  return obstacles.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + margin)
}

function tree(b: SceneryBuilder, x: number, z: number, s: number, kind: number) {
  const y = terrainHeight(x, z)
  b.add(new CylinderGeometry(0.16 * s, 0.24 * s, 1.6 * s, 5), PALETTE.woodDark, { position: [x, y + 0.8 * s, z] })
  if (kind === 0) {
    b.add(new IcosahedronGeometry(1.25 * s, 0), PALETTE.leaf, { position: [x, y + 2.2 * s, z], rotation: [rand(0, 3), rand(0, 3), 0] }, 0.2)
  } else if (kind === 1) {
    b.add(new ConeGeometry(1.0 * s, 2.4 * s, 6), PALETTE.leafDark, { position: [x, y + 2.4 * s, z] }, 0.2)
  } else {
    // Mango-style tree: a cluster of three blobs
    for (let i = 0; i < 3; i++) b.add(new IcosahedronGeometry(0.85 * s, 0), i ? PALETTE.leaf : PALETTE.leafDark, { position: [x + rand(-0.6, 0.6) * s, y + (1.9 + rand(0, 0.7)) * s, z + rand(-0.6, 0.6) * s] }, 0.2)
  }
}

function scatterTreesAndRocks(b: SceneryBuilder) {
  // Trees on and below the hills, framing the village
  let placed = 0
  for (let tries = 0; placed < 70 && tries < 900; tries++) {
    const x = rand(-WORLD.half - 3, WORLD.half + 3)
    const z = rand(-WORLD.half - 3, WORLD.half + 3)
    const edge = Math.max(Math.abs(x), Math.abs(z))
    if (edge < 19 || !clearOfLandmarks(x, z, 1.5)) continue
    tree(b, x, z, rand(0.9, 1.6), placed % 3)
    if (edge < WORLD.walkHalf + 0.5) addObstacle(x, z, 0.5)
    placed++
  }
  // A few shade trees inside the village
  for (const [x, z] of [[-6, -16], [11, -7], [-12, 0], [10, 16], [-22, 16], [3, 19]] as const) {
    tree(b, x, z, 1.15, 2)
    addObstacle(x, z, 0.55)
  }
  // Rocks and bushes
  for (let i = 0; i < 40; i++) {
    const x = rand(-WORLD.half, WORLD.half)
    const z = rand(-WORLD.half, WORLD.half)
    if (!clearOfLandmarks(x, z, 1)) continue
    const y = terrainHeight(x, z)
    if (i % 2) b.add(new IcosahedronGeometry(rand(0.25, 0.6), 0), PALETTE.stone, { position: [x, y + 0.15, z], rotation: [rand(0, 3), rand(0, 3), 0], scale: [1, 0.7, 1] }, 0.2)
    else b.add(new IcosahedronGeometry(rand(0.4, 0.75), 0), PALETTE.leafDark, { position: [x, y + 0.3, z], scale: [1, 0.75, 1] }, 0.25)
  }
  // Riverside stones and reeds
  for (let i = 0; i < 30; i++) {
    const z = rand(-WORLD.half, WORLD.half)
    const side = worldRandom.next() < 0.5 ? -1 : 1
    const x = riverX(z) + side * (WORLD.river.halfWidth + rand(0.3, 1.0))
    if (Math.abs(z - BRIDGE.z) < 2.5) continue
    const y = terrainHeight(x, z)
    b.add(new ConeGeometry(0.06, rand(0.8, 1.4), 3), 0x6f9a45, { position: [x, y + 0.5, z], rotation: [rand(-0.2, 0.2), 0, rand(-0.2, 0.2)] })
  }
}

function buildClouds(): Group {
  const group = new Group()
  group.name = 'clouds'
  const material = gradeMaterial(new MeshStandardMaterial({ color: PALETTE.white, flatShading: true, roughness: 1 }))
  for (let i = 0; i < 9; i++) {
    // Each cloud's puffs are merged into one mesh: one draw call per cloud.
    const puffs = [0, 1, 2, 3].map((j) => new IcosahedronGeometry(rand(1.6, 2.8), 0).translate(j * 2.2 - 3, rand(-0.4, 0.6), rand(-1, 1)))
    const cloud = new Mesh(mergeGeometries(puffs)!, material)
    cloud.position.set(rand(-60, 60), rand(22, 30), rand(-60, 20))
    cloud.userData.speed = rand(0.4, 0.9)
    group.add(cloud)
  }
  return group
}
