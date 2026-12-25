import { existsSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { loadVehicleLibrary } from '../vehicleLibrary'

describe('3D toppers', () => {
  it('each has its model on disk, its own id, and a size and lanes that agree with the vehicle', async () => {
    const fitted = (await loadVehicleLibrary()).flatMap(v => (v.display.model3d?.toppers ?? []).map(t => ({ v, t })))
    expect(fitted.length).toBeGreaterThan(0)
    expect(new Set(fitted.map(({ v, t }) => `${v.id}/${t.id}`)).size).toBe(fitted.length)
    for (const { v, t } of fitted) {
      for (const src of t.kind === 'pin' ? [t.src, t.cartSrc] : [t.src]) expect(existsSync(`public${src}`), src).toBe(true)
      // The pictures beside the Accessories rows: scripts/topper-previews.mjs
      for (const src of [v.display.model3d!.src, t.src]) expect(existsSync(`public${src.replace(/\.glb$/, '.webp')}`), `picture of ${src}`).toBe(true)
      if (t.kind !== 'conveyor') continue
      expect(t.sizeFt.width).toBeGreaterThanOrEqual(v.calc.widthFt)
      expect(t.sizeFt.height).toBeGreaterThan(t.loadsAtFt[0][1])
      const end = t.side === '-x'
      if (t.toteIn) expect(end ? t.toteIn.widthIn : t.toteIn.lengthIn).toBeLessThanOrEqual(t.openingIn)
      // Side lanes far enough apart that their floor conveyors don't overlap; loads in a line that they don't touch.
      const xs = [...new Set(t.loadsAtFt.map(l => l[0]))].sort((a, b) => a - b)
      for (let i = 1; i < xs.length; i++) expect((xs[i] - xs[i - 1]) * 12).toBeGreaterThan(end ? t.toteIn!.lengthIn : t.openingIn)
      if (end) continue
      for (const x of xs) {
        const zs = t.loadsAtFt.filter(l => l[0] === x).map(l => l[2]).sort((a, b) => a - b)
        for (let i = 1; i < zs.length; i++) expect((zs[i] - zs[i - 1]) * 12).toBeGreaterThan(t.toteIn!.widthIn)
      }
    }
  })
})

describe('3D parts', () => {
  it('each has its own id and a place on the vehicle', async () => {
    for (const v of await loadVehicleLibrary()) {
      const parts = v.display.model3d?.parts ?? [], { lengthFt, widthFt } = v.calc
      expect(new Set(parts.map(p => p.id)).size, v.id).toBe(parts.length)
      for (const p of parts) for (const [x, y, z] of p.atFt) {
        expect(Math.abs(x), `${v.id} ${p.id}`).toBeLessThan(lengthFt! + 0.5)
        expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(8)
        expect(Math.abs(z)).toBeLessThan(widthFt / 2 + 0.2)
      }
    }
  })
})

describe('what the browser downloads', () => {
  it('3D models carry no leftover conversion data, and photos are sized for the card', async () => {
    for (const v of await loadVehicleLibrary()) {
      expect(statSync(`public${v.display.heroImage}`).size, v.id).toBeLessThan(250_000)
      if (!v.display.model3d) continue
      const glb = readFileSync(`public${v.display.model3d.src}`)
      expect(glb.readUInt32LE(12), `${v.id}: JSON in the model`).toBeLessThan(100_000)
    }
  })
})
