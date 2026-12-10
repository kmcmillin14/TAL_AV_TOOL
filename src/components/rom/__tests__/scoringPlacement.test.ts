import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Each bucket's complexity tier and its configure card sit with the bucket it multiplies;
 *  the tier-override panel keeps the per-vehicle overrides, which are a different job. */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')
const QUOTE = read('src/components/rom/RomQuotation.tsx')
const DRIVERS = read('src/components/rom/RomPriceDrivers.tsx')

describe('complexity scoring sits with its figure', () => {
  it('the investment summary renders both axes', () => {
    expect(QUOTE).toContain('AxisTier')
    expect(QUOTE).toContain('ConfigureDialog')
    expect(QUOTE).toMatch(/'software'/)
    expect(QUOTE).toMatch(/'integration'/)
  })

  it('the override panel does not render scoring', () => {
    expect(DRIVERS).not.toContain('ComplexityAxis')
    expect(DRIVERS).not.toContain('PRICING_ASSUMPTIONS')
  })

  it('the override panel owns the overrides', () => {
    expect(DRIVERS).toContain('integrationTierOverride')
    expect(DRIVERS).toContain('softwareTierOverride')
  })
})
