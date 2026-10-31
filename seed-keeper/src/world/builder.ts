import { BufferAttribute, BufferGeometry, Color, Euler, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { worldRandom } from '../engine/random'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { gradeMaterial } from '../engine/colorGrade'

/** One flat-shaded, vertex-coloured material shared by all static scenery. */
export const sceneryMaterial = gradeMaterial(
  new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0 }),
)

export interface Placement {
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number | [number, number, number]
}

const tmpMatrix = new Matrix4()
const tmpQuat = new Quaternion()
const tmpColor = new Color()

/**
 * Collects many small primitive meshes, paints each with a flat colour and merges them
 * into ONE mesh, so the whole static village costs a single draw call.
 */
export class SceneryBuilder {
  private parts: BufferGeometry[] = []

  add(geometry: BufferGeometry, color: number | string, place: Placement = {}, jitter = 0): this {
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    g.deleteAttribute('uv')
    const [px, py, pz] = place.position ?? [0, 0, 0]
    const [rx, ry, rz] = place.rotation ?? [0, 0, 0]
    const s = place.scale ?? 1
    const scale = typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s)
    tmpQuat.setFromEuler(new Euler(rx, ry, rz))
    tmpMatrix.compose(new Vector3(px, py, pz), tmpQuat, scale)
    g.applyMatrix4(tmpMatrix)

    // Paint every face; optional jitter varies brightness per triangle for a hand-made feel.
    const count = g.attributes.position.count
    const colors = new Float32Array(count * 3)
    tmpColor.set(color)
    for (let i = 0; i < count; i += 3) {
      const k = jitter ? 1 + (worldRandom.next() - 0.5) * jitter : 1
      for (let v = 0; v < 3; v++) {
        colors[(i + v) * 3] = tmpColor.r * k
        colors[(i + v) * 3 + 1] = tmpColor.g * k
        colors[(i + v) * 3 + 2] = tmpColor.b * k
      }
    }
    g.setAttribute('color', new BufferAttribute(colors, 3))
    this.parts.push(g)
    return this
  }

  /** Adds a geometry that already carries its own `color` attribute. */
  addColored(geometry: BufferGeometry): this {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.deleteAttribute('uv')
    this.parts.push(g)
    return this
  }

  build(name: string): Mesh {
    const merged = mergeGeometries(this.parts, false)
    if (!merged) throw new Error(`Could not merge scenery "${name}"`)
    merged.computeBoundingSphere()
    const mesh = new Mesh(merged, sceneryMaterial)
    mesh.name = name
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.parts.forEach((p) => p.dispose())
    this.parts = []
    return mesh
  }
}
