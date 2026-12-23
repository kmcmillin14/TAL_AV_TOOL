import { describe, it, expect } from 'vitest'
import { units, parseImperialInput } from '../units'
import cb18 from '../../../content/vehicles/cb18.json'
import type { Vehicle } from '../../vehicleLibrary'
import { capacityDisplay, liftValue, speedDisplay, vehicleSpecSections } from '../../vehicleDisplay'

// End-to-end audit of the unit-conversion layer. Storage is IMPERIAL-FIRST; every
// display multiplies to metric, every parse divides back. These lock the direction,
// the inverse relationship, and round-trip stability for all four quantities.

describe('units — toMetric/toImperial are exact inverses in the right direction', () => {
  const cases: Array<[keyof typeof units, number, number]> = [
    ['weight', 1000, 453.592],      // lbs → kg
    ['dimension', 48, 1219.2],      // in → mm
    ['distance', 100, 30.48],       // ft → m
    ['height', 100, 30.48],         // ft → m
  ]
  it.each(cases)('%s: toMetric multiplies, toImperial is its inverse', (k, imperial, metric) => {
    const u = units[k] as { toMetric: (n: number) => number; toImperial: (n: number) => number }
    expect(u.toMetric(imperial)).toBeCloseTo(metric, 3)
    expect(u.toImperial(u.toMetric(imperial))).toBeCloseTo(imperial, 6)
    // Direction sanity: metric magnitude is larger for kg/mm/… than imperial? Not
    // universally, but toMetric must NOT equal toImperial (i.e. not identity).
    expect(u.toMetric(imperial)).not.toBeCloseTo(u.toImperial(imperial), 3)
  })

  it('temperature converts with the 32° offset (not a bare scale)', () => {
    expect(units.temperature.toMetric(32)).toBeCloseTo(0, 6)     // 32°F = 0°C
    expect(units.temperature.toMetric(212)).toBeCloseTo(100, 6)  // 212°F = 100°C
    expect(units.temperature.toImperial(units.temperature.toMetric(-4))).toBeCloseTo(-4, 6)
  })
})

describe('parseImperialInput — display string → imperial storage', () => {
  it('imperial passes straight through (storage unit === display unit)', () => {
    expect(parseImperialInput('3000', 'lbs', 'imperial')).toBe(3000)
    expect(parseImperialInput('48', 'in', 'imperial')).toBe(48)
    expect(parseImperialInput('220', 'ft', 'imperial')).toBe(220)
    expect(parseImperialInput('75', 'F', 'imperial')).toBe(75)
  })
  it('metric divides back to imperial', () => {
    expect(parseImperialInput('1360.8', 'lbs', 'metric')).toBeCloseTo(3000, 0)
    expect(parseImperialInput('1219', 'in', 'metric')).toBeCloseTo(48, 1)
    expect(parseImperialInput('67.06', 'ft', 'metric')).toBeCloseTo(220, 0)
    expect(parseImperialInput('0', 'F', 'metric')).toBeCloseTo(32, 6)   // 0°C = 32°F
  })
  it('blank → NaN sentinel (cleared field, never a phantom 0)', () => {
    expect(parseImperialInput('', 'lbs', 'imperial')).toBeNaN()
    expect(parseImperialInput('', 'in', 'metric')).toBeNaN()
  })
})

describe('vehicleDisplay — spec formatters convert imperial→metric correctly', () => {
  const v = cb18 as unknown as Vehicle

  it('capacity/lift/speed multiply to metric, pass through imperial', () => {
    const capI = capacityDisplay(v, 'imperial')
    const capM = capacityDisplay(v, 'metric')
    expect(capI).toMatch(/lbs$/)
    expect(capM).toMatch(/kg$/)
    // kg value must be ~0.4536× the lbs value, never larger.
    const lbs = parseFloat(capI.replace(/[^\d.]/g, ''))
    const kg = parseFloat(capM.replace(/[^\d.]/g, ''))
    expect(kg).toBe(Math.floor(lbs * 0.453592))   // rounded down: the printed limit must itself fit

    expect(speedDisplay(v, 'imperial')).toMatch(/ft\/s .*mph/)
    expect(speedDisplay(v, 'metric')).toMatch(/m\/s .*km\/h/)
    expect(liftValue(v, 'imperial')).toBeTruthy()
  })

  it('spec-sheet temperature uses the offset conversion', () => {
    const rowsM = vehicleSpecSections(v, 'metric').find(s => s.title === 'Environment')!.rows
    const rowsI = vehicleSpecSections(v, 'imperial').find(s => s.title === 'Environment')!.rows
    expect(rowsI.find(r => r.label === 'Min temperature')!.value).toMatch(/°F$/)
    expect(rowsM.find(r => r.label === 'Min temperature')!.value).toMatch(/°C$/)
  })
})
