/**
 * Imperative three.js scene behind *View in 3D* (`Vehicle3DViewer`). Loaded with a dynamic import
 * so three.js and the model download only when the viewer opens.
 *
 * Model frame (see `Model3d`): feet, Y up, fork face at x = 0, body toward +x. Root nodes `body`,
 * `car` (carriage + forks), `st2`, `st3` (inner mast stages). The carriage rises alone through
 * free-lift; above it `st3` extends by the excess and `st2` by half of it.
 *
 * Renders on demand: a frame is drawn only while something moves (lift, camera, turntable).
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

export type ViewName = 'iso' | 'side' | 'front' | 'rear' | 'top'

export interface SceneOptions {
  src: string
  maxLiftFt: number
  freeLiftFt: number
  /** Dimension labels (already formatted in the user's units). */
  dims: { length?: string; width?: string; height?: string; forks?: string }
  /** Fork height, reported when it crosses a whole inch. */
  onLift: (inches: number) => void
  onSpin: (on: boolean) => void
  /** `canLift`: the model has a carriage and the vehicle a lift height. */
  onReady: (canLift: boolean) => void
  onError: (message: string) => void
  /** Download progress, 0–1 (only when the server sends a length). */
  onProgress: (fraction: number) => void
}

export interface SceneApi {
  setLift: (ft: number) => void
  runCycle: () => void
  setPallet: (on: boolean) => void
  setDims: (on: boolean) => void
  setSpin: (on: boolean) => void
  view: (name: ViewName) => void
  dispose: () => void
}

const LIFT_FPS = 1.6                                   // animated lift speed (ft/s, display only)
const VIEWS: Record<ViewName, [number[], number[]]> = {
  iso: [[-14, 9, 14], [0, 3, 0]], side: [[0, 4, 20], [0, 3, 0]], front: [[-20, 5, 0.01], [0, 3, 0]],
  rear: [[20, 6, 0.01], [0, 3, 0]], top: [[0, 26, 0.01], [0, 0, 0]],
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
  camera.position.set(...(VIEWS.iso[0] as [number, number, number]))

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

  // ---- truck ----
  const truck = new THREE.Group(); scene.add(truck)
  const part: Record<string, THREE.Object3D> = {}
  const loadG = new THREE.Group()
  const pallet = new THREE.Mesh(new THREE.BoxGeometry(4, 0.45, 40 / 12), new THREE.MeshStandardMaterial({ color: 0xb08850, roughness: 0.9 }))
  pallet.position.y = 0.225
  const box = new THREE.Mesh(new THREE.BoxGeometry(3.85, 3.5, 3.15), new THREE.MeshStandardMaterial({ color: 0xc9a26b, roughness: 0.85 }))
  box.position.y = 0.45 + 1.75
  for (const m of [pallet, box]) { m.castShadow = true; m.receiveShadow = true; loadG.add(m) }
  loadG.position.set(-2.1, 0.17, 0)

  const dimG = new THREE.Group(); dimG.visible = false; truck.add(dimG)
  const dimLine = new THREE.LineBasicMaterial({ color: accent })
  const dimEnd = new THREE.MeshBasicMaterial({ color: accent })
  const dimEndGeo = new THREE.SphereGeometry(0.06, 8, 6)
  const dimLabels: { el: HTMLDivElement; p: THREE.Vector3 }[] = []
  function dim(a: number[], b: number[], text: string, sub: string) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b)
    dimG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([va, vb]), dimLine))
    for (const p of [va, vb]) { const t = new THREE.Mesh(dimEndGeo, dimEnd); t.position.copy(p); dimG.add(t) }
    const el = document.createElement('div'); el.className = 'v3d-dim'; el.hidden = true
    const b1 = document.createElement('b'); b1.textContent = text
    const s1 = document.createElement('span'); s1.textContent = sub
    el.append(b1, ' ', s1); host.appendChild(el)
    dimLabels.push({ el, p: va.clone().add(vb).multiplyScalar(0.5) })
  }

  let lift = 0, goal = 0, then: number | null = null, liftIn = -1, disposed = false
  function applyLift(ft: number) {
    lift = ft
    const ext = Math.max(0, ft - o.freeLiftFt)
    if (part.car) part.car.position.y = ft
    if (part.st3) part.st3.position.y = ext
    if (part.st2) part.st2.position.y = ext / 2
    redraw(true)
    const inches = Math.round(ft * 12)
    if (inches !== liftIn) { liftIn = inches; o.onLift(inches) }
  }

  // The model is meshopt-compressed (EXT_meshopt_compression); the decoder is inlined WASM, no fetch.
  const onModel = (gltf: { scene: THREE.Group }) => {
    if (disposed) return
    for (const node of [...gltf.scene.children]) {
      node.traverse(m => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true } })
      part[node.name] = node; truck.add(node)
    }
    // Centre the truck (forks + body) on the turntable; draw dimensions on its measured extents.
    const b = new THREE.Box3().setFromObject(truck)
    truck.position.x = -(b.max.x + b.min.x) / 2
    const zw = Math.max(Math.abs(b.min.z), Math.abs(b.max.z))
    const { length, forks, width, height } = o.dims
    if (length) dim([0, 0.05, zw + 0.8], [b.max.x, 0.05, zw + 0.8], length, 'to fork face')
    if (forks && b.min.x < -0.5) dim([b.min.x, 0.05, zw + 0.8], [0, 0.05, zw + 0.8], forks, 'forks')
    if (width) dim([b.max.x + 0.6, 0.05, -zw], [b.max.x + 0.6, 0.05, zw], width, 'overall width')
    if (height) dim([1, 0, -zw - 0.8], [1, b.max.y, -zw - 0.8], height, 'mast lowered')
    ;(part.car ?? truck).add(loadG)
    applyLift(0)
    o.onReady(!!part.car && o.maxLiftFt > 0)
  }
  const fail = () => o.onError('The 3D model could not be loaded.')
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(o.src,
    // The loader calls this from a promise, so a throw here would be lost: say so on screen instead.
    gltf => { try { onModel(gltf) } catch { fail() } },
    e => { if (e.lengthComputable && e.total > 0) o.onProgress(e.loaded / e.total) },
    fail)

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
    for (const d of dimLabels) {
      tmp.copy(d.p); truck.localToWorld(tmp); tmp.project(camera)
      const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1
      d.el.hidden = !vis
      if (vis) d.el.style.transform = `translate(${(tmp.x + 1) / 2 * w}px,${(1 - tmp.y) / 2 * h}px) translate(-50%,-50%)`
    }
  }

  let last = performance.now(), raf = 0
  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now
    if (Math.abs(goal - lift) > 1e-3) applyLift(lift + Math.sign(goal - lift) * Math.min(Math.abs(goal - lift), dt * LIFT_FPS))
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
      if (dimG.visible) placeLabels()
    }
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  return {
    setLift(ft) { then = null; goal = THREE.MathUtils.clamp(ft, 0, o.maxLiftFt); stopSpin() },
    runCycle() { goal = o.maxLiftFt; then = 0 },
    setPallet(on) { loadG.visible = on; redraw(true) },
    setDims(on) {
      dimG.visible = on; redraw()
      if (!on) for (const d of dimLabels) d.el.hidden = true
    },
    setSpin(on) { ctl.autoRotate = on },
    view(name) {
      const [p, t] = VIEWS[name]
      camGoal.p.set(p[0], p[1], p[2]); camGoal.t.set(t[0], t[1], t[2]); camGoal.on = true; zoomGoal = null; stopSpin()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose()
      host.removeEventListener('wheel', onWheel, { capture: true })
      scene.traverse(obj => {
        const m = obj as THREE.Mesh
        m.geometry?.dispose()
        for (const mat of ([] as THREE.Material[]).concat(m.material ?? [])) mat.dispose()
      })
      for (const d of dimLabels) d.el.remove()
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}
