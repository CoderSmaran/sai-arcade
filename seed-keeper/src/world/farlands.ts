import { BufferAttribute, Color, ConeGeometry, CylinderGeometry, Euler, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, Vector3, type Scene } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { WORLD } from '../game/config'
import { createRandom } from '../engine/random'
import { sceneryMaterial } from './builder'
import { riverDistance, terrainHeight } from './terrain'
import { PALETTE } from './village'

const FAR = 320
const INNER = WORLD.half + 5

/**
 * Rolling countryside that stretches far beyond the village in every direction and fades into the fog,
 * so the world never ends in a wall. It's purely scenery (the walkable area stays the village).
 */
export function buildFarlands(scene: Scene): void {
  const rnd = createRandom(1947)
  const plane = new PlaneGeometry(FAR * 2, FAR * 2, 96, 96)
  plane.rotateX(-Math.PI / 2)
  const pos = plane.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, farHeight(pos.getX(i), pos.getZ(i)))
  const g = plane.toNonIndexed()
  g.deleteAttribute('uv')
  const p = g.attributes.position
  const colors = new Float32Array(p.count * 3)
  const c = new Color()
  for (let i = 0; i < p.count; i += 3) {
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3
    c.set(rnd.next() < 0.5 ? PALETTE.hill : PALETTE.grassDark).offsetHSL(0, 0, Math.min(0.1, Math.max(-0.05, cy * 0.006)))
    for (let v = 0; v < 3; v++) {
      colors[(i + v) * 3] = c.r
      colors[(i + v) * 3 + 1] = c.g
      colors[(i + v) * 3 + 2] = c.b
    }
  }
  g.setAttribute('color', new BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const land = new Mesh(g, sceneryMaterial)
  land.name = 'farlands'
  land.receiveShadow = true
  scene.add(land)

  // A belt of distant trees, all in one instanced draw call.
  const trunk = new CylinderGeometry(0.25, 0.35, 2, 5).translate(0, 1, 0)
  const crown = new ConeGeometry(1.6, 4, 6).translate(0, 4, 0)
  for (const geo of [trunk, crown]) geo.deleteAttribute('uv')
  const tree = mergeGeometries([colorize(trunk, PALETTE.woodDark), colorize(crown, PALETTE.leafDark)])!
  const count = 700
  const trees = new InstancedMesh(tree, sceneryMaterial, count)
  const m = new Matrix4()
  let n = 0
  for (let tries = 0; n < count && tries < count * 4; tries++) {
    const x = rnd.range(-200, 200)
    const z = rnd.range(-200, 200)
    if (Math.max(Math.abs(x), Math.abs(z)) < INNER + 2 || riverDistance(x, z) < 6) continue
    const s = rnd.range(0.8, 1.8)
    m.compose(new Vector3(x, farHeight(x, z) - 0.3, z), new Quaternion().setFromEuler(new Euler(0, rnd.range(0, 6.28), 0)), new Vector3(s, s, s))
    trees.setMatrixAt(n++, m)
  }
  trees.count = n
  trees.name = 'far-trees'
  scene.add(trees)
}

function colorize(geo: ConeGeometry | CylinderGeometry, color: number) {
  const g = geo.toNonIndexed()
  const c = new Color(color)
  const arr = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < arr.length; i += 3) {
    arr[i] = c.r
    arr[i + 1] = c.g
    arr[i + 2] = c.b
  }
  g.setAttribute('color', new BufferAttribute(arr, 3))
  return g
}

/**
 * Height of the outer land. Inside the village it sits hidden just below the real terrain;
 * at the edge it meets the hills, then keeps rolling away with big gentle swells. The river runs on through it.
 */
export function farHeight(x: number, z: number): number {
  const edge = Math.max(Math.abs(x), Math.abs(z))
  const cx = Math.max(-INNER, Math.min(INNER, x))
  const cz = Math.max(-INNER, Math.min(INNER, z))
  let h = terrainHeight(cx, cz) - 0.25
  if (edge > INNER) {
    const d = edge - INNER
    h += Math.min(1, d / 40) * (3 + 6 * (Math.sin(x * 0.03) * Math.cos(z * 0.025) + 1)) + Math.sin(x * 0.11 + z * 0.07) * 1.2
    const river = riverDistance(x, z)
    if (river < 5) h = Math.min(h, -0.9 + river * 0.4)
  } else h -= 1.5
  return h
}
