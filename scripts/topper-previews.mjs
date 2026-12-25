// Dev tooling (not shipped): the small pictures beside each row of the 3D viewer's *Accessories*. Renders each
// vehicle with each of its toppers (and without one) from the models the viewer uses, to a .webp beside the .glb.
// A conveyor gets one red arrow per lane, its head at the end loads leave by (a head at each with `bothEnds`).
//
//   After adding or changing a topper or its vehicle's model:  NODE_PATH=$(npm root -g) node scripts/topper-previews.mjs
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const { chromium } = createRequire(import.meta.url)('playwright')
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const W = 132, H = 99

const DIR = resolve(ROOT, 'src/content/vehicles')
const shots = readdirSync(DIR).filter(f => f.endsWith('.json')).flatMap(f => {
  const m3 = JSON.parse(readFileSync(resolve(DIR, f), 'utf8')).display?.model3d
  return m3?.toppers ? [{ src: m3.src }, ...m3.toppers.map(t => ({ src: m3.src, top: t.src, spec: t }))] : []
})

const page = `<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script>
<script type="module">
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(${W * 4}, ${H * 4}, false)
// One flat arrow per lane, lying on the rollers.
function laneArrows(t) {
  const g = new THREE.Group(), end = t.side === '-x', dir = { '-z': [0, -1], '+z': [0, 1], '-x': [-1, 0] }[t.side], k = end ? 2 : 0
  const red = new THREE.MeshBasicMaterial({ color: '#eb0a1e', depthTest: false }), open = t.openingIn / 12
  for (const lane of new Set(t.loadsAtFt.map(l => l[k]))) {
    const loads = t.loadsAtFt.filter(l => l[k] === lane), at = loads.map(l => l[0] * dir[0] + l[2] * dir[1])
    // As long as the loads on it (one as deep as the opening is wide, or its own tote), at least an ML2's width.
    const deep = t.toteIn ? (end ? t.toteIn.lengthIn : t.toteIn.widthIn) / 12 : open * 0.9
    const L = Math.max(Math.max(...at) - Math.min(...at) + deep, 2), from = (Math.min(...at) + Math.max(...at) - L) / 2
    const w = Math.min(open * 0.38, L * 0.36), h = Math.min(w * 1.3, L * (t.bothEnds ? 0.3 : 0.45)), s = w * 0.42
    const half = [...(t.bothEnds ? [[0, 0], [h, w], [h, s]] : [[0, s]]), [L - h, s], [L - h, w], [L, 0]]
    const shape = new THREE.Shape([...half, ...half.toReversed().map(([x, y]) => [x, -y])].map(p => new THREE.Vector2(...p)))
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), red)
    m.rotation.y = Math.atan2(-dir[1], dir[0])
    m.position.set(end ? dir[0] * from : lane, loads[0][1] + 0.04, end ? lane : dir[1] * from); g.add(m)
  }
  return g
}
window.shoot = async ({ src, top, spec }) => {
  const scene = new THREE.Scene(), g = (await loader.loadAsync('/public' + src)).scene; scene.add(g)
  // The viewer's own light.
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa0a8, 1.6))
  for (const [i, at] of [[2.2, [-10, 18, 12]], [0.9, [12, 8, -10]]]) { const l = new THREE.DirectionalLight(0xffffff, i); l.position.set(...at); scene.add(l) }
  if (top) {
    const t = (await loader.loadAsync('/public' + top)).scene; g.add(t)
    // As in the viewer: a conveyor stands in place of a lift table, and a pin is red.
    if (spec.kind === 'conveyor') for (const n of ['deck', 'bellows']) g.getObjectByName(n)?.removeFromParent()
    t.getObjectByName('pin')?.traverse(m => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: '#eb0a1e', roughness: 0.5 }) })
  }
  scene.updateMatrixWorld(true)
  // Straight-line camera from the side loads leave on (as the viewer), framed on every point of the model so nothing is cut off.
  const cam = new THREE.OrthographicCamera(), v = new THREE.Vector3(), b = new THREE.Box3()
  cam.position.set(-14, 9, spec?.side === '-z' ? -14 : 14); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true)
  g.traverse(m => { if (m.isMesh) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse)) } })
  const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), h = Math.max(s.y, s.x * ${H / W}) / 2 * 1.04, w = h * ${W / H}
  Object.assign(cam, { left: c.x - w, right: c.x + w, top: c.y + h, bottom: c.y - h, near: -100, far: 100 }); cam.updateProjectionMatrix()
  if (spec?.kind === 'conveyor') scene.add(laneArrows(spec))
  r.render(scene, cam)
  return r.domElement.toDataURL('image/png').split(',')[1]
}
window.ready = true
</script>`

const TYPES = { js: 'text/javascript', glb: 'model/gltf-binary' }
const server = createServer((q, s) => {
  if (q.url === '/') return s.setHeader('Content-Type', 'text/html').end(page)
  try { s.setHeader('Content-Type', TYPES[q.url.split('.').pop()] ?? 'text/plain').end(readFileSync(resolve(ROOT, '.' + q.url))) } catch { s.writeHead(404).end() }
}).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] })
const tab = await browser.newPage()
await tab.goto(`http://127.0.0.1:${server.address().port}/`); await tab.waitForFunction(() => window.ready)
for (const shot of shots) {
  const out = (shot.top ?? shot.src).replace(/\.glb$/, '.webp')
  await sharp(Buffer.from(await tab.evaluate(s => window.shoot(s), shot), 'base64')).resize(W, H).webp({ quality: 88 }).toFile(resolve(ROOT, 'public' + out))
  console.log(out)
}
await browser.close(); server.close()
