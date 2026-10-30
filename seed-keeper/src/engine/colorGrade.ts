import type { Material } from 'three'

/**
 * One global saturation value shared by every world material.
 * 0 = the grey-brown, drained village of the prologue; 1 = full storybook colour.
 * Later milestones tie this to the Steady Heart score.
 */
export const grade = { value: 0.35 }

/** Shared clock for shader animation (water ripples, swaying grass). */
export const shaderTime = { value: 0 }

const uniformRef = { uSaturation: { value: grade.value } }

export function setSaturation(v: number): void {
  grade.value = Math.max(0, Math.min(1, v))
  uniformRef.uSaturation.value = grade.value
}

/**
 * Injects the colour-grade step at the very end of a built-in material's fragment shader.
 * Desaturated colours are tinted slightly warm so the drained village reads as dusty, not cold.
 */
export function gradeMaterial<T extends Material>(material: T): T {
  const previous = material.onBeforeCompile
  // Three caches compiled shaders by this key; include any earlier tweak (water, grass) so they never collide.
  const previousKey = material.customProgramCacheKey()
  material.customProgramCacheKey = () => `sk-grade|${previousKey}`
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    shader.uniforms.uSaturation = uniformRef.uSaturation
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float uSaturation;\nvoid main() {')
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        float sk_luma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 sk_dusty = vec3(sk_luma) * vec3(1.06, 0.98, 0.88);
        gl_FragColor.rgb = mix(sk_dusty, gl_FragColor.rgb, uSaturation);`,
      )
  }
  return material
}
