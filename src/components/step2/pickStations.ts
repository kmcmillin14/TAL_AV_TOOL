import * as THREE from 'three'

/** What a lift-table vehicle picks a pallet from: it drives in between two side frames, under the pallet, and its lift
 *  table raises the pallet clear. Both are drawn to fit the load; neither is a product's dimensions.
 *
 *  Frame: origin on the floor under the pallet's middle, x across, entry from +z. */
type Station = {
  /** What the pallet rests on: its underside at rest. */
  restFt: number
  /** Half the pallet's width, and half the gap the vehicle needs between the frames. */
  loadHalfFt: number; gapHalfFt: number
  loadLenFt: number
  /** Where the pick point starts (entry side) and ends. */
  frontFt: number; backFt: number
}
export type PickFrom = 'stand' | 'chain'
export const pickStation = (from: PickFrom, s: Station, paint: THREE.Material) => (from === 'stand' ? palletStand : dragChain)(s, paint)

/** Plain stand (owner's picture, 2026-12-22). One frame each side: floor plate, four uprights, a panel between them,
 *  a ledge and its outer lip. */
function palletStand({ restFt: y, loadHalfFt, gapHalfFt, loadLenFt: len }: Station, paint: THREE.Material) {
  const g = new THREE.Group()
  const bar = (sx: number, sy: number, sz: number, x: number, h: number, z: number) => {
    const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), paint); q.position.set(x, h, z)
    q.castShadow = q.receiveShadow = true; g.add(q)
  }
  const inner = Math.max(gapHalfFt, loadHalfFt - 0.15), post = Math.max(0.2, loadHalfFt + 0.04 - inner)
  for (const e of [-1, 1]) {
    const x = e * (inner + post / 2)
    bar(post + 0.12, 0.04, len + 0.1, e * (inner + post / 2 + 0.06), 0.02, 0)
    for (const f of [-0.5, -1 / 6, 1 / 6, 0.5]) bar(post, y - 0.04, 0.3, x, y / 2, f * (len - 0.3))
    bar(0.06, y * 0.4, len - 0.3, x, y * 0.52, 0)
    bar(post, 0.04, len + 0.1, x, y - 0.02, 0); bar(0.04, 0.12, len + 0.1, e * (inner + post + 0.02), y + 0.04, 0)
  }
  return g
}

/** Drag chain station (owner's picture, 2026-12-25): short rollers along the inside of each frame, a post at each front
 *  corner, the drive shaft and motor at the back. */
function dragChain(s: Station, paint: THREE.Material) {
  const g = new THREE.Group()
  const steel = new THREE.MeshStandardMaterial({ color: 0xd3d7dc, roughness: 0.35, metalness: 0.35 })
  const motor = new THREE.MeshStandardMaterial({ color: 0x3a2326, roughness: 0.6 })
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m)
  }
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, mat = paint) => add(new THREE.BoxGeometry(sx, sy, sz), mat, x, y, z)
  const rod = (r: number, len: number, axis: 'x' | 'y' | 'z', x: number, y: number, z: number, mat: THREE.Material = steel) => {
    const c = new THREE.CylinderGeometry(r, r, len, 20)
    add(axis === 'x' ? c.rotateZ(Math.PI / 2) : axis === 'z' ? c.rotateX(Math.PI / 2) : c, mat, x, y, z)
  }

  const y = s.restFt, r = 0.065, postD = 0.34
  // Rollers reach under the pallet's edge; the housings stand just outside the pallet.
  const tip = Math.max(s.gapHalfFt, s.loadHalfFt - 0.32), face = Math.max(s.loadHalfFt + 0.08, tip + 0.3)
  const beamW = 0.42, top = y + 0.2, low = y - 0.26, z1 = s.frontFt - postD - 0.04, z0 = s.backFt - 0.25, len = z1 - z0, mid = (z0 + z1) / 2
  // A gusset: upright against the frame, sloping down to the floor plate's outer edge.
  const gusset = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.62, 0), new THREE.Vector2(0.62, 0.06), new THREE.Vector2(0, low - 0.06)])

  for (const e of [-1, 1]) {
    const x = e * (face + beamW / 2)
    box(beamW, top - low, len, x, (top + low) / 2, mid)                                // housing
    const n = Math.max(6, Math.round((len - 0.4) / 0.33))
    for (let i = 0; i < n; i++) {
      const z = z0 + 0.2 + ((len - 0.4) * i) / (n - 1)
      rod(r, face - tip + 0.04, 'x', e * (tip + (face - tip) / 2 + 0.02), y - r, z)
    }
    box(0.1, low - 0.1, len, e * (face + 0.1), (low - 0.1) / 2 + 0.03, mid)            // panel under it, a gap above
    for (const f of [0.14, 0.5, 0.86]) rod(0.07, 0.14, 'y', x, low - 0.05, z0 + len * f, paint)
    box(0.86, 0.05, len + 0.1, e * (face + 0.46), 0.025, mid)                          // floor plate
    for (const f of [0.02, 0.5, 0.98]) {
      const geo = new THREE.ExtrudeGeometry(gusset, { depth: 0.05, bevelEnabled: false })
      if (e < 0) geo.rotateY(Math.PI)
      add(geo, paint, e * (face + 0.15), 0.05, z0 + len * f - e * 0.025)
    }
    // Front post on its own foot, with a pad pointing in below the pallet.
    const zp = s.frontFt - postD / 2, xp = e * (face + 0.17)
    box(0.34, top + 0.04, postD, xp, (top + 0.04) / 2, zp); box(0.6, 0.05, 0.6, xp, 0.025, zp - 0.1)
    box(face + 0.06 - tip, 0.08, 0.24, e * (tip + (face + 0.06 - tip) / 2), y - 0.09, zp)
  }

  // Across the back: the shaft that drives both sides and the beam below it; motor and switch on one corner.
  rod(0.035, 2 * face + 0.1, 'x', 0, y + 0.05, z0 + 0.12)
  box(2 * face + 0.2, low * 0.62, 0.08, 0, low * 0.5, z0 - 0.02)
  const xm = -(face + beamW + 0.2), zm = z0 + 0.35
  box(0.3, 0.34, 0.34, xm, y, zm, motor); rod(0.16, 0.5, 'z', xm, y + 0.02, zm - 0.42, motor); box(0.16, 0.12, 0.2, xm, y + 0.22, zm - 0.4, motor)
  rod(0.018, 0.62, 'y', -(face + 0.2), top + 0.31, z0 + 0.5); box(0.1, 0.12, 0.07, -(face + 0.2), top + 0.66, z0 + 0.5)
  return g
}
