import { Color, ConeGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Euler, Vector3 } from 'three'
import { worldRandom } from '../engine/random'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RENDER, WORLD } from '../game/config'
import { gradeMaterial, shaderTime } from '../engine/colorGrade'
import { obstacles } from './collision'
import { surfaceAt, terrainHeight } from './terrain'

/** How hard the wind pushes the grass (0 calm, ~1 storm). Shared with the shader. */
export const wind = { value: 0.15 }

/** Thousands of grass tufts in a single instanced draw call, swaying in a vertex shader. */
export function buildGrass(): InstancedMesh {
  // A tuft is three thin blades leaning outwards.
  const blades = [0, 1, 2].map((i) => {
    const g = new ConeGeometry(0.05, 0.55, 3, 1, true)
    g.translate(0, 0.27, 0)
    g.rotateZ(0.25)
    g.rotateY((i / 3) * Math.PI * 2)
    return g
  })
  const tuft = mergeGeometries(blades)!
  tuft.deleteAttribute('uv')

  const material = new MeshStandardMaterial({ flatShading: true, roughness: 1 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shaderTime
    shader.uniforms.uWind = wind
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float uTime;\nuniform float uWind;\nvoid main() {')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 sk_root = instanceMatrix[3].xyz;
        float sk_sway = sin(uTime * (1.4 + uWind * 3.0) + sk_root.x * 0.45 + sk_root.z * 0.37);
        float sk_bend = position.y * (0.08 + uWind * 0.55);
        transformed.x += sk_sway * sk_bend;
        transformed.z += (sk_sway * 0.5 + uWind * 0.6) * sk_bend;`,
      )
  }
  material.customProgramCacheKey = () => 'sk-grass'
  gradeMaterial(material)

  const mesh = new InstancedMesh(tuft, material, RENDER.grassCount)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  const m = new Matrix4()
  const q = new Quaternion()
  const c = new Color()
  let n = 0
  for (let tries = 0; n < RENDER.grassCount && tries < RENDER.grassCount * 6; tries++) {
    const x = (worldRandom.next() * 2 - 1) * (WORLD.walkHalf + 4)
    const z = (worldRandom.next() * 2 - 1) * (WORLD.walkHalf + 4)
    const s = surfaceAt(x, z)
    if (s !== 'grass' && s !== 'hill') continue
    if (obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < o.r)) continue
    const scale = 0.7 + worldRandom.next() * 0.8
    q.setFromEuler(new Euler(0, worldRandom.next() * Math.PI * 2, 0))
    m.compose(new Vector3(x, terrainHeight(x, z) - 0.02, z), q, new Vector3(scale, scale, scale))
    mesh.setMatrixAt(n, m)
    c.setHSL(0.22 + worldRandom.next() * 0.06, 0.5, 0.36 + worldRandom.next() * 0.12)
    mesh.setColorAt(n, c)
    n++
  }
  mesh.count = n
  mesh.receiveShadow = true
  mesh.name = 'grass'
  return mesh
}
