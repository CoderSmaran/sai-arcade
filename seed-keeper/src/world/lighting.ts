import { BackSide, Color, DirectionalLight, Fog, HemisphereLight, Mesh, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import { RENDER } from '../game/config'

/** Each level has its own time of day. Values are blended smoothly when switching. */
export interface TimeOfDay {
  skyTop: number
  skyBottom: number
  fog: number
  fogNear: number
  fogFar: number
  sun: number
  sunIntensity: number
  sunDirection: [number, number, number]
  hemiSky: number
  hemiGround: number
  hemiIntensity: number
}

export const TIMES_OF_DAY = {
  /** Title screen and prologue: grey, dry dawn. */
  dawn: { skyTop: 0x8d9bb5, skyBottom: 0xe8c9a8, fog: 0xd9c4ad, fogNear: 30, fogFar: 95, sun: 0xffd2a1, sunIntensity: 1.6, sunDirection: [-0.6, 0.35, -0.5], hemiSky: 0xbfc8da, hemiGround: 0x7a6650, hemiIntensity: 1.0 },
  /** Level 1: clear morning. */
  morning: { skyTop: 0x6fb2e6, skyBottom: 0xf4e3c3, fog: 0xe7e2cf, fogNear: 35, fogFar: 110, sun: 0xfff1d6, sunIntensity: 2.6, sunDirection: [-0.5, 0.75, -0.35], hemiSky: 0xcfe6ff, hemiGround: 0x7d6a45, hemiIntensity: 1.15 },
  /** Level 2: storm. */
  storm: { skyTop: 0x3c4655, skyBottom: 0x6b7480, fog: 0x5c6670, fogNear: 12, fogFar: 60, sun: 0xaab6c8, sunIntensity: 0.7, sunDirection: [0.2, 0.9, 0.3], hemiSky: 0x7f8c9d, hemiGround: 0x3b3a33, hemiIntensity: 1.0 },
  /** Level 3: golden afternoon. */
  golden: { skyTop: 0x6aa5d8, skyBottom: 0xffd79a, fog: 0xf3d6a6, fogNear: 35, fogFar: 110, sun: 0xffc977, sunIntensity: 2.7, sunDirection: [0.6, 0.45, 0.4], hemiSky: 0xffe2b5, hemiGround: 0x7b5a35, hemiIntensity: 1.1 },
  /** Level 4: festival sunset. */
  sunset: { skyTop: 0x5a4d8c, skyBottom: 0xff9a5c, fog: 0xe89a74, fogNear: 30, fogFar: 100, sun: 0xff9d57, sunIntensity: 2.2, sunDirection: [0.8, 0.22, 0.2], hemiSky: 0xffb38a, hemiGround: 0x5b3d2e, hemiIntensity: 1.0 },
  /** Level 2's "walk away" scene: rainy night. */
  night: { skyTop: 0x0f1630, skyBottom: 0x2a3150, fog: 0x1d2440, fogNear: 10, fogFar: 50, sun: 0x8fa3d6, sunIntensity: 0.45, sunDirection: [-0.3, 0.8, 0.4], hemiSky: 0x4a5a8a, hemiGround: 0x1a1a22, hemiIntensity: 0.7 },
} satisfies Record<string, TimeOfDay>

export type TimeOfDayName = keyof typeof TIMES_OF_DAY

const lerpColor = (out: Color, a: number, b: number, t: number) => out.set(a).lerp(new Color(b), t)

export class Lighting {
  readonly sun = new DirectionalLight()
  readonly hemi = new HemisphereLight()
  private readonly sky: Mesh<SphereGeometry, ShaderMaterial>
  private from: TimeOfDay = TIMES_OF_DAY.dawn
  private to: TimeOfDay = TIMES_OF_DAY.dawn
  private t = 1
  private duration = 1
  private readonly target = new Vector3()
  private dir: [number, number, number] = [0, 1, 0]
  private baseHemi = 1

  constructor(private scene: Scene) {
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(RENDER.shadowMapSize, RENDER.shadowMapSize)
    const cam = this.sun.shadow.camera
    cam.left = -34
    cam.right = 34
    cam.top = 34
    cam.bottom = -34
    cam.near = 1
    cam.far = 140
    this.sun.shadow.bias = -0.0008
    this.sun.shadow.normalBias = 0.03
    scene.add(this.sun, this.sun.target, this.hemi)

    this.sky = new Mesh(
      new SphereGeometry(380, 24, 12),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new Color() }, bottom: { value: new Color() }, horizon: { value: new Color() } },
        vertexShader: `varying float vH; void main() { vH = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 top;
          uniform vec3 bottom;
          uniform vec3 horizon;
          varying float vH;
          void main() {
            vec3 sky = mix(bottom, top, smoothstep(0.02, 0.6, vH));
            // At and below the horizon the sky becomes the fog colour, so far-off land melts into it.
            gl_FragColor = vec4(mix(horizon, sky, smoothstep(-0.02, 0.14, vH)), 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    )
    this.sky.name = 'sky'
    scene.add(this.sky)
    scene.fog = new Fog(0xffffff, 30, 100)
    this.apply(TIMES_OF_DAY.dawn)
  }

  /** Blend to a new time of day over `seconds` (0 = instant). */
  setTime(name: TimeOfDayName, seconds = 2): void {
    this.from = this.current()
    this.to = TIMES_OF_DAY[name]
    this.t = seconds <= 0 ? 1 : 0
    this.duration = Math.max(0.001, seconds)
    if (seconds <= 0) this.apply(this.to)
  }

  update(dt: number, focus: Vector3): void {
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.duration)
      this.apply(this.current())
    }
    // Keep the shadow camera centred on the action for crisp shadows.
    const d = this.dir
    this.target.copy(focus)
    this.sun.target.position.copy(this.target)
    this.sun.position.set(this.target.x + d[0] * 60, this.target.y + d[1] * 60, this.target.z + d[2] * 60)
    this.sky.position.copy(focus)
  }

  private current(): TimeOfDay {
    if (this.t >= 1) return this.to
    const k = this.t * this.t * (3 - 2 * this.t)
    const mixN = (a: number, b: number) => a + (b - a) * k
    const mixC = (a: number, b: number) => lerpColor(new Color(), a, b, k).getHex()
    return {
      skyTop: mixC(this.from.skyTop, this.to.skyTop),
      skyBottom: mixC(this.from.skyBottom, this.to.skyBottom),
      fog: mixC(this.from.fog, this.to.fog),
      fogNear: mixN(this.from.fogNear, this.to.fogNear),
      fogFar: mixN(this.from.fogFar, this.to.fogFar),
      sun: mixC(this.from.sun, this.to.sun),
      sunIntensity: mixN(this.from.sunIntensity, this.to.sunIntensity),
      sunDirection: [0, 1, 2].map((i) => mixN(this.from.sunDirection[i], this.to.sunDirection[i])) as [number, number, number],
      hemiSky: mixC(this.from.hemiSky, this.to.hemiSky),
      hemiGround: mixC(this.from.hemiGround, this.to.hemiGround),
      hemiIntensity: mixN(this.from.hemiIntensity, this.to.hemiIntensity),
    }
  }

  private apply(t: TimeOfDay) {
    this.dir = t.sunDirection
    this.sky.material.uniforms.top.value.set(t.skyTop)
    this.sky.material.uniforms.bottom.value.set(t.skyBottom)
    this.sky.material.uniforms.horizon.value.set(t.fog)
    const fog = this.scene.fog as Fog
    fog.color.set(t.fog)
    fog.near = t.fogNear
    fog.far = t.fogFar
    this.sun.color.set(t.sun)
    this.sun.intensity = t.sunIntensity
    this.hemi.color.set(t.hemiSky)
    this.hemi.groundColor.set(t.hemiGround)
    this.hemi.intensity = t.hemiIntensity
    this.baseHemi = t.hemiIntensity
  }

  /** Brighten the sky light for a lightning flash (0 = none, 1 = full flash). */
  flash(k: number): void {
    this.hemi.intensity = this.baseHemi + 1.2 * k
  }
}
