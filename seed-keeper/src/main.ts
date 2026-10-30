import './style.css'
import { Mesh, MeshBasicMaterial, Raycaster, RingGeometry, Timer, Vector2, Vector3 } from 'three'
import { createStage } from './engine/renderer'
import { FollowCamera } from './engine/camera'
import { Input } from './engine/input'
import { grade, setSaturation, shaderTime } from './engine/colorGrade'
import { buildVillage } from './world/village'
import { buildGrass } from './world/grass'
import { Lighting, TIMES_OF_DAY, type TimeOfDayName } from './world/lighting'
import { WORLD } from './game/config'
import { Player } from './game/player'
import { groundHeight } from './world/terrain'
import { addControlsHint, addExperienceSwitch, createOverlayRoot, DebugOverlay } from './ui/overlay'

/**
 * Milestone 1: the village of Vrindagram with lighting, fog, a follow camera and a walkable Mitra.
 * Later milestones add characters, gardening, dialogue and the five levels on top of this.
 */
const app = document.getElementById('app')!
const { renderer, scene } = createStage(app)
const ui = createOverlayRoot(app)
addExperienceSwitch(ui)
const hint = addControlsHint(ui)
const debug = new URLSearchParams(location.search).has('debug') ? new DebugOverlay(ui) : null

const village = buildVillage()
scene.add(village.root)
scene.add(buildGrass())

const lighting = new Lighting(scene)
lighting.setTime('morning', 0)
setSaturation(1)

// Mitra starts on the road, looking toward the garden.
const player = new Player(WORLD.garden.x - 2, WORLD.garden.z - 9)
scene.add(player.mitra.root)

const follow = new FollowCamera(window.innerWidth / window.innerHeight)
follow.yaw = 0.35
const focus = new Vector3()
const updateFocus = () => focus.set(player.position.x, player.position.y + 1.1, player.position.z)
updateFocus()
follow.snap(focus)

const input = new Input(renderer.domElement, ui)

// Tap / click the ground to walk there; a soft ring marks the spot.
const raycaster = new Raycaster()
const pointer = new Vector2()
const marker = new Mesh(new RingGeometry(0.25, 0.4, 20), new MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, depthWrite: false }))
marker.rotation.x = -Math.PI / 2
marker.visible = false
scene.add(marker)
input.onTap(({ x, y }) => {
  pointer.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1)
  raycaster.setFromCamera(pointer, follow.camera)
  const hit = raycaster.intersectObject(village.terrain, false)[0]
  if (!hit) return
  player.walkTo(hit.point)
  marker.position.set(hit.point.x, groundHeight(hit.point.x, hit.point.z) + 0.05, hit.point.z)
  ;(marker.material as MeshBasicMaterial).opacity = 0.9
})

// Debug helpers: 1–5 preview each time of day, [ and ] change the colour grade.
if (debug) {
  const names = Object.keys(TIMES_OF_DAY) as TimeOfDayName[]
  window.addEventListener('keydown', (e) => {
    const n = Number(e.key)
    if (n >= 1 && n <= names.length) lighting.setTime(names[n - 1], 1.5)
    if (e.key === '[') setSaturation(grade.value - 0.1)
    if (e.key === ']') setSaturation(grade.value + 0.1)
  })
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight)
  follow.resize(window.innerWidth / window.innerHeight)
})

const timer = new Timer()
let walkedFor = 0

renderer.setAnimationLoop((time) => {
  timer.update(time)
  const dt = Math.min(0.05, timer.getDelta())
  shaderTime.value += dt

  const orbit = input.consumeOrbit()
  follow.orbit(orbit.dx, orbit.dy, orbit.zoom)
  player.update(dt, input, follow.yaw)
  updateFocus()
  follow.update(focus, dt)
  lighting.update(dt, focus)

  // Ambient life: drifting clouds, the swing rocking gently, the tap marker fading.
  for (const cloud of village.clouds.children) {
    cloud.position.x += cloud.userData.speed * dt
    if (cloud.position.x > 70) cloud.position.x = -70
  }
  village.swing.rotation.z = Math.sin(shaderTime.value * 1.1) * 0.12
  const markerMat = marker.material as MeshBasicMaterial
  markerMat.opacity = Math.max(0, markerMat.opacity - dt * (player.target ? 0.3 : 2))
  marker.visible = markerMat.opacity > 0.01

  // Fade the controls hint once the player has walked around for a bit.
  if (player.speed > 1) walkedFor += dt
  if (walkedFor > 4) hint.style.opacity = '0'

  debug?.update(dt, {
    pos: `${player.position.x.toFixed(1)}, ${player.position.z.toFixed(1)}`,
    saturation: grade.value.toFixed(1),
    calls: renderer.info.render.calls,
    tris: renderer.info.render.triangles,
  })
  renderer.render(scene, follow.camera)
})
