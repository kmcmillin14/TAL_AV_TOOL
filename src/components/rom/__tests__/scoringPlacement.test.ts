import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Each bucket's complexity tier and its question pop-up sit with the bucket it multiplies;
 *  the tier control sets the fleet-wide priced tier, which is a different job from scoring. */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')
const QUOTE = read('src/components/rom/RomQuotation.tsx')
const CONTROL = read('src/components/rom/TierControl.tsx')

describe('complexity scoring sits with its figure', () => {
  it('the investment summary renders both axes', () => {
    expect(QUOTE).toContain('AxisTier')
    expect(QUOTE).toContain('ConfigureDialog')
    expect(QUOTE).toMatch(/'software'/)
    expect(QUOTE).toMatch(/'integration'/)
  })

  it('the tier control does not render scoring', () => {
    expect(CONTROL).not.toContain('ComplexityAxis')
    expect(CONTROL).not.toContain('PRICING_ASSUMPTIONS')
  })

  it('the tier control sits in the pop-up header, one per axis (not per vehicle)', () => {
    expect(QUOTE).toContain('corner={tierControl(axis)}')
    expect(CONTROL).not.toContain('vehicleId')
  })
})
