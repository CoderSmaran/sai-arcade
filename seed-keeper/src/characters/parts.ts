import { BufferGeometry, Mesh, MeshStandardMaterial } from 'three'
import { gradeMaterial } from '../engine/colorGrade'

const cache = new Map<number, MeshStandardMaterial>()

/** Flat-shaded storybook material, shared per colour and tied into the global colour grade. */
export function toonMat(color: number): MeshStandardMaterial {
  let m = cache.get(color)
  if (!m) {
    m = gradeMaterial(new MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 }))
    cache.set(color, m)
  }
  return m
}

export function part(geometry: BufferGeometry, color: number, x = 0, y = 0, z = 0): Mesh {
  const mesh = new Mesh(geometry, toonMat(color))
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  return mesh
}
