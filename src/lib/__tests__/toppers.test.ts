import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { loadVehicleLibrary } from '../vehicleLibrary'

describe('3D toppers', () => {
  it('each has its model on disk, its own id, and a size and lanes that agree with the vehicle', async () => {
    const fitted = (await loadVehicleLibrary()).flatMap(v => (v.display.model3d?.toppers ?? []).map(t => ({ v, t })))
    expect(fitted.length).toBeGreaterThan(0)
    expect(new Set(fitted.map(({ v, t }) => `${v.id}/${t.id}`)).size).toBe(fitted.length)
    for (const { v, t } of fitted) {
      for (const src of t.kind === 'pin' ? [t.src, t.cartSrc] : [t.src]) expect(existsSync(`public${src}`), src).toBe(true)
      if (t.kind !== 'conveyor') continue
      expect(t.sizeFt.width).toBeGreaterThanOrEqual(v.calc.widthFt)
      expect(t.sizeFt.height).toBeGreaterThan(t.loadsAtFt[0][1])
      if (t.toteIn) expect(t.toteIn.lengthIn).toBeLessThanOrEqual(t.openingIn)
      // Lanes far enough apart that their floor conveyors don't overlap.
      const xs = t.loadsAtFt.map(l => l[0]).sort((a, b) => a - b)
      for (let i = 1; i < xs.length; i++) expect((xs[i] - xs[i - 1]) * 12).toBeGreaterThan(t.openingIn)
    }
  })
})
