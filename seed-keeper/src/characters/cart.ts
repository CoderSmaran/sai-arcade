import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { gradeMaterial } from '../engine/colorGrade'
import { SceneryBuilder } from '../world/builder'

/** Dhanpal's cart, piled with glowing golden fruit and pulled by a patient ox. */
export class MerchantCart {
  readonly root = new Group()
  private readonly oxLegs: Group[] = []
  private readonly oxHead = new Group()
  private readonly wheels: Mesh[] = []
  private readonly fruitMaterial: MeshStandardMaterial
  private phase = 0
  private time = 0

  constructor() {
    this.root.name = 'merchant-cart'

    // --- The ox (in front, facing +z)
    const ox = new Group()
    ox.position.z = 1.6
    const body = new SceneryBuilder()
    body.add(new BoxGeometry(0.85, 0.75, 1.6), 0xe8e0d0, { position: [0, 0.95, 0] }, 0.06)
    body.add(new SphereGeometry(0.3, 7, 5), 0xe8e0d0, { position: [0, 1.38, 0.35], scale: [1, 0.6, 1] })
    body.add(new CylinderGeometry(0.03, 0.04, 0.5, 4), 0xe8e0d0, { position: [0, 0.8, -0.85], rotation: [0.4, 0, 0] })
    ox.add(body.build('ox-body'))
    const head = new SceneryBuilder()
    head.add(new BoxGeometry(0.42, 0.42, 0.55), 0xe8e0d0, { position: [0, 0, 0.2] }, 0.06)
    head.add(new BoxGeometry(0.36, 0.22, 0.2), 0xd9a58a, { position: [0, -0.1, 0.52] })
    for (const side of [-1, 1]) {
      head.add(new ConeGeometry(0.05, 0.4, 5), 0xc9b48a, { position: [side * 0.27, 0.27, 0.05], rotation: [0, 0, -side * 0.7] })
      head.add(new SphereGeometry(0.04, 5, 4), 0x1e1410, { position: [side * 0.18, 0.06, 0.42] })
    }
    head.add(new TorusGeometry(0.2, 0.03, 4, 10), 0xf29a2e, { position: [0, -0.2, 0.05], rotation: [Math.PI / 2, 0, 0] })
    this.oxHead.add(head.build('ox-head'))
    this.oxHead.position.set(0, 1.15, 0.85)
    ox.add(this.oxHead)
    for (const [x, z] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]]) {
      const g = new Group()
      g.position.set(x, 0.62, z)
      const lb = new SceneryBuilder()
      lb.add(new CylinderGeometry(0.1, 0.08, 0.62, 5), 0xd9d0bf, { position: [0, -0.31, 0] })
      lb.add(new BoxGeometry(0.16, 0.08, 0.18), 0x4a3a2a, { position: [0, -0.6, 0] })
      g.add(lb.build('ox-leg'))
      this.oxLegs.push(g)
      ox.add(g)
    }
    this.root.add(ox)

    // --- The cart (behind)
    const cart = new SceneryBuilder()
    cart.add(new BoxGeometry(1.6, 0.14, 2.0), 0x8a5a36, { position: [0, 0.75, -0.9] }, 0.08)
    for (const side of [-1, 1]) {
      cart.add(new BoxGeometry(0.08, 0.4, 2.0), 0xc8673e, { position: [side * 0.78, 1.0, -0.9] })
      cart.add(new BoxGeometry(0.07, 0.07, 1.9), 0x5e3b22, { position: [side * 0.5, 0.82, 0.8] })
    }
    cart.add(new BoxGeometry(1.6, 0.4, 0.08), 0xc8673e, { position: [0, 1.0, -1.88] })
    cart.add(new BoxGeometry(1.2, 0.07, 0.07), 0x5e3b22, { position: [0, 1.1, 1.65] })
    // A saffron canopy on two poles
    for (const x of [-0.7, 0.7]) cart.add(new CylinderGeometry(0.03, 0.03, 1.3, 4), 0x5e3b22, { position: [x, 1.6, -1.8] })
    cart.add(new BoxGeometry(1.7, 0.06, 0.9), 0xf29a2e, { position: [0, 2.25, -1.6], rotation: [0.25, 0, 0] })
    this.root.add(cart.build('cart'))
    for (const side of [-1, 1]) {
      const wb = new SceneryBuilder()
      wb.add(new TorusGeometry(0.45, 0.06, 5, 12), 0x5e3b22, { rotation: [0, Math.PI / 2, 0] })
      for (let i = 0; i < 4; i++) wb.add(new BoxGeometry(0.04, 0.85, 0.05), 0x8a5a36, { rotation: [(i / 4) * Math.PI, 0, 0] })
      wb.add(new CylinderGeometry(0.08, 0.08, 0.14, 6), 0x5e3b22, { rotation: [0, 0, Math.PI / 2] })
      const wheel = wb.build('wheel')
      wheel.position.set(side * 0.9, 0.48, -0.9)
      this.wheels.push(wheel)
      this.root.add(wheel)
    }

    // --- The glowing golden fruit (its own material, so it can be revealed as painted wood later)
    const fruits = []
    for (let i = 0; i < 26; i++) {
      const r = 0.13 + Math.random() * 0.05
      fruits.push(new SphereGeometry(r, 7, 5).translate((Math.random() - 0.5) * 1.25, 0.95 + Math.random() * 0.35 + (i > 16 ? 0.2 : 0), -0.9 + (Math.random() - 0.5) * 1.6))
    }
    this.fruitMaterial = gradeMaterial(new MeshStandardMaterial({ color: 0xffc23a, emissive: 0xff9a1a, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.3, flatShading: true }))
    const pile = new Mesh(mergeGeometries(fruits)!, this.fruitMaterial)
    pile.name = 'golden-fruit'
    this.root.add(pile)

    this.root.traverse((o) => {
      if ((o as Mesh).isMesh) o.castShadow = true
    })
  }

  /** At sunset the golden fruit turns out to be hollow, painted wood. */
  revealHollow(): void {
    this.fruitMaterial.color.set(0xa07850)
    this.fruitMaterial.emissiveIntensity = 0
    this.fruitMaterial.metalness = 0
    this.fruitMaterial.roughness = 0.9
  }

  animate(dt: number, speed: number): void {
    this.time += dt
    this.phase += dt * speed * 2.4
    const sw = Math.sin(this.phase) * 0.5 * Math.min(1, speed)
    this.oxLegs.forEach((l, i) => (l.rotation.x = i === 0 || i === 3 ? sw : -sw))
    this.oxHead.rotation.x = Math.sin(this.time * (speed > 0.1 ? 4 : 0.6)) * 0.08
    this.wheels.forEach((w) => (w.rotation.x -= (speed * dt) / 0.45))
  }
}
