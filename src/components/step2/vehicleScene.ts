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
 * *Aisle* (`setAisle`) draws the ANSI/ITSDF B56.5 aisle on the floor around the truck (its frame, so it turns
 * with it): the vehicle's lane, a striped clearance band each side and, two-way, a passing lane beyond one
 * shared clearance — with the band widths and the total aisle width labelled. Two-way, a second vehicle
 * drives the passing lane facing the other way: the compared vehicle when there is one (moved out of its
 * parking spot beside the first), otherwise a copy of this one.
 *
 * *Drive route* (`setRoute`) drives the truck through a short route (`src/calc/driveRoute`: a pick, a radius
 * turn or a 180° turn), turning about its pivot: the pivot's path, the floor the vehicle and its load sweep, and the B56.5 clearance around it (wide
 * at speed, 6 in when slow) are drawn on the floor. A compared vehicle drives the same route in the next aisle.
 *
 * *Carts* (`setTrain`) hangs a train of carts on the hitch: in line behind the vehicle at rest, and following it
 * round a route by their wheels (`src/calc/cartTrain`).
 *
 * Renders on demand: a frame is drawn only while something moves (lift, camera, turntable).
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { centreOffset, cornerAisle, followTrain, trainLengthFt, unitsTouch, WHEEL_INSET_FT, type CartPose, type CartSpec } from '@/src/calc/cartTrain'
import type { Part3d, Topper3d } from '@/src/lib/vehicleLibrary'
import { STANDARD_LOAD, type LoadSize } from '@/src/lib/vehicleDisplay'
import { driveRoute, legAt, PICK_RISE_FT, poseAt, type DriveRoute, type LegKind, type RoutePose, type TurnKind } from '@/src/calc/driveRoute'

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
  onReady: () => void
  /** How far the vehicle lifts as it stands (ft); 0: no carriage or deck, or a conveyor in the deck's place. */
  onLiftRange: (maxFt: number) => void
  onError: (message: string) => void
  /** A topper or a second vehicle didn't load: the viewer goes on without it. */
  onAddFailed: (what: 'topper' | 'compare') => void
  /** A part's marker was clicked. */
  onPart: (id: string) => void
  /** The compared vehicle's lift range in ft (0: none, or nothing compared). */
  onCompareLift?: (maxFt: number) => void
  motion: Motion | null
  /** A route was laid out (null: put away). */
  onRoute: (info: RouteInfo | null) => void
  /** The route's clock moved: seconds in, the first vehicle's leg and pose, and whether it is playing. */
  onRouteTime: (sec: number, leg: LegKind, pose: RoutePose, playing: boolean) => void
  /** Download progress, 0–1 (only when the server sends a length). */
  onProgress: (fraction: number) => void
}

/** How a vehicle drives: where it turns and how fast (from its JSON; the scene measures its size). */
export type Motion = {
  pivotXFt: number; loadEnd?: '+x'; tows: boolean
  /** Its own turning radius (0: spins in place): compared, it never takes a corner tighter than this. */
  radiusFt: number
  speedFps: number; reverseFps?: number | null; accelFps2?: number | null; decelFps2?: number | null; liftFps?: number | null
}
/** The carts to tow: their size and steering, deck height, load, and whether they hang on a pin topper. */
export type TrainDraw = CartSpec & { deckFt: number; load: LoadKind; pin: boolean }
/** The route to drive: the turn, its radius, the pick height, and how to write its space on the floor. */
export type RouteDraw = { turn: TurnKind; radiusFt: number; pickFt: number; spaceText: (ft: number) => string }
/** What the control bar needs once a route is laid out. */
export type RouteInfo = { /** Where the first vehicle starts. */ first: RoutePose; sec: number; spaceFt: number; train: { cutInFt: number; touch: boolean } | null; legs: { kind: LegKind; start: number; sec: number }[] }


export type DimText = { length?: string; width?: string; height?: string; forks?: string }
/** The B56.5 aisle to draw: widths in feet, labels already formatted in the user's units. */
export type AisleDraw = {
  envelopeFt: number; clearanceFt: number; lanes: 'one' | 'two'
  /** Two-way: the passing vehicle's envelope (the compared vehicle's, or this one's again). */
  passEnvelopeFt: number
  text: { clearance: string; aisle: string }
}
/** The compared pair's name tags (name and size) and the second vehicle's dimension labels. */
export type CompareInfo = { main: string; other: string; dims: DimText; load: LoadKind; maxLiftFt: number; freeLiftFt: number; motion: Motion | null }

export interface SceneApi {
  setLift: (ft: number) => void
  runCycle: () => void
  setLoad: (on: boolean) => void
  /** Size the load (both vehicles'): length along the forks × width × height, in; null for the standard one. */
  setLoadSize: (size: LoadSize | null) => void
  setDims: (on: boolean) => void
  /** Relabel the dimensions (imperial ↔ metric) without rebuilding the scene. */
  setDimText: (dims: DimText) => void
  /** Show the forks at another length (in): a model with `fmid`/`ftip` only. */
  setForkLength: (inches: number) => void
  /** Park another vehicle's model beside this one (null removes it), with name tags and its own dimensions. */
  setCompare: (src: string | null, info?: CompareInfo) => void
  /** Draw the B56.5 aisle around the truck (null hides it). */
  setAisle: (aisle: AisleDraw | null) => void
  /** Fit a top (null: none). `sec`: how long it takes to hand a load over. */
  setTopper: (topper: Topper3d | null, sec?: number) => void
  /** Point out parts on the vehicle (null: none), each with its number, or only the picked one with the rest of the vehicle faded; `turn`: bring it round to the front. */
  setParts: (parts: Part3d[] | null, picked: string | null, turn: boolean) => void
  /** Show what the top works with: a floor conveyor beside it, or the cart over it. */
  setStation: (on: boolean) => void
  /** Play the top's work once: drop off and pick up a load, or leave, collect and tow the cart. */
  runTopper: () => void
  /** Tow carts (null: none). */
  setTrain: (train: TrainDraw | null) => void
  /** Lay out a route (null puts it away and returns the vehicle to the turntable). */
  setRoute: (route: RouteDraw | null) => void
  playRoute: (on: boolean, rate?: number) => void
  /** Jump to a moment of the route, s (and pause). */
  seekRoute: (sec: number) => void
  setSpin: (on: boolean) => void
  /** Pan mode: a one-finger / left-button drag pans instead of turning (right-drag always pans). */
  setPan: (on: boolean) => void
  view: (name: ViewName) => void
  /** Bring everything shown (vehicle, carts, aisle, route) back into frame, from the side it is seen from. */
  fitView: () => void
  /** Room the panels take on the left and right, px: the view centres in the rest. */
  setInset: (left: number, right: number) => void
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
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 900)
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
  /** Floor and 1 ft grid big enough for what stands on it (a layout's diagonal, ft). */
  function setGround(size: number) {
    const n = Math.max(40, Math.ceil(size / 10) * 10)
    floor.scale.setScalar(n / 40)
    // Shadows over all of it too.
    const s = Math.max(12, size * 0.55)
    key.position.setLength(Math.max(24, s * 1.4))
    Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, far: Math.max(60, s * 3.5) }); key.shadow.camera.updateProjectionMatrix()
    if (n === ground) return
    ground = n; grid.geometry.dispose(); grid.geometry = new THREE.GridHelper(n, n).geometry
  }
  let ground = 40

  // ---- truck (and, when comparing, a second vehicle) on one turntable rig ----
  const rig = new THREE.Group(); scene.add(rig)
  const truck = new THREE.Group(); rig.add(truck)
  const part: Record<string, THREE.Object3D> = {}
  /** Where each stood when the model loaded (lift down). */
  const partRest: Record<string, THREE.Vector3> = {}
  /** A pallet with a carton (on the forks), or an open tote (on the top deck): hidden until `setLoad`. */
  /** The load's size (in): the project's own, a typed one, or null for the standard pallet / tote. */
  let loadSize: LoadSize | null = null
  /** The size drawn: a topper's own tote is for its vehicle, not the one beside it. */
  const sizeFor = (compared = false) => loadSize ?? (!compared && topper?.spec.kind === 'conveyor' ? topper.spec.toteIn ?? null : null)
  /** The size a load is drawn at: the standard one's when none is set. */
  const drawnSize = (kind: LoadKind, compared = false) => sizeFor(compared) ?? STANDARD_LOAD[kind ?? 'tote']
  /** An empty load group: filled (and placed) by `mountLoad`, hidden until `setLoad`. */
  function makeLoad(kind: LoadKind, compared = false): THREE.Group {
    const g = new THREE.Group(); g.visible = false; g.userData = { kind, onForks: false, compared }
    return g
  }
  /** (Re)build a load at its size: a pallet with a carton (on the forks its back face sits at the fork
   *  face, x = 0), or an open tote (floor and four walls, so the deck reads through it). */
  function fillLoad(g: THREE.Group) {
    for (const c of [...g.children]) {
      g.remove(c)
      c.traverse(m => { const mesh = m as THREE.Mesh; mesh.geometry?.dispose(); (mesh.material as THREE.Material | undefined)?.dispose() })
    }
    const { kind, onForks, compared } = g.userData as { kind: LoadKind; onForks: boolean; compared: boolean }
    const { lengthIn, widthIn, heightIn } = drawnSize(kind, compared), L = lengthIn / 12, W = widthIn / 12, H = heightIn / 12
    if (kind === 'pallet') {
      const deck = Math.min(0.45, H * 0.4), x = onForks ? -(L / 2 + 0.1) : 0
      // A stringer pallet: three stringers along the forks, boards across the top and bottom.
      const wood = new THREE.MeshStandardMaterial({ color: 0xd2ab74, roughness: 0.9 }), t = Math.min(0.06, deck / 5)
      const board = (sx: number, sy: number, sz: number, px: number, py: number, pz: number) => {
        const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wood); q.position.set(x + px, py, pz); g.add(q)
      }
      for (const z of [-0.5, 0, 0.5]) board(L, deck - 2 * t, 0.12, 0, deck / 2, z * (W - 0.12))
      const row = (n: number, y: number, bw: number) => { for (let k = 0; k < n; k++) board(bw, t, W, (k / (n - 1) - 0.5) * (L - bw), y, 0) }
      row(7, deck - t / 2, L / 9); row(4, t / 2, L / 9)
      const box = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.1, L - 0.15), Math.max(0.05, H - deck), Math.max(0.1, W - 0.18)),
        new THREE.MeshStandardMaterial({ color: 0xc9a26b, roughness: 0.85 }))
      box.position.set(x, deck + (H - deck) / 2, 0)
      g.add(box)
    } else if (kind === 'tote') {
      const mat = new THREE.MeshStandardMaterial({ color: 0x5b6b7c, roughness: 0.75 })
      const t = 0.04
      for (const [sx, sy, sz, px, py, pz] of [
        [L, t, W, 0, t / 2, 0], [L, H, t, 0, H / 2, (W - t) / 2], [L, H, t, 0, H / 2, -(W - t) / 2],
        [t, H, W, (L - t) / 2, H / 2, 0], [t, H, W, -(L - t) / 2, H / 2, 0],
      ]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat)
        wall.position.set(px, py, pz)
        g.add(wall)
      }
    }
    // A topper with more than one lane: the same load again in each of the others.
    const lanes = (g.userData.lanes ?? []) as THREE.Vector3[], one = [...g.children]
    for (const at of lanes) { const copy = new THREE.Group(); copy.position.copy(at); copy.add(...one.map(c => c.clone())); g.add(copy) }
    g.traverse(m => { m.castShadow = true; m.receiveShadow = true })
  }
  /** What a load rides on: the carriage, the lift table, or the vehicle itself. */
  const loadParent = (parts: Record<string, THREE.Object3D>, root: THREE.Object3D) => parts.car ?? parts.deck ?? root
  /** Put a load on a vehicle: on the forks of a mast or pallet truck, otherwise centred on the top deck. */
  function mountLoad(g: THREE.Group, parts: Record<string, THREE.Object3D>, root: THREE.Object3D, b: THREE.Box3) {
    const onForks = g.userData.kind === 'pallet' && !!parts.car
    g.userData.onForks = onForks
    if (onForks) g.position.set(0, 0.17, 0)
    else g.position.set((b.min.x + b.max.x) / 2, b.max.y, 0)
    loadParent(parts, root).add(g)
    fillLoad(g)
  }
  const loadG = makeLoad(o.load)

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

  /** One vehicle's moving parts and its lift range (the truck, and the compared vehicle). */
  type Lifter = {
    parts: Record<string, THREE.Object3D>; maxFt: number; freeFt: number
    lwArm: THREE.Vector3 | null; lwY0: number; bellowsH: number
  }
  function lifter(parts: Record<string, THREE.Object3D>, maxFt: number, freeFt: number): Lifter {
    const axle = parts.lw?.getObjectByName('lw_axle')
    return {
      parts, maxFt: parts.car || parts.deck ? maxFt : 0, freeFt,
      lwArm: parts.lw && axle ? axle.position.clone() : null, lwY0: parts.lw?.position.y ?? 0,
      bellowsH: parts.bellows ? new THREE.Box3().setFromObject(parts.bellows).getSize(new THREE.Vector3()).y : 0,
    }
  }
  function liftParts(L: Lifter, ft: number) {
    const p = L.parts, ext = Math.max(0, ft - L.freeFt)
    for (const n of ['car', 'fmid', 'ftip', 'deck']) if (p[n]) p[n].position.y = ft
    if (p.lw && L.lwArm) {
      // The arm hangs from its pivot on the fork; swing it so the axle keeps its height off the floor.
      const { x, y } = L.lwArm, len = Math.hypot(x, y), dy = Math.max(-len, y - ft)
      p.lw.position.y = L.lwY0 + ft
      p.lw.rotation.z = Math.atan2(dy, -Math.sqrt(len * len - dy * dy)) - Math.atan2(y, x)
    }
    if (p.bellows && L.bellowsH > 0) p.bellows.scale.y = (L.bellowsH + ft) / L.bellowsH
    if (p.st3) p.st3.position.y = ext
    if (p.st2) p.st2.position.y = ext / 2
  }
  let mainLift: Lifter | null = null, cmpLift: Lifter | null = null
  /** The slider's range: the taller of the truck's and the compared vehicle's lift. */
  const maxAll = () => Math.max(mainLift?.maxFt ?? 0, cmpLift?.maxFt ?? 0)
  let lift = 0, goal = 0, then: number | null = null, liftIn = -1, disposed = false
  // One fork height drives both vehicles; each stops at its own maximum.
  function applyLift(ft: number) {
    lift = ft
    for (const L of [mainLift, cmpLift]) if (L) liftParts(L, Math.min(ft, L.maxFt))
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
  function fit(b: THREE.Box3, k = 1.75) {
    const size = b.getSize(new THREE.Vector3()).length()
    aimY = b.max.y * 0.42; reach = size * k
    ctl.minDistance = size * 0.45; ctl.maxDistance = size * 4.5
    setGround(size * 1.15)
    return size
  }
  let fmidLen = 0                                      // the forks' straight run at the model's length (ft)
  // A mast truck's forks (one mesh on `car`) hung from a pivot at the fork face, and their drawn length (ft).
  let forkPivot: THREE.Group | null = null, forkMeshLen = 0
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
      part[node.name] = node; partRest[node.name] = node.position.clone(); truck.add(node)
    }
    // A mast truck offering fork lengths: find its forks (the `car` mesh reaching furthest toward −x) and
    // hang them from a pivot at their back end, so a scale in x stretches them from the fork face.
    if (part.car && !part.fmid && o.forkLengthIn) {
      truck.updateMatrixWorld(true)
      let fork: THREE.Object3D | null = null, fb: THREE.Box3 | null = null
      for (const ch of part.car.children) {
        const cb = new THREE.Box3().setFromObject(ch)
        if (!fb || cb.min.x < fb.min.x) { fork = ch; fb = cb }
      }
      if (fork && fb && fb.min.x < -0.5) {
        forkPivot = new THREE.Group(); forkPivot.position.x = fb.max.x; part.car.add(forkPivot)
        forkPivot.updateMatrixWorld(true); forkPivot.attach(fork)
        forkMeshLen = fb.max.x - fb.min.x
      }
    }
    // Centre the truck (forks + body) on the turntable; draw dimensions on its measured extents.
    const b = new THREE.Box3().setFromObject(truck)
    truck.position.x = -(b.max.x + b.min.x) / 2
    const size = fit(b)
    ctl.target.set(0, aimY, 0); camera.position.copy(viewPos('iso'))
    pad = Math.max(0.3, size * 0.06)
    endScale = Math.min(1, size / 12)
    box0 = b.clone(); bare = b.clone()                 // measured before centring: the truck's frame
    if (part.fmid) fmidLen = new THREE.Box3().setFromObject(part.fmid).getSize(new THREE.Vector3()).x
    for (const n of ['ftip', 'lw']) if (part[n]) slideX0[n] = part[n].position.x
    mainLift = lifter(part, o.maxLiftFt, o.freeLiftFt)
    mainDims.mast = !!part.car; mainDims.stages = !!part.st2
    drawDims(mainDims, box0)
    drawAisle()
    mountLoad(loadG, part, truck, b)
    applyLift(0)
    o.onLiftRange(mainLift.maxFt); o.onReady()
  }
  const fail = () => o.onError('The 3D model could not be loaded.')
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(o.src,
    // The loader calls this from a promise, so a throw here would be lost: say so on screen instead.
    gltf => { try { onModel(gltf) } catch { fail() } },
    e => { if (e.lengthComputable && e.total > 0) o.onProgress(e.loaded / e.total) },
    fail)

  // ---- toppers: a top fitted to the vehicle, and the station it works with ----
  type Fitted = { spec: Topper3d; g: THREE.Group; pin: THREE.Object3D | null; station: THREE.Group; cartMats: THREE.Material[]; cartBox: THREE.Box3 | null; sec: number }
  let topper: Fitted | null = null, topperToken = 0, bare: THREE.Box3 | null = null, stationOn = false
  /** A top is on its way: the one before it is off already, the vehicle not yet redrawn without it. */
  let fitting = false
  /** Seconds into the top's work, or null at rest (load aboard / cart coupled). */
  let work: number | null = null
  const loadHome = new THREE.Vector3()
  const pinMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.5 })
  /** Each topper model is read once, so flipping between them doesn't load it again. */
  const models = new Map<string, Promise<THREE.Group>>()
  const loadGltf = (src: string) => {
    let p = models.get(src)
    if (!p) {
      p = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(src).then(g => { prep(g.scene); return g.scene })
      p.catch(() => models.delete(src)); models.set(src, p)
    }
    return p
  }
  type Conveyor = Extract<Topper3d, { kind: 'conveyor' }>
  const GAP_FT = 0.125                                 // floor conveyor: its gap to the top's rollers
  /** Unit vector toward the floor conveyor, and how far from the vehicle's origin that starts. */
  const DOCK_DIR = { '-z': [0, 0, -1], '+z': [0, 0, 1], '-x': [-1, 0, 0] } as const
  const dockFrom = (t: Conveyor) => (t.side === '-x' ? -box0!.min.x : t.side === '-z' ? -box0!.min.z : box0!.max.z) + GAP_FT
  /** How far the loads roll: until the last one is wholly on the floor conveyor. */
  const rollFt = (t: Conveyor) => dockFrom(t) + (t.side === '-x'
    ? t.loadsAtFt[t.loadsAtFt.length - 1][0] + drawnSize(o.load).lengthIn / 24 + 0.15
    : Math.max(1, drawnSize(o.load).widthIn / 24 + 0.3) + Math.max(0, ...t.loadsAtFt.map(l => -DOCK_DIR[t.side][2] * l[2])))
  /** Put loads `k` of the way across: 0 aboard, 1 on the floor conveyor. */
  const rollTo = (g: THREE.Object3D, t: Conveyor, k: number) => {
    const [dx, , dz] = DOCK_DIR[t.side], d = rollFt(t) * k
    g.position.set(loadHome.x + dx * d, loadHome.y, loadHome.z + dz * d)
  }
  /** The first load of each lane: loads that leave over the same line share a floor conveyor. */
  const laneHeads = (t: Conveyor) => { const k = t.side === '-x' ? 2 : 0; return t.loadsAtFt.filter((l, n, all) => all.findIndex(m => m[k] === l[k]) === n) }
  /** A plain roller conveyor standing beside one lane (or ahead of the line), its rollers level with the top's. */
  function makeDock(t: Conveyor, [x, top, z0]: number[]) {
    const end = t.side === '-x', lineFt = t.loadsAtFt[t.loadsAtFt.length - 1][0] - t.loadsAtFt[0][0], { lengthIn, widthIn } = drawnSize(o.load)
    // Long enough for the load that rolls furthest to stand on it.
    const toward = DOCK_DIR[t.side], reachFt = Math.max(...t.loadsAtFt.map(l => toward[0] * l[0] + toward[2] * l[2])) + rollFt(t) - dockFrom(t) + (end ? lengthIn : widthIn) / 24
    const DOCK_FT = Math.max(end ? lineFt + 2.6 : 4, reachFt + 0.3)
    const g = new THREE.Group(), W = t.openingIn / 12 + 0.3, r = 0.08
    const box = (sx: number, sy: number, sz: number, px: number, py: number, pz: number) => {
      const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), rackMat); q.position.set(px, py, pz); g.add(q)
    }
    for (const e of [-1, 1]) {
      box(0.12, 0.35, DOCK_FT, e * (W / 2 + 0.06), top - 0.16, DOCK_FT / 2)
      for (const z of [0.4, DOCK_FT - 0.4]) box(0.14, top - 0.3, 0.14, e * (W / 2 + 0.06), (top - 0.3) / 2, z)
    }
    for (const z of [0.4, DOCK_FT - 0.4]) box(W, 0.12, 0.12, 0, 0.6, z)
    const roller = new THREE.CylinderGeometry(r, r, W, 16).rotateZ(Math.PI / 2)
    for (let z = 0.14; z < DOCK_FT; z += 0.25) {
      const q = new THREE.Mesh(roller, steel); q.position.set(0, top - r, z); g.add(q)
    }
    g.traverse(m => { m.castShadow = m.receiveShadow = true })
    const [dx, , dz] = DOCK_DIR[t.side], from = dockFrom(t)
    g.rotation.y = Math.atan2(dx, dz); g.position.set(end ? dx * from : x, 0, end ? z0 : dz * from)
    return g
  }
  /** A conveyor stands where a lift table was: the table comes off (no lift, the load on the rollers), or goes back. */
  function swapDeck() {
    const off = topper?.spec.kind === 'conveyor'
    if (!part.deck || !mainLift || part.deck.visible === !off) return
    liftParts(mainLift, 0)                             // measured at rest
    const { deck, bellows, ...rest } = part, parts = off ? rest : part
    for (const n of [deck, bellows]) if (n) n.visible = !off
    mainLift = lifter(parts, o.maxLiftFt, o.freeLiftFt); o.onLiftRange(mainLift.maxFt)
    loadParent(parts, truck).add(loadG)
    if (goal > maxAll()) { goal = maxAll(); then = null }
    applyLift(Math.min(lift, maxAll()))                // a compared vehicle keeps its height
  }
  /** The floor conveyors of a conveyor top, for the load shown. */
  function standDocks() {
    if (topper?.spec.kind !== 'conveyor') return
    const { spec, station } = topper
    for (const d of [...station.children]) { d.removeFromParent(); d.traverse(m => (m as THREE.Mesh).geometry?.dispose()) }
    station.add(...laneHeads(spec).map(at => makeDock(spec, at)))
  }
  /** Where loads go on the vehicle: its deck, or each lane of the top. */
  function seatLoad() {
    if (!loadG.parent || loadG.userData.onForks || !bare) return
    const seats = topper?.spec.kind === 'conveyor' ? topper.spec.loadsAtFt : [[(bare.min.x + bare.max.x) / 2, bare.max.y, 0]]
    loadG.position.copy(loadHome.fromArray(seats[0]))
    loadG.userData.lanes = seats.slice(1).map(s => new THREE.Vector3().fromArray(s).sub(loadHome)); fillLoad(loadG)
  }
  function dropTopper() {
    topperToken++; work = null
    if (!topper) return
    if (twin) { twin.removeFromParent(); twin = null }  // a copy that shares its geometry
    for (const g of [topper.g, topper.station]) { g.removeFromParent(); g.traverse(m => (m as THREE.Mesh).geometry?.dispose()) }
    topper = null
  }
  // ---- components: a numbered dot on each; the picked one stays solid while the rest of the vehicle fades ----
  type Marker = { el: HTMLElement; p: THREE.Vector3; part: Part3d }
  const markers: Marker[] = []
  let partsOn = false, spot: Part3d | null = null
  const MAX_SPOTS = 4
  /** The boxes around the picked component, in the world: shared by every solid piece's material. */
  const spotBoxes = { spotAt: { value: Array.from({ length: MAX_SPOTS }, () => new THREE.Vector3()) }, spotHalf: { value: new THREE.Vector3() } }
  /** What the fade changed: each mesh with its own material, the materials made for it, and the meshes added. */
  let faded: { mesh: THREE.Mesh; own: THREE.Material | THREE.Material[] }[] = [], fadeMats: THREE.Material[] = [], extras: THREE.Mesh[] = []
  /** Marks where the vehicle's nearest surface is without drawing it, so the fade shows the shell and not its insides. */
  const shellMat = new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, side: THREE.DoubleSide })
  /** Where a component is now, in the vehicle's frame: it rides the carriage or deck, and the fork tips. */
  const partAt = (p: THREE.Vector3, pt: Part3d) => {
    const on = pt.on && part[pt.on], rest = on && partRest[pt.on!]
    tmp.copy(p); if (pt.forkTip) tmp.x -= forkD
    return on && rest ? tmp.add(on.position).sub(rest) : tmp
  }
  const placeSpot = () => {
    if (!spot) return
    const at = spot.atFt
    spotBoxes.spotHalf.value.set(...spot.halfFt)
    spotBoxes.spotAt.value.forEach((v, n) => v.copy(truck.localToWorld(partAt(mid.set(...at[Math.min(n, at.length - 1)]), spot!))))
  }
  /** Put the vehicle back as it was. Call before copying or rebuilding any of it. */
  function unfade() {
    for (const { mesh, own } of faded) { mesh.material = own; mesh.renderOrder = 0; mesh.castShadow = true }
    for (const m of extras) m.removeFromParent()          // they share the vehicle's geometry
    for (const m of fadeMats) m.dispose()
    faded = []; fadeMats = []; extras = []
  }
  /** Fade the vehicle around the picked component: a solid copy of each mesh, cut to the component's boxes, is drawn
   *  first; then the vehicle's outer shell goes over it, see-through. */
  function fade() {
    unfade()
    if (!spot) return
    const home = spot.on === 'top' ? topper?.g : spot.on && part[spot.on]
    const within = (m: THREE.Object3D, root: THREE.Object3D) => { for (let n: THREE.Object3D | null = m; n; n = n.parent) if (n === root) return true; return false }
    const ghosts = new Map<THREE.Material, THREE.Material>(), solid = new Map<THREE.Material, THREE.Material>()
    const made = (cache: Map<THREE.Material, THREE.Material>, from: THREE.Material, set: (m: THREE.Material) => void) => {
      let m = cache.get(from)
      if (!m) { m = from.clone(); set(m); cache.set(from, m); fadeMats.push(m) }
      return m
    }
    const meshes: THREE.Mesh[] = []
    truck.traverse(m => { if ((m as THREE.Mesh).isMesh && !within(m, mainDims.g)) meshes.push(m as THREE.Mesh) })
    for (const mesh of meshes) {
      const own = mesh.material
      if (Array.isArray(own)) continue
      faded.push({ mesh, own })
      mesh.material = made(ghosts, own, m => { m.transparent = true; m.opacity = 0.16; m.depthWrite = false }); mesh.renderOrder = 2
      mesh.castShadow = false                          // or the shadow on the floor shows through
      const shell = new THREE.Mesh(mesh.geometry, shellMat); shell.renderOrder = 1; mesh.add(shell); extras.push(shell)
      if (home ? !within(mesh, home) : spot.on || !Object.values(part).some(p => within(mesh, p))) continue
      const copy = new THREE.Mesh(mesh.geometry, made(solid, own, m => {
        m.onBeforeCompile = sh => {
          Object.assign(sh.uniforms, spotBoxes)
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
            .replace('#include <project_vertex>', '#include <project_vertex>\nvSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;')
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSpot;\nuniform vec3 spotAt[${MAX_SPOTS}];\nuniform vec3 spotHalf;`)
            .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
              bool inSpot = false;
              for (int i = 0; i < ${MAX_SPOTS}; i++) if (all(lessThan(abs(vSpot - spotAt[i]), spotHalf))) inSpot = true;
              if (!inSpot) discard;`)
        }
        m.customProgramCacheKey = () => 'spot'
      }))
      copy.receiveShadow = true; mesh.add(copy); extras.push(copy)
    }
  }
  /** Sizes step aside while components are pointed out: both are marks on the vehicle. */
  const showDimSets = () => { for (const set of dimSets) { set.g.visible = showDims && !partsOn; if (!set.g.visible) for (const d of set.labels) d.el.hidden = true } }
  function setParts(parts: Part3d[] | null, picked: string | null, turn: boolean) {
    for (const m of markers) m.el.remove()
    markers.length = 0; partsOn = !!parts?.length
    spot = parts?.find(p => p.id === picked) ?? null
    if (spot) {
      const el = document.createElement('div'); el.className = 'v3d-tag v3d-part-name'; el.textContent = spot.name
      host.appendChild(el); markers.push({ el, part: spot, p: new THREE.Vector3(...spot.atFt[0]).setY(spot.atFt[0][1] + Math.min(spot.halfFt[1], 1.2)) })
    } else parts?.forEach((pt, n) => pt.atFt.forEach(at => {
      const el = document.createElement('button')
      el.type = 'button'; el.className = 'v3d-part'; el.textContent = String(n + 1); el.title = pt.name; el.tabIndex = -1    // the list has the same buttons
      el.onclick = () => o.onPart(pt.id)
      host.appendChild(el); markers.push({ el, part: pt, p: new THREE.Vector3(...at) })
    }))
    fade(); showDimSets(); redraw(true)
    if (!turn || !spot || !box0) return
    // Come round to the side it is on; from above for one in the middle.
    const d = partAt(markers[0].p, spot).sub(box0.getCenter(new THREE.Vector3())).setY(0), iso = viewPos('iso').sub(ctl.target.set(0, aimY, 0)), far = iso.length()
    if (d.length() < 0.5) d.copy(iso).setY(0)
    camGoal.p.copy(d.normalize().setY(0.5).setLength(far)).add(ctl.target); camGoal.t.copy(ctl.target); camGoal.on = true
    guide = false; zoomGoal = null; stopSpin()
  }

  function setTopper(spec: Topper3d | null, sec = 3) {
    if (!bare) return
    if (!spec && !topper && !fitting) return
    restWork(); dropTopper(); fitting = !!spec
    const token = topperToken
    const done = () => {
      fitting = false
      box0 = bare!.clone(); if (topper?.spec.kind === 'conveyor') box0.union(new THREE.Box3().setFromObject(topper.g.clone()))
      aisleG.position.z = (box0.min.z + box0.max.z) / 2
      standDocks()
      showStation()
      swapDeck(); seatLoad(); showLoads(); drawDims(mainDims, box0); drawAisle(); fade(); settle()
      if (topper && stationOn && !route) {
        // Look from the side the work happens on.
        const d = viewPos('iso'); if (topper.spec.kind === 'conveyor') d.z *= topper.spec.side === '-z' ? -1 : 1; else d.copy(pinView())
        camGoal.p.copy(d)
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) startWork()
      }
    }
    if (!spec) { done(); return }
    Promise.all([loadGltf(spec.src), spec.kind === 'pin' ? loadGltf(spec.cartSrc) : null]).then(([g, cart]) => {
      if (disposed || token !== topperToken) return
      const station = new THREE.Group(); if (cart) station.add(cart)
      const cartMats = new Set<THREE.Material>(), pinNode = g.getObjectByName('pin') ?? null
      cart?.traverse(m => { if ((m as THREE.Mesh).isMesh) cartMats.add((m as THREE.Mesh).material as THREE.Material) })
      pinNode?.traverse(m => { if ((m as THREE.Mesh).isMesh) (m as THREE.Mesh).material = pinMat })
      topper = { spec, g, pin: pinNode, station, cartMats: [...cartMats], cartBox: cart && new THREE.Box3().setFromObject(cart.clone()), sec }; truck.add(g)
      done()
    }).catch(() => { if (!disposed && token === topperToken) { done(); o.onAddFailed('topper') } })
  }
  // The pin's work, all of it starting and ending coupled: pin down, back out, back in, pin up, tow away and back.
  const OUT_FT = 4.6, TOW_FT = 2.5
  /** One way: a load's time; loads in the same lane leave one after the other. */
  const handSec = (t: Conveyor, sec: number) => sec * t.loadsAtFt.length / laneHeads(t).length
  /** One pass of the top's work: total seconds, and the pose at `t`. */
  function workSec() {
    if (!topper) return 0
    return topper.spec.kind === 'conveyor' ? handSec(topper.spec, topper.sec) * 2 + 2 : 19.2
  }
  function poseWork(t: number) {
    if (!topper || !box0) return
    /** 0 → 1 between two moments, eased at both ends. */
    const ease = (a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b)
    if (topper.spec.kind === 'conveyor') {
      const s = handSec(topper.spec, topper.sec)
      rollTo(loadG, topper.spec, ease(0.5, 0.5 + s) - ease(1.5 + s, 1.5 + 2 * s))
    } else {
      const down = ease(1.2, 2.2) - ease(10.4, 11.4), out = ease(3, 5.6) - ease(6.6, 9.2), tow = ease(12.4, 14.8) - ease(16.2, 18.6)
      const x = OUT_FT * out - TOW_FT * tow
      truck.position.x = workX0 + x
      topper.station.position.x = -OUT_FT * out          // a child of the truck: stays put while it backs out
      // While the pin moves the cart turns see-through and the camera comes in on it.
      const near = t > 0 && (t < 2.6 || (t > 9.2 && t < 11.8)), see = ease(0, 0.6) - ease(2.4, 3) + ease(8.6, 9.2) - ease(11.8, 12.4)
      setPin(topper, 1 - down, see)
      if (guide && near !== wasNear) lookAtPin(near)
      wasNear = near
    }
    redraw(true)
  }
  // The camera follows the pin until the user moves it.
  let guide = false, wasNear = false
  function lookAtPin(near: boolean) {
    if (!topper?.pin) return
    if (near) {
      truck.updateWorldMatrix(true, true)
      const c = new THREE.Box3().setFromObject(topper.pin).getCenter(new THREE.Vector3()); c.y = bare!.max.y
      camGoal.t.copy(c); camGoal.p.set(-0.35, 0.55, 1).setLength(Math.max(ctl.minDistance, reach * 0.3)).add(c)
    } else { camGoal.t.set(0, aimY, 0); camGoal.p.copy(pinView()) }
    camGoal.on = true
  }
  const pinView = () => new THREE.Vector3(-0.35, 0.34, 1).setLength(reach)
  let workX0 = 0
  function startWork() { if (!topper || !stationOn || route) return; restWork(); stopSpin(); workX0 = truck.position.x; work = 0; guide = true; wasNear = false }
  /** Back to rest: load aboard, cart coupled, the vehicle where it was. */
  function restWork() { if (work !== null) { poseWork(0); work = null } }
  const PIN_SEC = 2                                    // the pin's rise on a route (assumed)
  /** The pin `up` (0–1), and its cart see-through by `see` (0–1). */
  function setPin(top: Fitted, up: number, see: number) {
    if (top.pin && top.spec.kind === 'pin') top.pin.position.y = -top.spec.pinTravelFt * (1 - up)
    for (const m of top.cartMats) { m.transparent = see > 0; m.opacity = 1 - 0.88 * see; m.depthWrite = see === 0 }
  }
  /** On the turntable. Without its cart the pin rides lowered. */
  function showStation() {
    if (!topper || route) return
    topper.station.position.x = 0
    if (stationOn) truck.add(topper.station); else topper.station.removeFromParent()
    setPin(topper, stationOn ? 1 : 0, 0)
  }

  // ---- compare: a second model at rest, side by side with the first (toward -z) ----
  let cmpLoad: THREE.Group | null = null, showLoad = false
  let cmp: THREE.Group | null = null, cmpBox: THREE.Box3 | null = null, cmpToken = 0, cmpSrc: string | null = null, cmpDims: DimSet | null = null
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
    if (cmp) { cmp.removeFromParent(); release(cmp); cmp = null; cmpBox = null }
    cmpLift = null; cmpLoad = null; cmpMotion = null
    if (goal > maxAll()) { goal = maxAll(); then = null }
    o.onCompareLift?.(0)
  }
  const cmpPark = new THREE.Vector3()                  // where the compared vehicle parks (beside the first)
  /** Centre everything on the turntable (truck, compared vehicle, aisle) and frame the camera on it. */
  function recentre() {
    if (route) { fitRoute(); return }
    rig.position.set(0, 0, 0)
    const b = new THREE.Box3().setFromObject(rig)
    if (topper?.spec.kind === 'pin' && stationOn) { b.max.x += OUT_FT - 0.8; b.min.x -= TOW_FT }   // room for its run
    rig.position.set(-(b.min.x + b.max.x) / 2, 0, -(b.min.z + b.max.z) / 2)
    fit(b.translate(rig.position), topper?.spec.kind === 'pin' && stationOn ? 1.35 : undefined); refit()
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
    if (!src) { settle(); return }
    const token = cmpToken
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(src, gltf => {
      if (disposed || token !== cmpToken) return
      const g = new THREE.Group(), cparts: Record<string, THREE.Object3D> = {}
      for (const node of [...gltf.scene.children]) {
        prep(node); g.add(node); cparts[node.name] = node
      }
      const cb = new THREE.Box3().setFromObject(g)       // g at the origin: its own frame
      if (info) {
        // It lifts with the truck (to its own maximum) and carries its own load when loads are shown.
        cmpLift = lifter(cparts, info.maxLiftFt, info.freeLiftFt)
        cmpMotion = info.motion
        cmpLoad = makeLoad(info.load, true); cmpLoad.visible = showLoad
        mountLoad(cmpLoad, cparts, g, cb)
        liftParts(cmpLift, Math.min(lift, cmpLift.maxFt))
        o.onCompareLift?.(cmpLift.maxFt)
      }
      // Truck frame. Line the fronts up: two mast trucks by their fork faces (x = 0 in both models),
      // anything else by its front end. Then park it beside the first across a gap.
      const masts = !!part.st2 && !!g.getObjectByName('st2')
      g.position.x = masts ? 0 : main.min.x - cb.min.x
      // Room between them for the first's height line and the second's length (and fork) lines.
      const gap = Math.max(1, (main.max.z - main.min.z) * 0.3, pad * 5)
      g.position.z = Math.min(main.min.z, train ? -train.widthFt / 2 : 0) - gap - cb.max.z
      cmp = g; cmpBox = cb; cmpPark.copy(g.position); truck.add(g)
      if (info) {
        tag(truck, main, info.main); tag(g, cb, info.other)
        const set: DimSet = { g: new THREE.Group(), root: g, labels: [], text: info.dims,
          mast: !!g.getObjectByName('car'), stages: !!g.getObjectByName('st2') }
        g.add(set.g); dimSets.push(set); cmpDims = set; showDimSets()
        drawDims(set, cb)
      }
      settle()
    }, undefined, () => { if (!disposed && token === cmpToken) o.onAddFailed('compare') })
  }

  // ---- B56.5 aisle: floor bands in the truck's frame, so the turntable turns them with it ----
  const aisleG = new THREE.Group(); truck.add(aisleG)
  const aisleLabels: { el: HTMLDivElement; p: THREE.Vector3 }[] = []
  let aisle: AisleDraw | null = null
  // Keep-clear stripes, one tile per foot (the band's UVs are scaled to feet).
  const stripeTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64
    const g = cv.getContext('2d')!
    g.fillStyle = 'rgba(242,169,0,0.30)'; g.fillRect(0, 0, 64, 64)
    g.strokeStyle = 'rgba(242,169,0,0.85)'; g.lineWidth = 10
    for (const d of [-64, 0, 64]) { g.beginPath(); g.moveTo(d, 64); g.lineTo(d + 64, 0); g.stroke() }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
    return t
  })()
  const clearMat = new THREE.MeshBasicMaterial({ map: stripeTex, transparent: true, depthWrite: false })
  const laneMat = new THREE.MeshBasicMaterial({ color: 0x8a8f98, transparent: true, opacity: 0.16, depthWrite: false })
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xf2a900 })
  const laneEdgeMat = new THREE.LineDashedMaterial({ color: 0xf2a900, dashSize: 0.5, gapSize: 0.35 })
  function aisleLabel(p: number[], text: string, cls = '') {
    const el = document.createElement('div'); el.className = `v3d-dim v3d-aisle-tag${cls}`; el.textContent = text
    host.appendChild(el); aisleLabels.push({ el, p: new THREE.Vector3(...p) })
  }
  function drawAisle() {
    for (const l of aisleLabels) l.el.remove()
    aisleLabels.length = 0
    for (const c of [...aisleG.children]) { aisleG.remove(c); (c as THREE.Mesh).geometry.dispose() }
    if (!aisle || !box0) { placePasser(); return }
    const { envelopeFt: e, clearanceFt: c, passEnvelopeFt: e2, lanes, text } = aisle
    // A stretch of aisle: the vehicle plus half its length again each end.
    const run = Math.max(2.5, (box0.max.x - box0.min.x) * 0.5)
    const carts = train ? trainLengthFt(train) : 0, front = o.motion?.loadEnd === '+x'
    const x0 = box0.min.x - run - (front ? 0 : carts), x1 = box0.max.x + run + (front ? carts : 0), len = x1 - x0, xm = (x0 + x1) / 2
    const band = (z0: number, z1: number, mat: THREE.Material) => {
      const g = new THREE.PlaneGeometry(len, z1 - z0).rotateX(-Math.PI / 2)
      const uv = g.attributes.uv as THREE.BufferAttribute
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len, uv.getY(i) * (z1 - z0))
      const m = new THREE.Mesh(g, mat); m.position.set(xm, 0.012, (z0 + z1) / 2); m.renderOrder = 1; aisleG.add(m)
    }
    const line = (z: number, mat: THREE.LineBasicMaterial | THREE.LineDashedMaterial) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, 0.02, z), new THREE.Vector3(x1, 0.02, z)]), mat)
      if (mat === laneEdgeMat) l.computeLineDistances()
      aisleG.add(l)
    }
    // Across the aisle (z): clearance, this lane, clearance — then, two-way, the passing lane and the outer clearance.
    const zs = [-e / 2 - c, -e / 2, e / 2, e / 2 + c, ...(lanes === 'two' ? [e / 2 + c + e2, e / 2 + 2 * c + e2] : [])]
    const zMin = zs[0], zMax = zs[zs.length - 1]
    for (let i = 0; i < zs.length - 1; i++) band(zs[i], zs[i + 1], i % 2 === 0 ? clearMat : laneMat)
    line(zMin, edgeMat); line(zMax, edgeMat)
    for (const z of zs.slice(1, -1)) line(z, laneEdgeMat)
    // Labels at the far end (+x, behind the body, away from the default camera): each clearance band,
    // the passing lane, and the whole width.
    const lx = x1 - Math.min(1.2, run * 0.4)
    for (let i = 0; i < zs.length - 1; i += 2) aisleLabel([lx, 0.05, (zs[i] + zs[i + 1]) / 2], text.clearance)
    if (lanes === 'two') aisleLabel([x0 + Math.min(1.2, run * 0.4), 0.05, e / 2 + c + e2 / 2], 'Passing lane', ' is-lane')
    aisleG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1 + 0.2, 0.03, zMin), new THREE.Vector3(x1 + 0.2, 0.03, zMax)]), edgeMat))
    aisleLabel([x1 + 0.6, 0.05, (zMin + zMax) / 2], text.aisle, ' is-total')
    placePasser()
  }
  /** Two-way: the passing vehicle, turned to face the other way, centred along the first in its lane. */
  let twin: THREE.Group | null = null
  function placePasser() {
    if (twin) { truck.remove(twin); twin = null }    // a copy shares the truck's geometry: nothing to free
    if (route) return                                  // the compared vehicle drives its own route
    if (cmp && cmpBox) {
      cmp.position.copy(cmpPark); cmp.rotation.y = 0
      // One-way: park it beyond the aisle's edge (and a foot), not on the clearance band.
      if (aisle?.lanes === 'one') cmp.position.z = Math.min(cmpPark.z, -aisle.envelopeFt / 2 - aisle.clearanceFt - 1 - cmpBox.max.z)
    }
    const two = aisle?.lanes === 'two' && box0
    if (two && box0) {
      const { envelopeFt: e, clearanceFt: c, passEnvelopeFt: e2 } = aisle!
      const laneZ = e / 2 + c + e2 / 2, xm = (box0.min.x + box0.max.x) / 2
      let g = cmp, b = cmpBox
      if (!g || !b) {
        g = new THREE.Group()
        unfade()
        for (const n of [...Object.values(part), ...(topper ? [topper.g] : [])]) if (n.parent === truck) g.add(n.clone())
        b = box0; truck.add(g); twin = g
      }
      // Turned half a turn about y: a local point (x, z) lands at (pos.x − x, pos.z − z).
      g.rotation.y = Math.PI
      g.position.set(xm + (b.min.x + b.max.x) / 2, 0, laneZ + (b.min.z + b.max.z) / 2)
      fade()
    }
    redraw(true)
  }

  // ---- drive route: each vehicle through the same pick, one clock for both ----
  type CartObj = { g: THREE.Group; front: THREE.Object3D[]; rear: THREE.Object3D[]; bar: THREE.Group }
  let train: TrainDraw | null = null
  const STEP = 0.02                                    // s between stored moments of a route
  const trainG = new THREE.Group(); let trainObjs: CartObj[] = []
  const steel = new THREE.MeshStandardMaterial({ color: 0x4a525c, roughness: 0.6, metalness: 0.2 })
  const tyre = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.8 })
  /** Vehicle frame (pivot at the origin, driving toward +x): how far behind the pivot the hitch sits, ft. */
  const hitchFt = () => {
    const m = o.motion!
    return train?.pin || !box0 ? 0 : (m.loadEnd === '+x' ? box0.max.x - m.pivotXFt : m.pivotXFt - box0.min.x + forkD) + 0.1
  }
  /** One cart, its deck centred on the origin: deck, four wheels (the ones that steer on their own pivots), bar. */
  function makeCart(c: TrainDraw): CartObj {
    const g = new THREE.Group(), L = c.lengthFt, W = c.widthFt, r = Math.min(0.33, c.deckFt * 0.42), inset = Math.min(WHEEL_INSET_FT, L / 4)
    const box = (to: THREE.Object3D, mat: THREE.Material, sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
      const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; to.add(q)
    }
    box(g, steel, L, 0.16, W, 0, c.deckFt - 0.08, 0)
    const wheel = (x: number, z: number, parent: THREE.Object3D) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.18, 20).rotateX(Math.PI / 2), tyre); m.position.y = r; m.castShadow = true
      const p = new THREE.Group(); p.position.set(x, 0, z); p.add(m); box(p, steel, 0.12, Math.max(0.05, c.deckFt - 0.16 - r), 0.24, 0, (c.deckFt - 0.16 + r) / 2, 0)
      parent.add(p); return p
    }
    const zs = [-(W / 2 - 0.25), W / 2 - 0.25]
    const front = zs.map(z => wheel(L / 2 - inset, z, g)), rear = zs.map(z => wheel(-(L / 2 - inset), z, g))
    // Quad: the bar turns about the front axle; fixed: it is rigid with the deck.
    const bar = new THREE.Group(); bar.position.set(L / 2 - inset, 0, 0); g.add(bar)
    box(bar, steel, c.barFt + inset, 0.1, 0.14, (c.barFt + inset) / 2, c.deckFt - 0.24, 0)
    const load = makeLoad(c.load); load.position.y = c.deckFt; load.visible = showLoad; g.add(load); fillLoad(load)
    return { g, front, rear, bar }
  }
  /** The carts and (ML2) the pin topper's stand-in, hung behind the vehicle at rest. */
  function buildTrain() {
    trainG.removeFromParent()
    for (const c of [...trainG.children]) { trainG.remove(c); c.traverse(m => (m as THREE.Mesh).geometry?.dispose()) }
    pin.removeFromParent(); trainObjs = []
    if (!train || !box0 || !o.motion) return
    trainObjs = Array.from({ length: train.count }, () => makeCart(train!))
    trainG.add(...trainObjs.map(c => c.g))
    if (train.pin) {
      const top = box0.max.y; pin.position.set(o.motion.pivotXFt, top, 0); pin.scale.y = Math.max(0.1, train.deckFt - top); truck.add(pin)
    }
    parkTrain()
  }
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1, 20).translate(0, 0.5, 0), steel)
  pin.castShadow = true
  function parkTrain() {
    if (!train || !o.motion) return
    truck.add(trainG); trainG.position.set(o.motion.pivotXFt, 0, 0); trainG.rotation.y = o.motion.loadEnd === '+x' ? Math.PI : 0
    placeCarts(trainObjs, followTrain([{ x: -hitchFt(), z: 0, turn: 0 }], train)[0])
  }
  function placeCarts(objs: CartObj[], poses: CartPose[]) {
    objs.forEach((c, n) => {
      const p = poses[n]; c.g.position.set(p.x, 0, p.z); c.g.rotation.y = p.turn
      for (const w of c.front) w.rotation.y = p.steer
      for (const w of c.rear) w.rotation.y = train?.steer === 'quad' ? -p.steer : 0
      c.bar.rotation.y = angleTo(p.barTurn, p.turn)
    })
  }
  const angleTo = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
  /** Whether the vehicle itself carries the load: not while it tows carts (they do) or works a cart by its pin. */
  const showLoads = () => { loadG.visible = showLoad && !train && topper?.spec.kind !== 'pin'; if (cmpLoad) cmpLoad.visible = showLoad }
  type Run = {
    /** Where the topper's conveyor or cart stands (the vehicle's own frame, as it is at the stop), and that stop. */
    hold?: { g: THREE.Group; start: number; sec: number }
    route: DriveRoute; obj: THREE.Object3D; motion: Motion; lift: Lifter; carried: THREE.Group; waiting: THREE.Group | null
    g: THREE.Group; tip: number; rear: number; half: number; load: { from: number; to: number; half: number; /** A cart over the vehicle: it reaches behind the pivot too. */ over?: boolean } | null
    /** Far edge of its floor: the next aisle starts behind it. */
    zEnd: number; outlines: THREE.LineLoop[]; carts: CartPose[][] | null; towing?: RouteInfo['train']; lastLine?: number[][]; pose: RoutePose | null
  }
  let route: RouteDraw | null = null, runs: Run[] = [], cmpMotion: Motion | null = null
  let clock = 0, playing = false, rate = 1, forkD = 0
  const routeG = new THREE.Group(); rig.add(routeG)
  const routeLabels: { el: HTMLDivElement; p: THREE.Vector3 }[] = []
  const pathMat = new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide })
  const wallMat = new THREE.MeshBasicMaterial({ color: 0xf2a900, side: THREE.DoubleSide })
  const lastMat = new THREE.MeshBasicMaterial({ color: 0x1f5fbf, side: THREE.DoubleSide })
  /** A line on the floor 1¼ in wide (a GL line is one pixel, lost on a long route); `dash` ft on, half that off. */
  function ribbon(g: THREE.Group, pts: number[][], mat: THREE.Material, dash = 0) {
    const pos: number[] = [], y = 0.035, w = 0.05
    let run = 0
    for (let k = 1; k < pts.length; k++) {
      const [x0, z0] = pts[k - 1], [x1, z1] = pts[k], n = Math.hypot(x1 - x0, z1 - z0)
      if (!n) continue
      const parts = dash ? Math.ceil(n / 0.1) : 1, dx = (x1 - x0) / parts, dz = (z1 - z0) / parts, nx = (-(z1 - z0) / n) * w, nz = ((x1 - x0) / n) * w
      for (let j = 0; j < parts; j++, run += n / parts) {
        if (dash && run % (dash * 1.5) > dash) continue
        const a = x0 + dx * j, c = z0 + dz * j, b = a + dx, d = c + dz
        pos.push(a + nx, y, c + nz, b + nx, y, d + nz, b - nx, y, d - nz, a + nx, y, c + nz, b - nx, y, d - nz, a - nx, y, c - nz)
      }
    }
    const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), mat)
    m.renderOrder = 2; g.add(m)
  }
  const standMat = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.55 })
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x5b6b7c, roughness: 0.7 })
  /** Corners on the floor (route frame) of a box from `u0` to `u1` along the vehicle and `v` each side. */
  const corners = (p: { x: number; z: number; turn: number }, u0: number, u1: number, v: number) => {
    const c = Math.cos(p.turn), s = Math.sin(p.turn)
    return [[u0, -v], [u1, -v], [u1, v], [u0, v]].map(([u, w]) => [p.x + u * c + w * s, p.z - u * s + w * c])
  }
  /** The vehicle and its load (and the carts it tows), and the clearance around each: both sides; all round
   *  the vehicle while it turns. */
  const footprint = (r: Run, p: RoutePose, carts: CartPose[] = []) => {
    const boxes: [number, number, number][] = [[-r.tip, r.rear, r.half]]
    if (r.load && p.loaded) boxes.push([-r.load.to, -r.load.from, r.load.half])
    const u0 = Math.min(...boxes.map(x => x[0])), u1 = Math.max(...boxes.map(x => x[1])), v = Math.max(...boxes.map(x => x[2])), e = p.turning ? p.clearanceFt : 0
    const l = (train?.lengthFt ?? 0) / 2, cv = cartHalf()
    return {
      boxes: [...boxes.map(x => corners(p, ...x)), ...carts.map(c => corners(c, -l, l, cv))],
      clear: [corners(p, u0 - e, u1 + e, v + p.clearanceFt), ...carts.map(c => corners(c, -l, l, cv + p.clearanceFt))],
    }
  }
  /** Half a cart's width, or its load's when that is wider. */
  const cartHalf = () => Math.max(train?.widthFt ?? 0, showLoad && train?.load ? (loadSize ?? STANDARD_LOAD[train.load]).widthIn / 12 : 0) / 2
  function clearRoute() {
    for (const l of routeLabels) l.el.remove()
    routeLabels.length = 0
    trainG.removeFromParent()
    if (topper && topper.station.parent !== truck) topper.station.removeFromParent()   // its cart outlives the route
    for (const g of [...routeG.children]) {
      routeG.remove(g)
      g.traverse(m => {
        const mesh = m as THREE.Mesh, mat = mesh.material as (THREE.Material & { map?: THREE.Texture | null }) | undefined
        mesh.geometry?.dispose()
        if (mat && mat !== rackMat && mat !== standMat && mat !== steel && mat !== tyre && mat !== pathMat && mat !== lastMat && mat !== wallMat && mat !== edgeMat) { mat.map?.dispose(); mat.dispose() }
      })
    }
    runs = []
  }
  function addRun(obj: THREE.Object3D, b: THREE.Box3, motion: Motion, L: Lifter, carried: THREE.Group, mast: boolean, zEdge: number): Run {
    const px = motion.pivotXFt - (L.parts.lw ? forkD : 0), minX = b.min.x - (obj === truck ? forkD : 0)
    const back = motion.loadEnd === '+x'
    const tip = back ? b.max.x - px : px - minX, rear = back ? px - minX : b.max.x - px
    const half = Math.max(Math.abs(b.min.z), Math.abs(b.max.z))
    const { kind, onForks } = carried.userData as { kind: LoadKind; onForks: boolean }
    let load: Run['load'] = null
    const towed = obj === truck ? train : null
    if (showLoad && kind && !towed && !(obj === truck && topper?.spec.kind === 'pin')) {
      const { lengthIn, widthIn } = drawnSize(kind, obj !== truck), len = lengthIn / 12, wide = widthIn / 12
      const from = onForks ? px + 0.1 : px - carried.position.x - len / 2
      load = { from, to: from + len, half: wide / 2 }
    }
    // The topper's own stop: beside its floor conveyor, facing it, or under its cart (which it then carries off).
    const top = obj === truck && stationOn ? topper : null
    if (top?.cartBox) {
      const c = top.cartBox
      load = { from: px - c.max.x, to: px - c.min.x, half: Math.max(-c.min.z, c.max.z), over: true }
    }
    const station = top && { kind: top.spec.kind === 'pin' ? 'under' as const : top.spec.side === '-x' ? 'dock' as const : 'beside' as const,
      gapFt: GAP_FT, sec: top.spec.kind === 'pin' ? PIN_SEC : handSec(top.spec, top.sec) }
    const r = driveRoute({
      station,
      turn: route!.turn, radiusFt: obj === truck ? route!.radiusFt : Math.max(route!.radiusFt, motion.radiusFt),
      tipFt: tip, rearFt: rear, halfWidthFt: half, load: load && { tipFt: load.to, halfWidthFt: load.half, rearFt: Math.max(0, -load.from) },
      train: towed && { lengthFt: trainLengthFt(towed), halfWidthFt: cartHalf() },
      forkFaceFt: mast ? px : null, stopFt: motion.tows ? 3 : null,
      speedFps: motion.speedFps, reverseFps: motion.reverseFps, accelFps2: motion.accelFps2, decelFps2: motion.decelFps2,
      liftFps: motion.liftFps, maxLiftFt: L.maxFt, pickFt: route!.pickFt,
    })
    // The pick point: as deep as the load (or the forks), or the whole vehicle where it drives on.
    const depth = mast ? (load ? load.to - load.from : tip - px) : motion.tows ? 3 : tip + rear
    const wide = Math.max(half, load?.half ?? 0)
    const g = new THREE.Group(); routeG.add(g)
    const outlines = Array.from({ length: 1 + (towed?.count ?? 0) }, () => {
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)), edgeMat)
      l.frustumCulled = false; l.renderOrder = 3; g.add(l); return l
    })
    const run: Run = { route: r, obj, motion, lift: L, carried, waiting: null, g, tip, rear, half, load, zEnd: 0, outlines, carts: null, pose: null }

    if (top && route!.turn === 'pick') {
      const leg = r.legs.find(l => l.kind === 'pick' || l.kind === 'stop')!, p = poseAt(r, leg.start), at = new THREE.Group()
      at.rotation.y = p.turn; at.position.set(p.x - px * Math.cos(p.turn), 0, p.z + px * Math.sin(p.turn))
      at.add(top.station); top.station.position.x = 0
      if (load && top.spec.kind === 'conveyor') {
        const w = makeLoad(kind, obj !== truck)
        w.userData.lanes = carried.userData.lanes; rollTo(w, top.spec, 1)
        at.add(w); fillLoad(w); run.waiting = w
      }
      run.hold = { g: at, start: leg.start, sec: leg.sec }; g.add(at)
    } else if (top?.spec.kind === 'pin') { truck.add(top.station); top.station.position.x = 0; setPin(top, 1, 0) }

    // Swept floor: every moment's footprint painted on one canvas, so overlaps stay one flat tone.
    const poses: RoutePose[] = []
    for (let t = 0; t < r.sec; t += STEP) poses.push(poseAt(r, t))
    poses.push(poseAt(r, r.sec))
    if (towed) {
      const d = hitchFt(), path = poses.map(p => ({ x: p.x - d * Math.cos(p.turn), z: p.z + d * Math.sin(p.turn), turn: p.turn }))
      run.carts = followTrain(path, towed)
      if (route!.turn !== 'pick') {
        // The narrowest aisle for the whole train with its clearance: two aisles meeting at a square corner, or
        // for a U-turn one aisle wide enough for the loop.
        const clear = poses.flatMap((p, n) => footprint(run, p, run.carts![n]).clear)
        const x0 = Math.min(...clear.map(q => Math.min(...q.map(c => c[0])))), c = cornerAisle(clear)
        if (route!.turn === 'about') {
          const za = Math.min(...clear.map(q => Math.min(...q.map(c => c[1])))), lx = c.x + 1.5
          r.spaceFt = c.z - za; r.across = [[lx, za], [lx, c.z]]
          r.edges = [[[x0, za], [lx + 1, za]], [[x0, c.z], [lx + 1, c.z]]]
        } else {
          const z0 = Math.min(...clear.map(q => Math.min(...q.map(c => c[1])))), xi = c.x - c.widthFt, zi = c.z - c.widthFt, lx = xi - 4
          r.spaceFt = c.widthFt; r.across = [[lx, zi], [lx, c.z]]
          r.edges = [[[x0, c.z], [c.x, c.z], [c.x, z0]], [[x0, zi], [xi, zi], [xi, z0]]]
        }
        const last = run.carts.map(q => q[q.length - 1]), every5 = (_: unknown, n: number) => n % 5 === 0
        run.towing = {
          cutInFt: centreOffset(last.filter(every5), poses.filter(every5)),
          touch: poses.some((p, n) => n % 5 === 0 && unitsTouch(footprint(run, p, run.carts![n]).boxes)),
        }
        run.lastLine = last.map(q => [q.x, q.z])
      }
    }
    const zf = -r.faceFt, zb = zf - depth - 0.1, picks = route!.turn === 'pick' && !towed && !run.hold
    const pts = [...poses.flatMap((p, n) => footprint(run, p, run.carts?.[n]).clear.flat()), ...r.edges.flat(), ...r.across, ...(picks ? [[0, zb]] : [])]
    if (run.hold) {
      const s = new THREE.Box3().setFromObject(run.hold.g.clone())
      pts.push([s.min.x, s.min.z], [s.max.x, s.max.z])
    }
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1])
    const x0 = Math.min(...xs) - 0.5, x1 = Math.max(...xs) + 0.5, z0 = Math.min(...zs) - 0.5, z1 = Math.max(...zs) + 0.5
    g.position.z = zEdge - z1; run.zEnd = g.position.z + z0
    const k = Math.min(36, 2048 / Math.max(x1 - x0, z1 - z0)), cv = document.createElement('canvas')
    cv.width = Math.ceil((x1 - x0) * k); cv.height = Math.ceil((z1 - z0) * k)
    const c2 = cv.getContext('2d')!
    const fill = (style: string, polys: (p: RoutePose, n: number) => number[][][]) => {
      c2.fillStyle = style
      for (let n = 0; n < poses.length; n++) for (const q of polys(poses[n], n)) {
        c2.beginPath(); q.forEach(([x, z], n) => c2[n ? 'lineTo' : 'moveTo']((x - x0) * k, (z - z0) * k)); c2.closePath(); c2.fill()
      }
    }
    fill('#f2a900', (p, n) => footprint(run, p, run.carts?.[n]).clear)
    fill('#6f7a88', (p, n) => footprint(run, p, run.carts?.[n]).boxes)
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4
    const sweep = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.42, depthWrite: false }))
    sweep.position.set((x0 + x1) / 2, 0.012, (z0 + z1) / 2); sweep.renderOrder = 1; g.add(sweep)

    const line = (pts: number[][], mat: THREE.LineBasicMaterial) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x, 0.03, z))), mat)
      l.renderOrder = 2; g.add(l)
    }
    // Centre lines: the vehicle's, and the last cart's (dashed) where it tows.
    for (const l of r.path) ribbon(g, l, pathMat)
    if (run.lastLine) ribbon(g, run.lastLine, lastMat, 0.7)
    for (const l of r.edges) if (run.lastLine) ribbon(g, l, wallMat); else line(l, edgeMat)
    line(r.across, edgeMat)
    const m = wide + 0.25
    if (picks) line([[-m, zf], [-m, zb], [m, zb], [m, zf]], edgeMat)
    const el = document.createElement('div'); el.className = 'v3d-dim v3d-aisle-tag is-total'
    el.textContent = route!.spaceText(r.spaceFt); host.appendChild(el)
    const [[ax, az], [bx, bz]] = r.across
    routeLabels.push({ el, p: new THREE.Vector3((ax + bx) / 2, 0.05, (az + bz) / 2 + g.position.z) })

    // A pick above the floor stands on a simple rack; the load waits there until the forks take it.
    if (r.pickFt > 0) {
      const bar = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
        const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), rackMat); q.position.set(x, y, z); q.castShadow = true; g.add(q)
      }
      const h = r.pickFt + 1.5, w2 = Math.max(half, wide) + 0.4
      for (const x of [-w2, w2]) for (const z of [zf - 0.2, zb]) bar(0.2, h, 0.2, x, h / 2, z)
      for (const z of [zf - 0.2, zb]) bar(2 * w2, 0.3, 0.12, 0, r.pickFt + 0.02, z)
    }
    if (picks && load && mast) {
      const w = makeLoad(kind, obj !== truck); w.visible = true; w.rotation.y = -Math.PI / 2
      w.position.set(0, r.pickFt > 0 ? r.pickFt + 0.17 : 0, zf - (load.to - load.from) / 2); g.add(w); fillLoad(w); run.waiting = w
    }
    // A lift-table vehicle drives under a pallet stand and raises the pallet off it: the ledges sit half the
    // deck's rise above the lowered deck, so it clears them going in and lifts the pallet free coming out.
    if (picks && load && kind === 'pallet' && L.parts.deck) {
      const y = carried.position.y + Math.min(PICK_RISE_FT, L.maxFt) / 2, len = load.to - load.from
      const s = new THREE.Group(); s.position.z = -r.inFt - (load.from + load.to) / 2; g.add(s)
      const bar = (sx: number, sy: number, sz: number, x: number, h: number, z: number) => {
        const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), standMat); q.position.set(x, h, z)
        q.castShadow = q.receiveShadow = true; s.add(q)
      }
      // One frame each side: floor plate, four uprights, a panel between them, a ledge and its outer lip.
      const inner = Math.max(half + 0.08, load.half - 0.15), post = Math.max(0.2, load.half + 0.04 - inner)
      for (const e of [-1, 1]) {
        const x = e * (inner + post / 2)
        bar(post + 0.12, 0.04, len + 0.1, e * (inner + post / 2 + 0.06), 0.02, 0)
        for (const f of [-0.5, -1 / 6, 1 / 6, 0.5]) bar(post, y - 0.04, 0.3, x, y / 2, f * (len - 0.3))
        bar(0.06, y * 0.4, len - 0.3, x, y * 0.52, 0)
        bar(post, 0.04, len + 0.1, x, y - 0.02, 0); bar(0.04, 0.12, len + 0.1, e * (inner + post + 0.02), y + 0.04, 0)
      }
      const w = makeLoad(kind, obj !== truck); w.visible = true; w.rotation.y = -Math.PI / 2; w.position.set(0, y, s.position.z)
      g.add(w); fillLoad(w); run.waiting = w
    }
    return run
  }
  /** Centre and frame the whole route (not the vehicle, which moves along it). */
  function fitRoute() {
    rig.position.set(0, 0, 0); rig.updateMatrixWorld(true)
    const b = new THREE.Box3().setFromObject(routeG)
    rig.position.set(-(b.min.x + b.max.x) / 2, 0, -(b.min.z + b.max.z) / 2)
    const size = fit(b.translate(rig.position), 1.3)
    aimY = -size * 0.11; refit()                       // aim low: the timeline bar covers the bottom of the view
  }
  /** Lay the route out again (its turn, the load, the forks or the compared vehicle changed), keeping the clock. */
  function buildRoute() {
    clearRoute()
    if (!route || !box0 || !mainLift || !o.motion) return
    // A transfer cut short: its loads back aboard. Its floor conveyor stands at the stop, or stays out of a turn.
    if (topper?.spec.kind === 'conveyor') { rollTo(loadG, topper.spec, 0); topper.station.removeFromParent() }
    const a = addRun(truck, box0, o.motion, mainLift, loadG, !!part.car, 0)
    runs = [a]
    if (train) { a.g.add(trainG); trainG.position.set(0, 0, 0); trainG.rotation.y = 0 }
    if (cmp && cmpBox && cmpLift && cmpLoad && cmpMotion) {
      rig.add(cmp)
      runs.push(addRun(cmp, cmpBox, cmpMotion, cmpLift, cmpLoad, !!cmpLift.parts.car, a.zEnd - 1))
    }
    const main = runs[0].route
    o.onRoute({ sec: Math.max(...runs.map(r => r.route.sec)), spaceFt: main.spaceFt, train: runs[0].towing ?? null, first: poseAt(main, 0), legs: main.legs.map(({ kind, start, sec }) => ({ kind, start, sec })) })
    driveTo(clock); fitRoute()
  }
  /** Put every vehicle where it is at `t` seconds. */
  function driveTo(t: number) {
    const end = Math.max(0, ...runs.map(r => r.route.sec))
    clock = THREE.MathUtils.clamp(t, 0, end)
    if (clock >= end) playing = false
    for (const r of runs) {
      const p = poseAt(r.route, clock), back = r.motion.loadEnd === '+x', turn = p.turn + (back ? Math.PI : 0)
      const px = r.motion.pivotXFt - (r.lift.parts.lw ? forkD : 0)
      r.obj.rotation.y = turn
      r.obj.position.set(p.x - px * Math.cos(turn), 0, r.g.position.z + p.z + px * Math.sin(turn))
      liftParts(r.lift, p.liftFt)
      const held = !!r.load && p.loaded
      r.carried.visible = held && !r.load?.over; if (r.waiting) r.waiting.visible = !held
      if (r.hold && topper) holdAt(topper, r, r.hold)
      const carts = r.carts?.[Math.min(r.carts.length - 1, Math.round(clock / STEP))]
      if (carts) placeCarts(trainObjs, carts)
      footprint(r, p, carts).clear.forEach((poly, k) => {
        const at = r.outlines[k].geometry.attributes.position as THREE.BufferAttribute
        poly.forEach(([x, z], n) => at.setXYZ(n, x, 0.04, z)); at.needsUpdate = true
      })
      r.pose = p
    }
    redraw(true)
    if (runs[0]) o.onRouteTime(clock, runs[0].route.legs[legAt(runs[0].route, clock)].kind, runs[0].pose!, playing)
  }
  /** At the topper's stop: the loads roll aboard, or the pin comes up and takes the cart along. */
  function holdAt(top: Fitted, r: Run, h: NonNullable<Run['hold']>) {
    const k = THREE.MathUtils.smoothstep(clock, h.start, h.start + h.sec)
    if (top.spec.kind === 'conveyor') {
      const on = clock >= h.start
      rollTo(loadG, top.spec, 1 - k)
      r.carried.visible = !!r.load && on; if (r.waiting) r.waiting.visible = !on
    } else {
      const to = k >= 1 ? truck : h.g
      if (top.station.parent !== to) to.add(top.station)
      setPin(top, k, THREE.MathUtils.smoothstep(clock, h.start - 1, h.start) - THREE.MathUtils.smoothstep(clock, h.start + h.sec, h.start + h.sec + 1))
    }
  }
  /** After the vehicles or the route change: the route laid out, or everyone back on the turntable. */
  function settle() { if (route) buildRoute(); else { placePasser(); recentre() } }
  function setRoute(next: RouteDraw | null) {
    unfade()
    const was = !!route
    if (next && route && next.turn !== route.turn) clock = 0
    if (!next && !was) return
    if (next && !o.motion) return
    restWork(); route = next
    key.shadow.mapSize.setScalar(next ? 2048 : 1024); key.shadow.map?.dispose(); key.shadow.map = null
    if (next) {
      if (!was) { clock = 0; goal = lift = 0; then = null; stopSpin(); camera.position.set(-7, 14, 15).add(ctl.target) }
      if (twin) { truck.remove(twin); twin = null }
      buildRoute(); return
    }
    playing = false; clearRoute(); o.onRoute(null)
    truck.rotation.y = 0
    if (box0) truck.position.set(-(box0.min.x + box0.max.x) / 2, 0, 0)
    if (cmp) truck.add(cmp)
    seatLoad(); showStation(); showLoads(); parkTrain()
    goal = 0; applyLift(0); settle()
    camera.position.copy(viewPos('iso'))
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
    camGoal.on = guide = false; stopSpin()
  }
  host.addEventListener('wheel', onWheel, { capture: true, passive: false })
  ctl.addEventListener('start', () => { camGoal.on = guide = false; zoomGoal = null; stopSpin() })

  let w = 0, h = 0, inset = [0, 0]
  const resize = () => {
    w = host.clientWidth; h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false); camera.aspect = w / h; centreView()
  }
  /** Centre the model between the panels, at a field of view that fits what they leave. */
  const centreView = () => {
    if (!w || !h) return
    // Hold the horizontal field of view on portrait screens so the truck still fits a phone.
    const free = Math.max(1, w - inset[0] - inset[1]) / h
    camera.fov = free >= 1 ? 35 : Math.min(75, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(35) / 2) / free)))
    camera.setViewOffset(w, h, (inset[1] - inset[0]) / 2, 0, w, h)
    camera.updateProjectionMatrix(); redraw()
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize()

  const tmp = new THREE.Vector3(), mid = new THREE.Vector3(), half = new THREE.Vector3(), eye = new THREE.Vector3(), out = new THREE.Vector3()
  function placeLabels() {
    if (showDims) for (const set of dimSets) if (set.g.visible) for (const d of set.labels) {
      tmp.copy(d.p); set.root.localToWorld(tmp); tmp.project(camera)
      const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1
      d.el.hidden = !vis
      if (vis) d.el.style.transform = `translate(${(tmp.x + 1) / 2 * w}px,${(1 - tmp.y) / 2 * h}px) translate(-50%,-50%)`
    }
    for (const l of aisleLabels) {
      tmp.copy(l.p); truck.localToWorld(tmp); tmp.project(camera)
      l.el.hidden = !(tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1)
      if (!l.el.hidden) l.el.style.transform = `translate(${(tmp.x + 1) / 2 * w}px,${(1 - tmp.y) / 2 * h}px) translate(-50%,-50%)`
    }
    for (const l of routeLabels) {
      tmp.copy(l.p); rig.localToWorld(tmp); tmp.project(camera)
      l.el.hidden = !(tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1)
      if (!l.el.hidden) l.el.style.transform = `translate(${(tmp.x + 1) / 2 * w}px,${(1 - tmp.y) / 2 * h}px) translate(-50%,-50%)`
    }
    if (markers.length && box0) {
      box0.getCenter(mid); box0.getSize(half).multiplyScalar(0.5)
      eye.copy(camera.position); truck.worldToLocal(eye).sub(mid).normalize()
      for (const m of markers) {
        partAt(m.p, m.part)
        // On the far side of the vehicle: shown faint.
        m.el.classList.toggle('is-behind', out.copy(tmp).sub(mid).divide(half).dot(eye) < -0.15)
        truck.localToWorld(tmp); tmp.project(camera)
        m.el.hidden = !(tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1)
        if (!m.el.hidden) m.el.style.transform = `translate(${(tmp.x + 1) / 2 * w}px,${(1 - tmp.y) / 2 * h}px) translate(-50%,-50%)`
      }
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
    // A short lift-table stroke still takes ~2 s to rise, so the motion can be seen.
    const liftFps = Math.min(LIFT_FPS, Math.max(0.15, maxAll() / 2))
    if (route) { if (playing) driveTo(clock + dt * rate) }
    else if (work !== null) { work += dt; if (work >= workSec()) restWork(); else poseWork(work) }
    else if (Math.abs(goal - lift) > 1e-3) applyLift(lift + Math.sign(goal - lift) * Math.min(Math.abs(goal - lift), dt * liftFps))
    else if (then !== null) { goal = then; then = null }
    if (zoomGoal !== null) {
      const d = camera.position.distanceTo(ctl.target), nd = d + (zoomGoal - d) * (1 - Math.pow(0.88, dt * 60))
      camera.position.sub(ctl.target).setLength(nd).add(ctl.target)
      if (Math.abs(zoomGoal - nd) < 0.01) zoomGoal = null
      dirty = true
    }
    if (camGoal.on) {
      // Round the vehicle, not through it: the distance eases on its own.
      const far = THREE.MathUtils.lerp(camera.position.distanceTo(ctl.target), camGoal.p.distanceTo(camGoal.t), 0.08)
      camera.position.lerp(camGoal.p, 0.08); ctl.target.lerp(camGoal.t, 0.08)
      camera.position.sub(ctl.target).setLength(far).add(ctl.target)
      if (camera.position.distanceTo(camGoal.p) < 0.05) camGoal.on = false
      dirty = true
    }
    if (ctl.update()) dirty = true
    if (dirty) {
      dirty = false
      placeSpot()
      renderer.render(scene, camera)
      if (showDims || tags.length || aisleLabels.length || routeLabels.length || markers.length) placeLabels()
    }
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  return {
    setLift(ft) { then = null; goal = THREE.MathUtils.clamp(ft, 0, maxAll()); stopSpin() },
    runCycle() { goal = maxAll(); then = 0 },
    setLoad(on) {
      showLoad = on; showLoads(); buildTrain(); fade()
      buildRoute(); redraw(true)
    },
    setLoadSize(size) {
      loadSize = size; unfade()
      for (const g of [loadG, cmpLoad]) if (g?.parent) fillLoad(g)
      standDocks(); buildTrain(); fade()
      buildRoute(); redraw(true)
    },
    setDims(on) {
      showDims = on; showDimSets(); redraw()
    },
    setDimText(dims) {
      mainDims.text = dims                             // in case the model is still loading
      relabel(mainDims)
    },
    setForkLength(inches) {
      if (!box0 || !o.forkLengthIn) return
      if (forkPivot && forkMeshLen > 0) {
        // Mast truck: the forks stretch from the fork face by the change in length.
        const d = (inches - o.forkLengthIn) / 12
        forkPivot.scale.x = (forkMeshLen + d) / forkMeshLen
        const b = box0.clone(); b.min.x -= d; forkD = d
        drawDims(mainDims, b); buildRoute(); redraw(true); return
      }
      if (!part.fmid || fmidLen <= 0) return
      // Forks run toward -x: the straight run stretches (or shortens) and the tips and load wheels follow.
      const d = Math.max((inches - o.forkLengthIn) / 12, 0.05 - fmidLen)
      part.fmid.scale.x = (fmidLen + d) / fmidLen
      for (const n of ['ftip', 'lw']) if (part[n]) part[n].position.x = slideX0[n] - d
      const b = box0.clone(); b.min.x -= d; forkD = d
      drawDims(mainDims, b); buildRoute(); redraw(true)
    },
    setCompare,
    setAisle(a) {
      aisle = a; drawAisle()
      if (box0) recentre()                             // the whole aisle (and passing vehicle) in view
    },
    setTopper,
    setStation(on) {
      if (on === stationOn) return
      restWork(); stationOn = on; showStation()
      if (topper && !route) recentre()
    },
    setParts,
    runTopper: startWork,
    setTrain(t) {
      train = t; buildTrain(); showLoads()
      if (cmp && cmpBox && box0) cmpPark.z = Math.min(box0.min.z, t ? -t.widthFt / 2 : 0) - Math.max(1, (box0.max.z - box0.min.z) * 0.3, pad * 5) - cmpBox.max.z
      if (box0) { drawAisle(); settle() }
    },
    setRoute,
    playRoute(on, r) {
      if (r) rate = r
      if (on && runs.length && clock >= Math.max(...runs.map(x => x.route.sec))) clock = 0
      playing = on && runs.length > 0; driveTo(clock)
    },
    seekRoute(sec) { playing = false; driveTo(sec) },
    setSpin(on) { ctl.autoRotate = on },
    setPan(on) {
      ctl.mouseButtons.LEFT = on ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE
      ctl.mouseButtons.RIGHT = on ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN
      ctl.touches.ONE = on ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE
      if (on) stopSpin()
    },
    view(name) {
      camGoal.p.copy(viewPos(name)); camGoal.t.set(0, name === 'top' ? 0 : aimY, 0); camGoal.on = true; guide = false
      // A route from above: further back and aimed low, so it sits clear of the timeline bar.
      if (route && name === 'top') { camGoal.p.multiplyScalar(1.3); camGoal.p.z += reach * 0.14; camGoal.t.z += reach * 0.14 }
      zoomGoal = null; stopSpin()
    },
    fitView() { guide = false; recentre() },
    setInset(left, right) { inset = [left, right]; centreView() },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf); ro.disconnect(); themeWatch.disconnect(); ctl.dispose()
      host.removeEventListener('wheel', onWheel, { capture: true })
      dropTopper(); clearRoute(); release(scene)
      for (const set of dimSets) for (const d of set.labels) d.el.remove()
      for (const t of tags) t.el.remove()
      for (const m of markers) m.el.remove()
      for (const l of aisleLabels) l.el.remove()
      stripeTex.dispose(); pinMat.dispose(); rackMat.dispose(); standMat.dispose(); steel.dispose(); tyre.dispose(); shellMat.dispose(); pathMat.dispose(); lastMat.dispose(); wallMat.dispose()
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}
