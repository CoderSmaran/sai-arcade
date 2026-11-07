import { Mesh, MeshBasicMaterial, Raycaster, RingGeometry, Timer, Vector2, Vector3 } from 'three'
import { createStage } from '../engine/renderer'
import { FollowCamera } from '../engine/camera'
import { Input } from '../engine/input'
import { grade, setSaturation, shaderTime } from '../engine/colorGrade'
import { audio } from '../engine/audio'
import { Particles } from '../engine/particles'
import { buildVillage, type Village } from '../world/village'
import { buildGrass, wind } from '../world/grass'
import { buildFarlands } from '../world/farlands'
import { Lighting, TIMES_OF_DAY, type TimeOfDayName } from '../world/lighting'
import { Garden, type Plot, type PlotAction } from '../world/plots'
import { groundHeight } from '../world/terrain'
import { People } from '../characters/people'
import { addControlsHint, addExperienceSwitch, createOverlayRoot, DebugOverlay } from '../ui/overlay'
import { Hud } from '../ui/hud'
import { HelpPanel } from '../ui/help'
import { Minimap } from '../ui/minimap'
import { addVerseRibbon } from '../ui/verseLine'
import { GARDEN, WORLD } from './config'
import { GameState } from './GameState'
import { Interaction } from './interaction'
import { Player } from './player'
import { Dialogue } from '../dialogue/Dialogue'
import { Weather } from '../world/weather'
import { buildFestival } from '../world/festival'
import type { Group } from 'three'
import { KapiBrain } from '../characters/kapiBrain'

const ACTION_LABEL: Record<PlotAction, string> = {
  plant: 'Plant a seed',
  // (planting also waters it)
  water: 'Water',
  weed: 'Pull the weed',
  replant: 'Replant (the storm killed it)',
  cover: 'Cover the seedling',
  tie: 'Tie the stem',
  harvest: 'Pick the fruit',
}

/**
 * Owns every system and runs the frame loop. Levels (later milestones) drive the story
 * by calling into this object: moving people, setting objectives, starting dialogue.
 */
export class Game {
  readonly app: HTMLElement
  readonly ui: HTMLElement
  readonly renderer
  readonly scene
  readonly state = new GameState()
  readonly village: Village
  readonly lighting: Lighting
  readonly particles: Particles
  readonly garden: Garden
  readonly people: People
  readonly player: Player
  readonly follow: FollowCamera
  readonly input: Input
  readonly interaction = new Interaction()
  readonly hud: Hud
  readonly help: HelpPanel
  readonly minimap: Minimap
  /** Debug-only game speed (?debug&speed=3), used by automated tests. */
  private readonly timeScale: number
  readonly debug: DebugOverlay | null
  readonly dialogue: Dialogue
  readonly kapiBrain: KapiBrain
  readonly weather: Weather
  readonly festival: Group
  private readonly hint: HTMLElement
  private ribbon!: HTMLElement
  /** Set once the player has learned to move (after the Prologue); the controls hint stays hidden. */
  hintRetired = false
  private readonly marker: Mesh
  private readonly focus = new Vector3()
  private readonly timer = new Timer()
  private readonly frameHooks: ((dt: number) => void)[] = []
  /** Gardening actions are only offered once Tulsi has handed over the seeds. */
  gardeningEnabled = false
  private walkedFor = 0
  /** Last frame's delta time, for level scripts that count game time. */
  lastDt = 0
  /** Colour recovery: the world's saturation eases toward this value. */
  targetSaturation = 1
  private birdTimer = 4

  constructor() {
    this.app = document.getElementById('app')!
    const { renderer, scene } = createStage(this.app)
    this.renderer = renderer
    this.scene = scene
    this.ui = createOverlayRoot(this.app)
    addExperienceSwitch(this.ui)
    this.hint = addControlsHint(this.ui)
    const params = new URLSearchParams(location.search)
    this.debug = params.has('debug') ? new DebugOverlay(this.ui) : null

    this.village = buildVillage()
    scene.add(this.village.root)
    scene.add(buildGrass())
    buildFarlands(scene)
    this.lighting = new Lighting(scene)
    this.particles = new Particles(scene)
    this.garden = new Garden(scene, (n) => this.state.addFruit(n))
    this.people = new People(scene)

    const spawn = params.has('debug') && params.get('spawn')?.split(',').map(Number)
    this.player = new Player(spawn ? spawn[0] : WORLD.garden.x - 2, spawn ? spawn[1] : WORLD.garden.z - 9)
    scene.add(this.player.figure.root)
    this.player.can.visible = false

    this.follow = new FollowCamera(window.innerWidth / window.innerHeight)
    this.follow.yaw = spawn && spawn.length > 2 ? spawn[2] : 0.35
    this.updateFocus()
    this.follow.snap(this.focus)

    this.input = new Input(renderer.domElement, this.ui)
    this.hud = new Hud(this.ui, this.state)
    this.minimap = new Minimap(this.ui, this)
    this.help = new HelpPanel(this.ui)
    this.timeScale = params.has('debug') ? Math.max(1, Math.min(4, Number(params.get('speed') ?? 1))) : 1
    this.buildCornerButtons()
    this.ribbon = addVerseRibbon(this.ui)
    this.marker = new Mesh(new RingGeometry(0.25, 0.4, 20), new MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, depthWrite: false }))
    this.marker.rotation.x = -Math.PI / 2
    this.marker.visible = false
    scene.add(this.marker)

    this.weather = new Weather(scene, this.ui, this.lighting)
    this.festival = buildFestival(scene)
    this.dialogue = new Dialogue(this)
    this.kapiBrain = new KapiBrain(this)
    this.registerGardenInteractions()
    this.garden.onEvent((e, plot) => {
      const y = groundHeight(plot.x, plot.z)
      if (e === 'sprouted') {
        audio.chime()
        this.particles.sparkle(plot.x, y, plot.z)
        this.state.remember('sprout', plot.x, plot.z)
      } else if (e === 'tendBare') {
        // Watering a plot that hasn't sprouted: sincere effort with no visible reward.
        this.state.heart('tendBarePlot', plot.id)
      } else if (e === 'fruit') {
        this.particles.burst(plot.x, y + 0.9, plot.z, { count: 6, color: [0xffb35c, 0xe8562e], speed: 0.4, up: 1.2, gravity: 0.5, life: 0.9, glow: true })
      }
    })
    this.bindInput()
    this.bindDebug()
    window.addEventListener('resize', () => {
      renderer.setSize(window.innerWidth, window.innerHeight)
      this.follow.resize(window.innerWidth / window.innerHeight)
    })
  }

  /** Run something every frame (levels use this for their own logic). Returns an unsubscribe function. */
  onFrame(fn: (dt: number) => void): () => void {
    this.frameHooks.push(fn)
    return () => {
      const i = this.frameHooks.indexOf(fn)
      if (i >= 0) this.frameHooks.splice(i, 1)
    }
  }

  setTimeOfDay(name: TimeOfDayName, seconds = 2): void {
    this.lighting.setTime(name, seconds)
  }

  start(): void {
    this.renderer.setAnimationLoop((t) => this.frame(t))
  }

  // ---------------------------------------------------------------------------
  // Gardening

  /** Grandmother Tulsi hands over seeds and her old watering can. */
  giveTools(seeds: number): void {
    this.state.seeds = seeds
    this.state.waterMax = GARDEN.waterCanSize
    this.state.refill()
    this.player.can.visible = true
  }

  /** Turn on planting / watering / weeding (optionally handing over tools first). */
  enableGardening(seeds?: number): void {
    if (seeds !== undefined) this.giveTools(seeds)
    this.gardeningEnabled = true
  }

  private registerGardenInteractions(): void {
    for (const plot of this.garden.plots) this.registerPlot(plot)
    const w = WORLD.well
    this.interaction.add({
      id: 'well',
      position: new Vector3(w.x, 0, w.z),
      radius: 1.25,
      label: () => (this.gardeningEnabled && !this.state.unlimitedWater && this.state.water < this.state.waterMax ? 'Refill the watering can' : null),
      act: () =>
        this.player.perform('water', 1.0, w, () => {
          this.state.refill()
          audio.refill()
          this.particles.splash(w.x, groundHeight(w.x, w.z) + 0.8, w.z)
        }),
    })
  }

  /** Plots are re-registered whenever the field changes size. */
  registerPlot(plot: Plot): void {
    this.interaction.add({
      id: `plot:${plot.id}`,
      position: new Vector3(plot.x, 0, plot.z),
      radius: 0.85,
      hit: [plot.group],
      // A dead plant wins over watering a neighbour, so "Replant" is what you're offered.
      get priority() {
        return plot.state === 'destroyed' ? 1 : 0
      },
      label: () => {
        if (!this.gardeningEnabled) return null
        const action = plot.action(this.garden.storm, this.garden.harvest)
        return action ? ACTION_LABEL[action] : null
      },
      act: () => {
        const action = plot.action(this.garden.storm, this.garden.harvest)
        if (action) this.doPlotAction(plot, action)
      },
    })
  }

  refreshPlotInteractions(): void {
    for (const plot of this.garden.plots) this.registerPlot(plot)
  }

  doPlotAction(plot: Plot, action: PlotAction): void {
    const y = groundHeight(plot.x, plot.z)
    const at = { x: plot.x, z: plot.z }
    const g = this.garden
    switch (action) {
      case 'plant':
      case 'replant':
        if (!this.state.useSeed()) {
          this.hud.toast('No seeds left.')
          audio.sad()
          return
        }
        plot.claimed = true // the children leave this plot to you
        this.player.perform('kneel', 0.9, at, () => {
          plot.claimed = false
          // A child may have got here first: don't replant it again mid-growth.
          if (plot.state !== 'empty' && plot.state !== 'destroyed') return
          // One tap plants the seed and waters it.
          plot.plantSeed()
          plot.waterIt()
          audio.dig()
          audio.splash()
          this.particles.dust(plot.x, y, plot.z)
          this.particles.splash(plot.x, y, plot.z)
          this.state.remember('plant', plot.x, plot.z)
          g.emit(action === 'plant' ? 'planted' : 'replanted', plot)
        })
        break
      case 'water':
        if (!this.state.useWater()) {
          this.hud.toast('The can is empty. Refill it at the well 🪣')
          audio.sad()
          return
        }
        this.player.perform('water', 0.9, at, () => {
          const tendingBare = plot.waterIt()
          audio.splash()
          this.particles.splash(plot.x, y, plot.z)
          this.state.remember(tendingBare ? 'tendBare' : 'water', plot.x, plot.z)
          if (tendingBare) g.emit('tendBare', plot)
          g.emit('watered', plot)
        })
        break
      case 'weed':
        this.player.perform('kneel', 0.8, at, () => {
          plot.pullWeed()
          audio.pluck()
          this.particles.leaves(plot.x, y, plot.z)
          this.state.remember('weed', plot.x, plot.z)
          g.emit('weeded', plot)
        })
        break
      case 'tie':
        this.player.perform('kneel', 0.9, at, () => {
          plot.tieIt()
          audio.pluck()
          this.state.remember('help', plot.x, plot.z)
          g.emit('tied', plot)
        })
        break
      case 'harvest':
        this.player.perform('kneel', 0.8, at, () => {
          plot.harvestIt()
          audio.chime()
          this.particles.burst(plot.x, y + 0.8, plot.z, { count: 14, color: [0xffb35c, 0xe8562e, 0xffd166], speed: 0.8, up: 2, gravity: 2, life: 1, glow: true })
          g.emit('harvested', plot)
        })
        break
      case 'cover':
        this.player.perform('kneel', 0.9, at, () => {
          plot.coverIt()
          audio.pluck()
          g.emit('covered', plot)
        })
        break
    }
  }

  // ---------------------------------------------------------------------------
  // Input

  private bindInput(): void {
    this.input.onInteract(() => this.useCurrent())
    this.hud.onPrompt = () => {
      audio.unlock()
      this.useCurrent()
    }
    const raycaster = new Raycaster()
    const ndc = new Vector2()
    this.input.onTap(({ x, y }) => {
      audio.unlock()
      if (this.player.frozen || this.player.busy) return
      // Tapped something usable? Walk over and use it.
      const item = this.interaction.pick(x, y, this.follow.camera)
      if (item) {
        if (this.interaction.inReach(item, this.player.position)) item.act()
        else {
          const p = this.player.position
          const d = Math.hypot(item.position.x - p.x, item.position.z - p.z)
          const stop = (item.radius + GARDEN.reach * 0.6) / d
          const arrive = () => {
            if (this.interaction.inReach(item, this.player.position) && item.label()) item.act()
          }
          const f = WORLD.garden
          const half = f.spacing * 2.5 + 0.8
          const inField = (px: number, pz: number) => Math.abs(px - f.x) < half && Math.abs(pz - f.z) < half
          if (inField(item.position.x, item.position.z) && !inField(p.x, p.z)) {
            // Outside the fence: go round through the gate, then on to the plot.
            this.player.walkTo(new Vector3(f.x, 0, f.z - half - 0.9), () =>
              this.player.walkTo(new Vector3(f.x, 0, f.z - half + 0.9), () => this.player.walkTo(new Vector3(item.position.x, 0, item.position.z - item.radius - GARDEN.reach * 0.6), arrive)),
            )
          } else {
            this.player.walkTo(new Vector3(item.position.x - (item.position.x - p.x) * stop, 0, item.position.z - (item.position.z - p.z) * stop), arrive)
          }
        }
        return
      }
      ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1)
      raycaster.setFromCamera(ndc, this.follow.camera)
      const hit = raycaster.intersectObject(this.village.terrain, false)[0]
      if (!hit) return
      this.player.walkTo(hit.point)
      this.marker.position.set(hit.point.x, groundHeight(hit.point.x, hit.point.z) + 0.05, hit.point.z)
      ;(this.marker.material as MeshBasicMaterial).opacity = 0.9
    })
    window.addEventListener('keydown', () => audio.unlock(), { once: true })
  }

  /** ❓ and 🗺️ buttons, plus the H and M keys. Mitra waits while either panel is open. */
  private buildCornerButtons(): void {
    const bar = document.createElement('div')
    bar.className = 'corner-buttons'
    bar.innerHTML = '<button type="button" title="How to play (H)" aria-label="How to play">❓</button><button type="button" title="Map (M)" aria-label="Map">🗺️</button>'
    this.ui.appendChild(bar)
    const [helpBtn, mapBtn] = bar.querySelectorAll('button')
    // Drop focus after clicking, so Space (use) doesn't press the button again.
    helpBtn.addEventListener('click', () => {
      helpBtn.blur()
      this.help.toggle()
    })
    mapBtn.addEventListener('click', () => {
      mapBtn.blur()
      this.minimap.toggleBig()
    })
    window.addEventListener('keydown', (e) => {
      if (this.dialogue?.active) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return
      if (e.code === 'KeyH') this.help.toggle()
      if (e.code === 'KeyM') this.minimap.toggleBig()
      if (e.code === 'Escape') {
        if (this.help.open) this.help.close()
        if (this.minimap.bigOpen) this.minimap.toggleBig()
      }
    })
    // First visit: show how to play.
    try {
      if (!localStorage.getItem('seedKeeper:helpSeen')) {
        localStorage.setItem('seedKeeper:helpSeen', '1')
        this.help.show()
      }
    } catch {
      this.help.show()
    }
  }

  /** True while a full-screen panel (help or the big map) is open. */
  get panelOpen(): boolean {
    return this.help.open || this.minimap.bigOpen
  }

  private useCurrent(): void {
    if (this.player.frozen || this.player.busy || this.panelOpen) return
    this.interaction.current?.act()
  }

  private bindDebug(): void {
    if (!this.debug) return
    const names = Object.keys(TIMES_OF_DAY) as TimeOfDayName[]
    window.addEventListener('keydown', (e) => {
      const n = Number(e.key)
      if (e.altKey && n >= 1 && n <= names.length) this.setTimeOfDay(names[n - 1], 1.5)
      if (e.key === '[') this.targetSaturation = Math.max(0, this.targetSaturation - 0.1)
      if (e.key === ']') this.targetSaturation = Math.min(1, this.targetSaturation + 0.1)
    })
  }

  // ---------------------------------------------------------------------------
  // Frame loop

  private updateFocus(): void {
    this.focus.set(this.player.position.x, this.player.position.y + 1.1, this.player.position.z)
  }

  private frame(time: number): void {
    this.timer.update(time)
    // Everything pauses (timers included) while the help panel or big map is open.
    const elapsed = Math.min(0.05, this.timer.getDelta()) * this.timeScale
    const dt = this.panelOpen ? 0 : elapsed
    this.lastDt = dt
    shaderTime.value += dt
    setSaturation(grade.value + (this.targetSaturation - grade.value) * Math.min(1, dt * 0.8))
    this.state.tick(dt)

    const orbit = this.input.consumeOrbit()
    this.follow.orbit(orbit.dx, orbit.dy, orbit.zoom)
    this.player.update(dt, this.input, this.follow.yaw)
    this.kapiBrain.update(dt)
    this.people.update(dt)
    this.garden.update(dt)
    this.particles.update(dt)
    for (const fn of [...this.frameHooks]) fn(dt)

    this.updateFocus()
    this.follow.update(this.focus, dt)
    this.lighting.update(dt, this.focus)
    this.weather.update(dt, this.focus)

    // Interaction prompt
    this.interaction.update(this.player.position, this.player.heading)
    const current = this.player.frozen || this.player.busy ? null : this.interaction.current
    this.hud.setPrompt(current ? current.label() : null)
    this.hud.update(dt)
    this.minimap.update(dt)
    this.minimap.setHidden(this.dialogue.active)

    // Ambient life: clouds, the swing, birdsong in good weather, the tap marker
    for (const cloud of this.village.clouds.children) {
      cloud.position.x += cloud.userData.speed * dt * (1 + wind.value * 4)
      if (cloud.position.x > 70) cloud.position.x = -70
    }
    this.village.swing.rotation.z = Math.sin(shaderTime.value * 1.1) * (0.12 + wind.value * 0.3)
    this.birdTimer -= dt
    if (this.birdTimer <= 0) {
      this.birdTimer = 3 + Math.random() * 6
      if (wind.value < 0.5 && grade.value > 0.5) audio.bird()
    }
    const markerMat = this.marker.material as MeshBasicMaterial
    markerMat.opacity = Math.max(0, markerMat.opacity - dt * (this.player.target ? 0.3 : 2))
    this.marker.visible = markerMat.opacity > 0.01

    if (this.player.speed > 1) this.walkedFor += dt
    // Fade the controls hint after a little walking, and whenever an action prompt needs the space.
    const hintHidden = this.hintRetired || this.walkedFor > 4 || current || this.dialogue.active
    this.hint.style.opacity = hintHidden ? '0' : '1'
    // The verse stays on screen, stepping aside for prompts, conversations and the controls hint.
    this.ribbon.style.opacity = hintHidden && !current && !this.dialogue.active && !this.hud.verseShowing ? '0.9' : '0'

    this.debug?.update(dt, {
      level: this.state.level,
      mode: this.state.mode,
      'steady heart': this.state.steadyHeart,
      fruit: this.state.fruit,
      pos: `${this.player.position.x.toFixed(1)}, ${this.player.position.z.toFixed(1)}`,
      saturation: grade.value.toFixed(2),
      calls: this.renderer.info.render.calls,
    })
    this.renderer.render(this.scene, this.follow.camera)
  }
}
