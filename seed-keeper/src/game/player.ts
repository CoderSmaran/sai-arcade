import { Vector3 } from 'three'
import { PLAYER } from './config'
import type { Input } from '../engine/input'
import { Mitra } from '../characters/mitra'
import { moveWithCollision } from '../world/collision'
import { groundHeight } from '../world/terrain'

/** Moves Mitra from keyboard / joystick input, or walks to a tapped spot. */
export class Player {
  readonly mitra = new Mitra()
  readonly position = new Vector3()
  heading = Math.PI
  speed = 0
  /** Where a tap/click asked us to walk, if anywhere. */
  target: Vector3 | null = null
  private stuckTime = 0

  constructor(x: number, z: number) {
    this.position.set(x, groundHeight(x, z), z)
    this.mitra.root.position.copy(this.position)
  }

  walkTo(point: Vector3): void {
    this.target = point.clone()
    this.stuckTime = 0
  }

  update(dt: number, input: Input, cameraYaw: number): void {
    const intent = input.moveVector()
    let dx = 0
    let dz = 0
    let run = intent.run

    if (intent.x !== 0 || intent.y !== 0) {
      this.target = null
      // Camera-relative movement: "up" always walks away from the camera.
      const fx = -Math.sin(cameraYaw)
      const fz = -Math.cos(cameraYaw)
      dx = fx * intent.y - fz * intent.x
      dz = fz * intent.y + fx * intent.x
    } else if (this.target) {
      const tx = this.target.x - this.position.x
      const tz = this.target.z - this.position.z
      const d = Math.hypot(tx, tz)
      if (d < 0.25) this.target = null
      else {
        dx = tx / d
        dz = tz / d
        run = d > 6
      }
    }

    const len = Math.hypot(dx, dz)
    const targetSpeed = len > 0 ? (run ? PLAYER.runSpeed : PLAYER.walkSpeed) * Math.min(1, len) : 0
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 10)

    if (len > 0.01) {
      const step = this.speed * dt
      const before = { x: this.position.x, z: this.position.z }
      const next = moveWithCollision(this.position.x, this.position.z, (dx / len) * step, (dz / len) * step, PLAYER.radius)
      this.position.x = next.x
      this.position.z = next.z
      const moved = Math.hypot(next.x - before.x, next.z - before.z)
      // Give up on a tap target we can't reach (e.g. across the river)
      if (this.target && moved < step * 0.2) {
        this.stuckTime += dt
        if (this.stuckTime > 0.6) this.target = null
      } else this.stuckTime = 0

      const desired = Math.atan2(dx, dz)
      let diff = desired - this.heading
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      this.heading += diff * Math.min(1, dt * PLAYER.turnSpeed)
    } else {
      this.speed *= 0.8
    }

    const gy = groundHeight(this.position.x, this.position.z)
    this.position.y += (gy - this.position.y) * Math.min(1, dt * 14)
    this.mitra.root.position.copy(this.position)
    this.mitra.root.rotation.y = this.heading
    this.mitra.animate(dt, this.speed)
  }
}
