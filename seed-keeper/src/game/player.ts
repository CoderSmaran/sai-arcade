import { Vector3 } from 'three'
import { PLAYER } from './config'
import type { Input } from '../engine/input'
import { createMitra } from '../characters/cast'
import type { Pose } from '../characters/figure'
import { moveWithCollision } from '../world/collision'
import { groundHeight } from '../world/terrain'

/** Moves Mitra from keyboard / joystick input, or walks to a tapped spot. */
export class Player {
  readonly figure
  /** Mitra's watering can (hidden until Tulsi's seeds start the gardening). */
  readonly can
  readonly position = new Vector3()
  heading = Math.PI
  speed = 0
  /** Where a tap/click asked us to walk, if anywhere. */
  target: Vector3 | null = null
  private stuckTime = 0
  /** While > 0 Mitra is busy (planting, watering…) and can't walk. */
  private actionTime = 0
  private actionDone: (() => void) | null = null
  /** Input is ignored during dialogue and cutscenes. */
  frozen = false
  /** Called when a tap-to-walk target is reached. */
  onArrive: (() => void) | null = null

  constructor(x: number, z: number) {
    const { figure, can } = createMitra()
    this.figure = figure
    this.can = can
    this.position.set(x, groundHeight(x, z), z)
    this.figure.root.position.copy(this.position)
  }

  walkTo(point: Vector3, onArrive: (() => void) | null = null): void {
    this.target = point.clone()
    this.stuckTime = 0
    this.onArrive = onArrive
  }

  /** Place Mitra somewhere instantly (level starts, cutscenes). */
  teleport(x: number, z: number, heading = this.heading): void {
    this.position.set(x, groundHeight(x, z), z)
    this.heading = heading
    this.target = null
    this.onArrive = null
    this.speed = 0
    this.figure.root.position.copy(this.position)
    this.figure.root.rotation.y = heading
  }

  get busy(): boolean {
    return this.actionTime > 0
  }

  /** Play an action pose for a moment (facing a point), then call `done`. */
  perform(pose: Pose, seconds: number, face: { x: number; z: number } | null, done?: () => void): void {
    this.figure.pose = pose
    this.actionTime = seconds
    this.actionDone = done ?? null
    this.target = null
    if (face) this.heading = Math.atan2(face.x - this.position.x, face.z - this.position.z)
  }

  /** Turn to look at something (used when talking). */
  faceTowards(x: number, z: number): void {
    this.heading = Math.atan2(x - this.position.x, z - this.position.z)
  }

  update(dt: number, input: Input, cameraYaw: number): void {
    if (this.actionTime > 0) {
      this.actionTime -= dt
      this.speed = 0
      if (this.actionTime <= 0) {
        this.figure.pose = 'stand'
        const done = this.actionDone
        this.actionDone = null
        done?.()
      }
      this.syncModel(dt)
      return
    }
    if (this.frozen) {
      // A tap-to-walk in progress must not carry on (or fire its action) during a scene.
      this.target = null
      this.onArrive = null
    }
    const intent = this.frozen ? { x: 0, y: 0, run: false } : input.moveVector()
    let dx = 0
    let dz = 0
    let run = intent.run

    if (intent.x !== 0 || intent.y !== 0) {
      this.target = null
      this.onArrive = null
      // Camera-relative movement: "up" always walks away from the camera.
      const fx = -Math.sin(cameraYaw)
      const fz = -Math.cos(cameraYaw)
      dx = fx * intent.y - fz * intent.x
      dz = fz * intent.y + fx * intent.x
    } else if (this.target) {
      const tx = this.target.x - this.position.x
      const tz = this.target.z - this.position.z
      const d = Math.hypot(tx, tz)
      if (d < 0.25) {
        this.target = null
        const arrive = this.onArrive
        this.onArrive = null
        arrive?.()
      } else {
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
        if (this.stuckTime > 0.6) {
          this.target = null
          // Close enough to use what was tapped? Then still do it.
          const arrive = this.onArrive
          this.onArrive = null
          arrive?.()
        }
      } else this.stuckTime = 0

      const desired = Math.atan2(dx, dz)
      let diff = desired - this.heading
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      this.heading += diff * Math.min(1, dt * PLAYER.turnSpeed)
    } else {
      this.speed *= 0.8
    }

    this.syncModel(dt)
  }

  private syncModel(dt: number): void {
    const gy = groundHeight(this.position.x, this.position.z)
    this.position.y += (gy - this.position.y) * Math.min(1, dt * 14)
    this.figure.root.position.copy(this.position)
    this.figure.root.rotation.y = this.heading
    this.figure.animate(dt, this.speed)
  }
}
