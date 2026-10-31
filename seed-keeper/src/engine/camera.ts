import { PerspectiveCamera, Vector3 } from 'three'
import { CAMERA } from '../game/config'

/**
 * Third-person follow camera with exponential damping.
 * The player can orbit (yaw freely, pitch within limits) and zoom a little.
 */
export class FollowCamera {
  readonly camera: PerspectiveCamera
  yaw = 0
  pitch: number = CAMERA.pitch
  distance: number = CAMERA.distance
  private readonly focus = new Vector3()
  private readonly desired = new Vector3()
  /** When set, the camera is driven by a cutscene instead of following. */
  override: { position: Vector3; lookAt: Vector3 } | null = null

  constructor(aspect: number) {
    this.camera = new PerspectiveCamera(CAMERA.fov, aspect, 0.1, 800)
  }

  orbit(dx: number, dy: number, zoom: number): void {
    this.yaw -= dx * 0.006
    this.pitch = Math.max(CAMERA.minPitch, Math.min(CAMERA.maxPitch, this.pitch + dy * 0.004))
    this.distance = Math.max(CAMERA.minDistance, Math.min(CAMERA.maxDistance, this.distance + zoom * 0.8))
  }

  /** Snap straight to the target (used when a level starts). */
  snap(target: Vector3): void {
    this.focus.copy(target)
    this.computeDesired()
    this.camera.position.copy(this.desired)
    this.camera.lookAt(this.focus)
  }

  update(target: Vector3, dt: number): void {
    const k = 1 - Math.exp(-CAMERA.damping * dt)
    if (this.override) {
      this.camera.position.lerp(this.override.position, k)
      this.focus.lerp(this.override.lookAt, k)
      this.camera.lookAt(this.focus)
      return
    }
    this.focus.lerp(target, k)
    this.computeDesired()
    this.camera.position.lerp(this.desired, k)
    this.camera.lookAt(this.focus)
  }

  private computeDesired() {
    const horizontal = Math.cos(this.pitch) * this.distance
    this.desired.set(
      this.focus.x + Math.sin(this.yaw) * horizontal,
      this.focus.y + Math.sin(this.pitch) * this.distance,
      this.focus.z + Math.cos(this.yaw) * horizontal,
    )
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()
  }
}
