/**
 * Imperative three.js scene behind *View in 3D* (`Vehicle3DViewer`). Loaded with a dynamic import
 * so three.js and the model download only when the viewer opens.
 *
 * Model frame (see `Model3d`): feet, Y up, floor at y = 0, x along the vehicle, z across. A truck
 * with a mast has root nodes `body`, `car` (carriage + forks), `st2`, `st3` (inner mast stages), with
 * the fork face at x = 0 and the body toward +x: the carriage rises alone through free-lift; above it
 * `st3` extends by the excess and `st2` by half of it. A vehicle without a mast (e.g. the ML2) is one
 * `body` node. A pallet truck has `body`, `car` (platform + fork heel), `fmid` (the forks' straight run),
 * `ftip` (fork tips) and `lw` (load-wheel arms, origin at their pivot on the fork, with an empty child
 * `lw_axle` at the wheel axle): other fork lengths stretch `fmid` and slide `ftip` and `lw`; as the forks
 * rise the arms ride up with them and swing down so the wheels stay on the floor.
 * The camera, zoom range and dimension lines scale to the model's size.
 * *Compare* (`setCompare`) loads a second vehicle at rest and parks it side by side with the first (across
 * the width, a gap between, fork faces lined up), at true scale, with a name tag over each; the camera refits
 * to the pair.
 *
 * Renders on demand: a frame is drawn only while something moves (lift, camera, turntable).
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

export type ViewName = 'iso' | 'side' | 'front' | 'rear' | 'top'

/** What rides on the vehicle: a pallet with a carton on the forks, or a tote on the top deck. */
export type LoadKind = 'pallet' | 'tote' | null

export interface SceneOptions {
  src: string
  load: LoadKind
  maxLiftFt: number
  freeLiftFt: number
  /** The fork length the model is drawn with (in), for `setForkLength`. */
  forkLengthIn?: number
  /** Dimension labels (already formatted in the user's units). */
  dims: DimText
  /** Fork height, reported when it crosses a whole inch. */
  onLift: (inches: number) => void
  onSpin: (on: boolean) => void
  /** `canLift`: the model has a carriage and the vehicle a lift height. */
  onReady: (canLift: boolean) => void
  onError: (message: string) => void
  /** Download progress, 0–1 (only when the server sends a length). */
  onProgress: (fraction: number) => void
}

export type DimText = { length?: string; width?: string; height?: string; forks?: string }
/** The compared pair's name tags (name and size) and the second vehicle's dimension labels. */
export type CompareInfo = { main: string; other: string; dims: DimText }

export interface SceneApi {
  setLift: (ft: number) => void
  runCycle: () => void
  setLoad: (on: boolean) => void
  setDims: (on: boolean) => void
  /** Relabel the dimensions (imperial ↔ metric) without rebuilding the scene. */
  setDimText: (dims: DimText) => void
  /** Show the forks at another length (in): a model with `fmid`/`ftip` only. */
  setForkLength: (inches: number) => void
  /** Park another vehicle's model beside this one (null removes it), with name tags and its own dimensions. */
  setCompare: (src: string | null, info?: CompareInfo) => void
  setSpin: (on: boolean) => void
  /** Pan mode: a one-finger / left-button drag pans instead of turning (right-drag always pans). */
  setPan: (on: boolean) => void
  view: (name: ViewName) => void
  dispose: () => void
}

const LIFT_FPS = 1.6                                   // animated lift speed (ft/s, display only)
// Camera views as directions from the vehicle's centre; the distance comes from the model's size.
const VIEWS: Record<ViewName, number[]> = {
  iso: [-14, 9, 14], side: [0, 4, 20], front: [-20, 5, 0.01], rear: [20, 6, 0.01], top: [0, 26, 0.01],
}

function cssColour(el: Element, name: string, fallback: string): THREE.Color {
  const v = getComputedStyle(el).getPropertyValue(name).trim()
  try { return new THREE.Color(v || fallback) } catch { return new THREE.Color(fallback) }
}

/** Throws when the browser has no WebGL. */
export function createScene(host: HTMLDivElement, o: SceneOptions): SceneApi {
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false                // light and floor are fixed: redraw on lift/pallet only
  host.appendChild(renderer.domElement)

  let dirty = true
  const redraw = (shadows = false) => { dirty = true; if (shadows) renderer.shadowMap.needsUpdate = true }

  const scene = new THREE.Scene()
  scene.background = cssColour(host, '--bg-base', '#14141a')
  const accent = cssColour(host, '--accent', '#eb0a1e')
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 400)
  const ctl = new OrbitControls(camera, renderer.domElement)
  ctl.enableDamping = true; ctl.minDistance = 6; ctl.maxDistance = 60; ctl.maxPolarAngle = Math.PI * 0.495
  ctl.target.set(0, 3, 0); ctl.autoRotate = true; ctl.autoRotateSpeed = 0.8
  camera.position.set(-14, 9, 14)
  // Framing, set from the model once it loads: the target height and the camera distance.
  let aimY = 3, reach = 22
  const viewPos = (n: ViewName) => new THREE.Vector3(...VIEWS[n]).setLength(reach).add(new THREE.Vector3(0, n === 'top' ? 0 : aimY, 0))

  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa0a8, 1.6))
  const key = new THREE.DirectionalLight(0xffffff, 2.2)
  key.position.set(-10, 18, 12); key.castShadow = true; key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 })
  key.shadow.bias = -0.0005; scene.add(key)
  const rim = new THREE.DirectionalLight(0xffffff, 0.9); rim.position.set(12, 8, -10); scene.add(rim)
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ roughness: 0.9, color: cssColour(host, '--bg-surface-2', '#24242c') }),
  )
  floor.receiveShadow = true; scene.add(floor)
  const grid = new THREE.GridHelper(40, 40)
  ;(grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.18
  grid.position.y = 0.005; scene.add(grid)

  // ---- truck (and, when comparing, a second vehicle) on one turntable rig ----
  const rig = new THREE.Group(); scene.add(rig)
  const truck = new THREE.Group(); rig.add(truck)
  const part: Record<string, THREE.Object3D> = {}
  const loadG = new THREE.Group(); loadG.visible = false   // off until the user shows it (setLoad)
  if (o.load === 'pallet') {
    const pallet = new THREE.Mesh(new THREE.BoxGeometry(4, 0.45, 40 / 12), new THREE.MeshStandardMaterial({ color: 0xb08850, roughness: 0.9 }))
    pallet.position.y = 0.225
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.85, 3.5, 3.15), new THREE.MeshStandardMaterial({ color: 0xc9a26b, roughness: 0.85 }))
    box.position.y = 0.45 + 1.75
    loadG.add(pallet, box)
    loadG.position.set(-2.1, 0.17, 0)
  } else if (o.load === 'tote') {
    // An open 24 × 16 × 12 in tote (floor and four walls, so the deck reads through it), placed on the
    // top deck once the model's height is known.
    const mat = new THREE.MeshStandardMaterial({ color: 0x5b6b7c, roughness: 0.75 })
    const L = 2, W = 16 / 12, H = 1, t = 0.04
    for (const [sx, sy, sz, px, py, pz] of [
      [L, t, W, 0, t / 2, 0], [L, H, t, 0, H / 2, (W - t) / 2], [L, H, t, 0, H / 2, -(W - t) / 2],
      [t, H, W, (L - t) / 2, H / 2, 0], [t, H, W, -(L - t) / 2, H / 2, 0],
    ]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat)
      wall.position.set(px, py, pz)
      loadG.add(wall)
    }
  }
  loadG.traverse(m => { m.castShadow = true; m.receiveShadow = true })

  // Dimension lines: one set per vehicle (the truck, and the compared vehicle), each in its own model frame.
  type DimLabel = { el: HTMLDivElement; p: THREE.Vector3; key: keyof DimText; value: HTMLElement }
  type DimSet = { g: THREE.Group; root: THREE.Object3D; labels: DimLabel[]; text: DimText; mast: boolean; stages: boolean }
  const mainDims: DimSet = { g: new THREE.Group(), root: truck, labels: [], text: o.dims, mast: false, stages: false }
  mainDims.g.visible = false; truck.add(mainDims.g)
  const dimSets = [mainDims]
  const dimLine = new THREE.LineBasicMaterial({ color: accent })
  const dimEnd = new THREE.MeshBasicMaterial({ color: accent })
  const dimEndGeo = new THREE.SphereGeometry(0.06, 8, 6)
  // Follow the app's light / dark switch while the viewer is open: re-read the theme's colours.
  const recolour = () => {
    scene.background = cssColour(host, '--bg-base', '#14141a')
    ;(floor.material as THREE.MeshStandardMaterial).color.copy(cssColour(host, '--bg-surface-2', '#24242c'))
    const a = cssColour(host, '--accent', '#eb0a1e'); dimLine.color.copy(a); dimEnd.color.copy(a)
    redraw()
  }
  const themeWatch = new MutationObserver(recolour)
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  let endScale = 1                                     // end dots scale with the model (set on load)
  let showDims = false
  function dim(set: DimSet, a: number[], b: number[], key: keyof DimText, text: string, sub: string) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b)
    set.g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([va, vb]), dimLine))
    for (const p of [va, vb]) { const t = new THREE.Mesh(dimEndGeo, dimEnd); t.position.copy(p); t.scale.setScalar(endScale); set.g.add(t) }
    const el = document.createElement('div'); el.className = 'v3d-dim'; el.hidden = !showDims
    const b1 = document.createElement('b'); b1.textContent = text
    const s1 = document.createElement('span'); s1.textContent = sub
    el.append(b1, ' ', s1); host.appendChild(el)
    set.labels.push({ el, p: va.clone().add(vb).multiplyScalar(0.5), key, value: b1 })
  }

  // A short lift-table stroke still takes ~2 s to rise, so the motion can be seen.
  const liftFps = Math.min(LIFT_FPS, Math.max(0.15, o.maxLiftFt / 2))
  let bellowsH = 0                                     // the bellows' resting height (set on load)
  let lift = 0, goal = 0, then: number | null = null, liftIn = -1, disposed = false
  function applyLift(ft: number) {
    lift = ft
    const ext = Math.max(0, ft - o.freeLiftFt)
    for (const n of ['car', 'fmid', 'ftip', 'deck']) if (part[n]) part[n].position.y = ft
    if (part.lw && lwArm) {
      // The arm hangs from its pivot on the fork; swing it so the axle keeps its height off the floor.
      const { x, y } = lwArm, L = Math.hypot(x, y), dy = Math.max(-L, y - ft)
      part.lw.position.y = lwY0 + ft
      part.lw.rotation.z = Math.atan2(dy, -Math.sqrt(L * L - dy * dy)) - Math.atan2(y, x)
    }
    if (part.bellows && bellowsH > 0) part.bellows.scale.y = (bellowsH + ft) / bellowsH
    if (part.st3) part.st3.position.y = ext
    if (part.st2) part.st2.position.y = ext / 2
    redraw(true)
    const inches = Math.round(ft * 12)
    if (inches !== liftIn) { liftIn = inches; o.onLift(inches) }
  }

  // Dimension lines on a vehicle's extents (its model frame), redrawn when the forks change length.
  let box0: THREE.Box3 | null = null, pad = 0.3
  function clearDims(set: DimSet) {
    for (const d of set.labels) d.el.remove()
    set.labels.length = 0
    for (const c of [...set.g.children]) { set.g.remove(c); if ((c as THREE.Line).isLine) (c as THREE.Line).geometry.dispose() }
  }
  function drawDims(set: DimSet, b: THREE.Box3) {
    clearDims(set)
    const zw = Math.max(Math.abs(b.min.z), Math.abs(b.max.z))
    const { mast, stages } = set
    const { length, forks, width, height } = set.text
    const x0 = stages ? 0 : b.min.x                // a mast truck's length runs to the fork face
    if (length) dim(set, [x0, 0.05, zw + pad], [b.max.x, 0.05, zw + pad], 'length', length, stages ? 'to fork face' : 'overall length')
    const fz = zw + pad * (stages ? 1 : 2.2)       // a pallet truck's fork line sits outside its length line
    if (forks && mast && b.min.x < -0.5) dim(set, [b.min.x, 0.05, fz], [0, 0.05, fz], 'forks', forks, 'forks')
    if (width) dim(set, [b.max.x + pad * 0.75, 0.05, -zw], [b.max.x + pad * 0.75, 0.05, zw], 'width', width, 'overall width')
    const hx = stages ? 1 : (b.min.x + b.max.x) / 2
    if (height) dim(set, [hx, 0, -zw - pad], [hx, b.max.y, -zw - pad], 'height', height, stages ? 'mast lowered' : 'overall height')
    redraw()
  }
  const relabel = (set: DimSet) => { for (const d of set.labels) { const t = set.text[d.key]; if (t) d.value.textContent = t } }
  /** Frame the camera on a box (world frame); returns its diagonal. */
  function fit(b: THREE.Box3) {
    const size = b.getSize(new THREE.Vector3()).length()
    aimY = b.max.y * 0.42; reach = size * 1.75
    ctl.minDistance = size * 0.45; ctl.maxDistance = size * 4.5
    return size
  }
  let fmidLen = 0                                      // the forks' straight run at the model's length (ft)
  let lwArm: THREE.Vector3 | null = null, lwY0 = 0     // load-wheel arm: pivot -> axle, and the pivot's height
  const slideX0: Record<string, number> = {}           // ftip / lw positions before a fork-length change

  /** Shadows on every mesh; markings (lettering, stripes) lie on the panel they label: draw them a hair in front. */
  function prep(node: THREE.Object3D) {
    node.traverse(m => {
      if (!(m as THREE.Mesh).isMesh) return
      m.castShadow = true; m.receiveShadow = true
      const mat = (m as THREE.Mesh).material as THREE.Material
      if (mat.name === 'decal') Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })
    })
  }
  // The model is meshopt-compressed (EXT_meshopt_compression); the decoder is inlined WASM, no fetch.
  const onModel = (gltf: { scene: THREE.Group }) => {
    if (disposed) return
    for (const node of [...gltf.scene.children]) {
      prep(node)
      part[node.name] = node; truck.add(node)
    }
    // Centre the truck (forks + body) on the turntable; draw dimensions on its measured extents.
    const b = new THREE.Box3().setFromObject(truck)
    truck.position.x = -(b.max.x + b.min.x) / 2
    const size = fit(b)
    ctl.target.set(0, aimY, 0); camera.position.copy(viewPos('iso'))
    pad = Math.max(0.3, size * 0.06)
    endScale = Math.min(1, size / 12)
    box0 = b.clone()                                   // measured before centring: the truck's frame
    if (part.fmid) fmidLen = new THREE.Box3().setFromObject(part.fmid).getSize(new THREE.Vector3()).x
    for (const n of ['ftip', 'lw']) if (part[n]) slideX0[n] = part[n].position.x
    const axle = part.lw?.getObjectByName('lw_axle')
    if (part.lw && axle) { lwArm = axle.position.clone(); lwY0 = part.lw.position.y }
    mainDims.mast = !!part.car; mainDims.stages = !!part.st2
    drawDims(mainDims, box0)
    const mast = !!part.car
    // A tote, or any load on a vehicle without a mast, rides centred on the top deck.
    if (o.load === 'tote' || !mast) loadG.position.set((b.min.x + b.max.x) / 2, b.max.y, 0)
    if (part.bellows) bellowsH = new THREE.Box3().setFromObject(part.bellows).getSize(new THREE.Vector3()).y
    ;(part.car ?? part.deck ?? truck).add(loadG)
    applyLift(0)
    o.onReady(!!(part.car || part.deck) && o.maxLiftFt > 0)
  }
  const fail = () => o.onError('The 3D model could not be loaded.')
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(o.src,
    // The loader calls this from a promise, so a throw here would be lost: say so on screen instead.
    gltf => { try { onModel(gltf) } catch { fail() } },
    e => { if (e.lengthComputable && e.total > 0) o.onProgress(e.loaded / e.total) },
    fail)

  // ---- compare: a second model at rest, side by side with the first (toward -z) ----
  let cmp: THREE.Group | null = null, cmpToken = 0, cmpSrc: string | null = null, cmpDims: DimSet | null = null
  const tags: { el: HTMLDivElement; p: THREE.Vector3; obj: THREE.Object3D }[] = []
  const release = (root: THREE.Object3D) => root.traverse(obj => {
    const m = obj as THREE.Mesh
    m.geometry?.dispose()
    for (const mat of ([] as THREE.Material[]).concat(m.material ?? [])) mat.dispose()
  })
  function clearCompare() {
    cmpToken++
    for (const t of tags) t.el.remove()
    tags.length = 0
    if (cmpDims) { clearDims(cmpDims); dimSets.splice(dimSets.indexOf(cmpDims), 1); cmpDims = null }
    if (cmp) { truck.remove(cmp); release(cmp); cmp = null }
    rig.position.set(0, 0, 0)
  }
  function tag(obj: THREE.Object3D, b: THREE.Box3, text: string) {
    const el = document.createElement('div'); el.className = 'v3d-tag'; el.textContent = text; host.appendChild(el)
    tags.push({ el, obj, p: new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y + pad * 0.6, (b.min.z + b.max.z) / 2) })
  }
  /** Ease the camera to the current framing, keeping the direction it looks from. */
  function refit() {
    const dir = camera.position.clone().sub(ctl.target)
    camGoal.t.set(0, aimY, 0)
    camGoal.p.copy(dir.setLength(THREE.MathUtils.clamp(reach, ctl.minDistance, ctl.maxDistance))).add(camGoal.t)
    camGoal.on = true; zoomGoal = null; redraw(true)
  }
  function setCompare(src: string | null, info?: CompareInfo) {
    // Same vehicle again (e.g. the units changed): just relabel.
    if (src && src === cmpSrc && cmp && info && tags.length === 2) {
      tags[0].el.textContent = info.main; tags[1].el.textContent = info.other
      if (cmpDims) { cmpDims.text = info.dims; relabel(cmpDims) }
      return
    }
    clearCompare(); cmpSrc = src
    if (!box0) return
    const main = box0
    if (!src) {
      const b = main.clone().translate(truck.position); fit(b); refit(); return
    }
    const token = cmpToken
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(src, gltf => {
      if (disposed || token !== cmpToken) return
      const g = new THREE.Group()
      for (const node of [...gltf.scene.children]) {
        prep(node); g.add(node)
      }
      const cb = new THREE.Box3().setFromObject(g)
      // Truck frame. Line the fronts up: two mast trucks by their fork faces (x = 0 in both models),
      // anything else by its front end. Then park it beside the first across a gap.
      const masts = !!part.st2 && !!g.getObjectByName('st2')
      g.position.x = masts ? 0 : main.min.x - cb.min.x
      // Room between them for the first's height line and the second's length (and fork) lines.
      const gap = Math.max(1, (main.max.z - main.min.z) * 0.3, pad * 5)
      g.position.z = main.min.z - gap - cb.max.z
      cmp = g; truck.add(g)
      // Centre the pair (truck frame) on the turntable.
      const other = cb.clone().translate(g.position), both = main.clone().union(other)
      rig.position.set(-(both.min.x + both.max.x) / 2 - truck.position.x, 0, -(both.min.z + both.max.z) / 2)
      fit(both.translate(new THREE.Vector3(rig.position.x + truck.position.x, 0, rig.position.z))); refit()
      if (info) {
        tag(truck, main, info.main); tag(truck, other, info.other)
        const set: DimSet = { g: new THREE.Group(), root: g, labels: [], text: info.dims,
          mast: !!g.getObjectByName('car'), stages: !!g.getObjectByName('st2') }
        set.g.visible = showDims; g.add(set.g); dimSets.push(set); cmpDims = set
        drawDims(set, cb)
      }
    }, undefined, () => o.onError('The comparison model could not be loaded.'))
  }

  // ---- smooth wheel zoom (OrbitControls steps per notch); pinch still uses OrbitControls ----
  let zoomGoal: number | null = null
  const camGoal = { p: new THREE.Vector3(), t: new THREE.Vector3(), on: false }
  const stopSpin = () => { if (ctl.autoRotate) { ctl.autoRotate = false; o.onSpin(false) } }
  const onWheel = (e: WheelEvent) => {
    e.preventDefault(); e.stopPropagation()
    const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1)
    const from = zoomGoal ?? camera.position.distanceTo(ctl.target)
    zoomGoal = THREE.MathUtils.clamp(from * Math.exp(THREE.MathUtils.clamp(px * 0.0012, -0.25, 0.25)), ctl.minDistance, ctl.maxDistance)
    camGoal.on = false; stopSpin()
  }
  host.addEventListener('wheel', onWheel, { capture: true, passive: false })
  ctl.addEventListener('start', () => { camGoal.on = false; zoomGoal = null; stopSpin() })

  let w = 0, h = 0
  const resize = () => {
    w = host.clientWidth; h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false); camera.aspect = w / h
    // Hold the horizontal field of view on portrait screens so the truck still fits a phone.
    camera.fov = w >= h ? 35 : Math.min(75, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(35) / 2) / camera.aspect)))
    camera.updateProjectionMatrix(); redraw()
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize()

  const tmp = new THREE.Vector3()
  function placeLabels() {
    if (showDims) for (const set of dimSets) for (const d of set.labels) {
      tmp.copy(d.p); set.root.localToWorld(tmp); tmp.project(camera)
      const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1
      d.el.hidden = !vis
      if (vis) d.el.style.transform = `translate(${(tmp.x + 1) / 2 * w}px,${(1 - tmp.y) / 2 * h}px) translate(-50%,-50%)`
    }
    for (const t of tags) {
      tmp.copy(t.p); t.obj.localToWorld(tmp); tmp.project(camera)
      t.el.hidden = !(tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1)
      if (!t.el.hidden) t.el.style.transform = `translate(${(tmp.x + 1) / 2 * w}px,${(1 - tmp.y) / 2 * h}px) translate(-50%,-100%)`
    }
  }

  let last = performance.now(), raf = 0
  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now
    if (Math.abs(goal - lift) > 1e-3) applyLift(lift + Math.sign(goal - lift) * Math.min(Math.abs(goal - lift), dt * liftFps))
    else if (then !== null) { goal = then; then = null }
    if (zoomGoal !== null) {
      const d = camera.position.distanceTo(ctl.target), nd = d + (zoomGoal - d) * (1 - Math.pow(0.88, dt * 60))
      camera.position.sub(ctl.target).setLength(nd).add(ctl.target)
      if (Math.abs(zoomGoal - nd) < 0.01) zoomGoal = null
      dirty = true
    }
    if (camGoal.on) {
      camera.position.lerp(camGoal.p, 0.08); ctl.target.lerp(camGoal.t, 0.08)
      if (camera.position.distanceTo(camGoal.p) < 0.05) camGoal.on = false
      dirty = true
    }
    if (ctl.update()) dirty = true
    if (dirty) {
      dirty = false
      renderer.render(scene, camera)
      if (showDims || tags.length) placeLabels()
    }
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  return {
    setLift(ft) { then = null; goal = THREE.MathUtils.clamp(ft, 0, o.maxLiftFt); stopSpin() },
    runCycle() { goal = o.maxLiftFt; then = 0 },
    setLoad(on) { loadG.visible = on; redraw(true) },
    setDims(on) {
      showDims = on; redraw()
      for (const set of dimSets) { set.g.visible = on; if (!on) for (const d of set.labels) d.el.hidden = true }
    },
    setDimText(dims) {
      mainDims.text = dims                             // in case the model is still loading
      relabel(mainDims)
    },
    setForkLength(inches) {
      if (!box0 || !part.fmid || !o.forkLengthIn || fmidLen <= 0) return
      // Forks run toward -x: the straight run stretches (or shortens) and the tips and load wheels follow.
      const d = Math.max((inches - o.forkLengthIn) / 12, 0.05 - fmidLen)
      part.fmid.scale.x = (fmidLen + d) / fmidLen
      for (const n of ['ftip', 'lw']) if (part[n]) part[n].position.x = slideX0[n] - d
      const b = box0.clone(); b.min.x -= d
      drawDims(mainDims, b); redraw(true)
    },
    setCompare,
    setSpin(on) { ctl.autoRotate = on },
    setPan(on) {
      ctl.mouseButtons.LEFT = on ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE
      ctl.mouseButtons.RIGHT = on ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN
      ctl.touches.ONE = on ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE
      if (on) stopSpin()
    },
    view(name) {
      camGoal.p.copy(viewPos(name)); camGoal.t.set(0, name === 'top' ? 0 : aimY, 0); camGoal.on = true; zoomGoal = null; stopSpin()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf); ro.disconnect(); themeWatch.disconnect(); ctl.dispose()
      host.removeEventListener('wheel', onWheel, { capture: true })
      release(scene)
      for (const set of dimSets) for (const d of set.labels) d.el.remove()
      for (const t of tags) t.el.remove()
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}
