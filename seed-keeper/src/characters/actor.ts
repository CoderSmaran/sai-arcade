import { Vector3 } from 'three'
import type { Figure } from './figure'
import { moveWithCollision } from '../world/collision'
import { groundHeight } from '../world/terrain'

/**
 * Anything that walks around the village: a model plus position, heading and simple steering.
 * Supports walking to a point, following another actor, and facing something.
 */
export interface Animated {
  root: Figure['root']
  animate(dt: number, speed: number): void
}

/** Anything that can be followed: an actor or the player. */
export interface Leader {
  position: Vector3
  heading: number
}

export class Actor {
  readonly position = new Vector3()
  heading = 0
  speed = 0
  walkSpeed = 2.2
  radius = 0.35
  climbsFences = false
  private target: { x: number; z: number; run: boolean; done?: () => void } | null = null
  private followTarget: { actor: Leader; distance: number; side: number } | null = null
  private faceTarget: { x: number; z: number } | null = null
  private stuck = 0
  private bestDistance = Infinity

  constructor(readonly model: Animated, x: number, z: number, heading = 0) {
    this.position.set(x, groundHeight(x, z), z)
    this.heading = heading
    this.sync()
  }

  get busy(): boolean {
    return this.target !== null
  }

  walkTo(x: number, z: number, done?: () => void, run = false): void {
    this.followTarget = null
    this.target = { x, z, run, done }
    this.stuck = 0
    this.bestDistance = Infinity
  }

  /** Walk to a point and resolve when there (handy for scripted scenes). */
  walkToAsync(x: number, z: number, run = false): Promise<void> {
    return new Promise((resolve) => this.walkTo(x, z, resolve, run))
  }

  follow(actor: Leader, distance = 1.6, side = 0): void {
    this.target = null
    this.followTarget = { actor, distance, side }
  }

  stop(): void {
    this.target = null
    this.followTarget = null
  }

  face(x: number, z: number): void {
    this.faceTarget = { x, z }
  }

  teleport(x: number, z: number, heading = this.heading): void {
    this.position.set(x, groundHeight(x, z), z)
    this.heading = heading
    this.target = null
    this.sync()
  }

  update(dt: number): void {
    let goal: { x: number; z: number } | null = null
    let run = false
    let arriveDist = 0.2
    if (this.target) {
      goal = this.target
      run = this.target.run
    } else if (this.followTarget) {
      const f = this.followTarget
      const a = f.actor
      // Stand a little behind and to one side of the leader.
      goal = {
        x: a.position.x - Math.sin(a.heading) * f.distance + Math.cos(a.heading) * f.side,
        z: a.position.z - Math.cos(a.heading) * f.distance - Math.sin(a.heading) * f.side,
      }
      arriveDist = 0.5
      run = Math.hypot(goal.x - this.position.x, goal.z - this.position.z) > 4
    }

    let dx = 0
    let dz = 0
    if (goal) {
      const tx = goal.x - this.position.x
      const tz = goal.z - this.position.z
      const d = Math.hypot(tx, tz)
      if (d < arriveDist) {
        if (this.target) {
          const done = this.target.done
          this.target = null
          done?.()
        }
      } else {
        dx = tx / d
        dz = tz / d
      }
    }

    const targetSpeed = dx || dz ? this.walkSpeed * (run ? 1.8 : 1) : 0
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 8)
    if (dx || dz) {
      const step = this.speed * dt
      const next = moveWithCollision(this.position.x, this.position.z, dx * step, dz * step, this.radius, this.climbsFences)
      this.position.x = next.x
      this.position.z = next.z
      const remaining = Math.hypot(goal!.x - next.x, goal!.z - next.z)
      if (this.target && remaining > this.bestDistance - 0.02) {
        // Not getting any closer: give up gracefully rather than walking into a wall forever.
        this.stuck += dt
        if (this.stuck > 1.2) {
          const done = this.target.done
          this.target = null
          done?.()
        }
      } else {
        this.stuck = 0
        this.bestDistance = remaining
      }
      this.turnTowards(Math.atan2(dx, dz), dt)
      this.faceTarget = null
    } else if (this.faceTarget) {
      this.turnTowards(Math.atan2(this.faceTarget.x - this.position.x, this.faceTarget.z - this.position.z), dt)
    }

    const gy = groundHeight(this.position.x, this.position.z)
    this.position.y += (gy - this.position.y) * Math.min(1, dt * 12)
    this.sync()
    this.model.animate(dt, this.speed)
  }

  private turnTowards(angle: number, dt: number) {
    let diff = angle - this.heading
    diff = Math.atan2(Math.sin(diff), Math.cos(diff))
    this.heading += diff * Math.min(1, dt * 8)
  }

  private sync() {
    this.model.root.position.copy(this.position)
    this.model.root.rotation.y = this.heading
  }
}
