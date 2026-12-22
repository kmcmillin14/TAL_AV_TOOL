import { describe, it, expect } from 'vitest'
import { qualifyVehicle } from '../trafficLight'
import type { ApplicationRequirements } from '../types'
import type { Vehicle } from '../../lib/vehicleLibrary'

// Minimal vehicle fixture — pallet forklift, conservative specs.
const fixtureVehicle = (overrides: Partial<Vehicle> = {}): Vehicle => ({
  id: 'fx',
  name: 'Fixture Vehicle',
  display: {
    manufacturer: 'TestCo',
    partnership: 'TAL Integrated',
    tOne: false,
    fleetSoftware: 'Test FM',
    heroImage: '/test.png',
    typicalLoad: 'Standard Pallet',
    category: 'Test',
  },
  transferMethods: [
    { method: 'Fork', loadTimeSec: 5, unloadTimeSec: 5 },
  ],
  payloadTypes: ['Standard Pallet'],
  calc: {
    maxWeightLbs: 4000,
    widthFt: 4,
    liftClass: 'forklift',
    maxLiftHeightFt: 15,
    maxLoadLengthIn: 48,
    maxLoadWidthIn: 48,
    maxLoadHeightIn: 60,
    speedLoadedFps: 8,
    ratedAh: 200,
    voltageV: 48,
    runTimeHr: 5.3,
    msrp: 125000,
  },
  specs: {
    tempMinF: 14,
    tempMaxF: 113,
    outdoorCapable: false,
    freezerCapable: false,
    maxRampGrade: 10,
    certifications: ['ISO 3691-4', 'ANSI B56.5'],
  },
  ...overrides,
})

// Minimal application requirements — nothing set; everything should skip.
const emptyApp: ApplicationRequirements = {
  maxLoadWeightLbs: 0,
  typicalUnitType: '',
  transferMethod: '',
  deliveryPattern: '',
  minAisleWidthFt: 0,
}

// Every HARD gate answered (and passing for the fixture vehicle): weight, dims,
// payload, transfer method, lift (explicit floor), outdoor (Indoor), temperature
// (Ambient). GREEN is only reachable from a fully answered qualification.
const completeApp: ApplicationRequirements = {
  ...emptyApp,
  maxLoadWeightLbs: 1000,
  typicalUnitType: 'Standard Pallet',
  transferMethod: 'Fork',
  loadLengthIn: 40, loadWidthIn: 40, loadHeightIn: 40,
  liftTypeNeeded: 'floor',
  outdoorRequired: false,
  temperatureEnvironment: 'ambient',
  networkReady: true,
}

describe('qualifyVehicle — status logic', () => {
  it('returns INCOMPLETE when no requirements are set (hard gates unanswered)', () => {
    const result = qualifyVehicle(fixtureVehicle(), emptyApp)
    expect(result.status).toBe('INCOMPLETE')
    expect(result.hardGates.every(g => g.skipped)).toBe(true)
    // The two blanks that count as a review (owner, 2026-12-22); every other soft gate skips.
    expect(result.softPreferences.filter(g => !g.skipped).map(g => [g.gateId, g.unanswered])).toEqual([['load_size', true], ['network', true]])
  })

  it('returns INCOMPLETE while any hard gate is unanswered, even if answered ones pass', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...emptyApp, maxLoadWeightLbs: 1000 },
    )
    expect(result.status).toBe('INCOMPLETE')
    const weight = result.hardGates.find(g => g.gateId === 'weight')!
    expect(weight.skipped).toBe(false)
    expect(weight.passed).toBe(true)
  })

  it('returns GREEN when every hard gate is answered and passes', () => {
    const result = qualifyVehicle(fixtureVehicle(), completeApp)
    expect(result.status).toBe('GREEN')
    expect(result.hardGates.every(g => !g.skipped)).toBe(true)
  })

  it('returns RED when any hard gate fails — RED beats INCOMPLETE', () => {
    const result = qualifyVehicle(
      fixtureVehicle({ calc: { ...fixtureVehicle().calc, maxWeightLbs: 1000 } }),
      { ...emptyApp, maxLoadWeightLbs: 5000 },
    )
    expect(result.status).toBe('RED')
  })

  it('returns YELLOW when soft pref (certs) fails and every hard gate is answered', () => {
    const result = qualifyVehicle(
      fixtureVehicle({ specs: { ...fixtureVehicle().specs, certifications: [] } }),
      { ...completeApp, certifications: ['ISO 3691-4'] },
    )
    expect(result.status).toBe('YELLOW')
    const certs = result.softPreferences.find(g => g.gateId === 'certifications')!
    expect(certs.passed).toBe(false)
    expect(certs.skipped).toBe(false)
  })

  it('returns GREEN when all hards pass and all required certs are listed', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...completeApp, certifications: ['ISO 3691-4'] },
    )
    expect(result.status).toBe('GREEN')
  })

  it('skipped SOFT gates never block GREEN (ramp/certs unanswered)', () => {
    const result = qualifyVehicle(fixtureVehicle(), completeApp)
    expect(result.status).toBe('GREEN')
    expect(result.softPreferences.some(g => g.skipped)).toBe(true)
  })
})

describe('qualifyVehicle — per-gate v2 schema', () => {
  it('every gate has gateId, severity, skipped, reason', () => {
    const result = qualifyVehicle(fixtureVehicle(), emptyApp)
    for (const gate of [...result.hardGates, ...result.softPreferences]) {
      expect(gate.gateId).toBeTruthy()
      expect(['hard', 'soft']).toContain(gate.severity)
      expect(typeof gate.skipped).toBe('boolean')
      expect(gate.reason).toBeTruthy()
    }
  })

  it('weight gate carries delta, unit, and numeric values when active', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...emptyApp, maxLoadWeightLbs: 3000 },
    )
    const weight = result.hardGates.find(g => g.gateId === 'weight')!
    expect(weight.unit).toBe('lbs')
    expect(weight.vehicleNumeric).toBe(4000)
    expect(weight.requiredNumeric).toBe(3000)
    expect(weight.delta).toBe(1000)
  })

  it('failed weight gate reports the shortfall in the reason', () => {
    const result = qualifyVehicle(
      fixtureVehicle({ calc: { ...fixtureVehicle().calc, maxWeightLbs: 500 } }),
      { ...emptyApp, maxLoadWeightLbs: 2000 },
    )
    const weight = result.hardGates.find(g => g.gateId === 'weight')!
    expect(weight.passed).toBe(false)
    expect(weight.reason).toContain('1,500 lbs short')
  })

  it('passed weight gate reports the headroom in the reason', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...emptyApp, maxLoadWeightLbs: 1000 },
    )
    const weight = result.hardGates.find(g => g.gateId === 'weight')!
    expect(weight.passed).toBe(true)
    expect(weight.reason).toContain('3,000 lbs headroom')
  })
})

describe('qualifyVehicle — lift / transfer gate (lift class)', () => {
  it('skips when pick and drop are both at floor (no above-floor transfer)', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...emptyApp, pickHeightFt: 0, dropHeightFt: 0 },
    )
    const lift = result.hardGates.find(g => g.gateId === 'lift_height')!
    expect(lift.skipped).toBe(true)
  })

  it('forklift passes a floor→height lift within its reach', () => {
    const result = qualifyVehicle(
      fixtureVehicle(), // forklift, reach 15
      { ...emptyApp, pickHeightFt: 0, dropHeightFt: 10 },
    )
    const lift = result.hardGates.find(g => g.gateId === 'lift_height')!
    expect(lift.skipped).toBe(false)
    expect(lift.passed).toBe(true)
  })

  it('forklift fails when the drop exceeds its reach', () => {
    const result = qualifyVehicle(
      fixtureVehicle({ calc: { ...fixtureVehicle().calc, maxLiftHeightFt: 5 } }),
      { ...emptyApp, pickHeightFt: 0, dropHeightFt: 12 },
    )
    expect(result.status).toBe('RED')
    expect(result.hardGates.find(g => g.gateId === 'lift_height')!.passed).toBe(false)
  })

  it('lift table passes a matched-height transfer but fails an elevation change', () => {
    const liftTable = fixtureVehicle({ calc: { ...fixtureVehicle().calc, liftClass: 'lift_table', maxLiftHeightFt: null } })
    const matched = qualifyVehicle(liftTable, { ...emptyApp, pickHeightFt: 2.5, dropHeightFt: 2.5 })
    expect(matched.hardGates.find(g => g.gateId === 'lift_height')!.passed).toBe(true)
    const changed = qualifyVehicle(liftTable, { ...emptyApp, pickHeightFt: 0, dropHeightFt: 5 })
    expect(changed.hardGates.find(g => g.gateId === 'lift_height')!.passed).toBe(false)
  })

  it('floor-to-floor fails any above-floor transfer', () => {
    const tugger = fixtureVehicle({ calc: { ...fixtureVehicle().calc, liftClass: 'floor', maxLiftHeightFt: null } })
    const result = qualifyVehicle(tugger, { ...emptyApp, pickHeightFt: 0, dropHeightFt: 4 })
    expect(result.hardGates.find(g => g.gateId === 'lift_height')!.passed).toBe(false)
  })

  it('falls back to legacy maxLiftHeightFt when pick/drop are unset', () => {
    const result = qualifyVehicle(
      fixtureVehicle(), // forklift reach 15
      { ...emptyApp, maxLiftHeightFt: 10 },
    )
    const lift = result.hardGates.find(g => g.gateId === 'lift_height')!
    expect(lift.skipped).toBe(false)
    expect(lift.passed).toBe(true)
  })
})

describe('qualifyVehicle — transfer method gate', () => {
  it('passes when vehicle supports the requested method', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...emptyApp, transferMethod: 'Fork' },
    )
    const tm = result.hardGates.find(g => g.gateId === 'transfer_method')!
    expect(tm.passed).toBe(true)
  })

  it('fails when vehicle does not support the requested method', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...emptyApp, transferMethod: 'Conveyor Interface' },
    )
    expect(result.status).toBe('RED')
    const tm = result.hardGates.find(g => g.gateId === 'transfer_method')!
    expect(tm.passed).toBe(false)
  })

  it('matches case-insensitively', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...emptyApp, transferMethod: 'fork' },
    )
    const tm = result.hardGates.find(g => g.gateId === 'transfer_method')!
    expect(tm.passed).toBe(true)
  })
})

describe('qualifyVehicle — temperature is ONE gate (it reads the site temperatures too)', () => {
  it('a site temperature outside the rating rules the vehicle out; inside, it does not', () => {
    const result = qualifyVehicle(
      fixtureVehicle(), // rated 14…113°F
      { ...emptyApp, tempMinF: -10, tempMaxF: 100 },
    )
    const all = [...result.hardGates, ...result.softPreferences]
    expect(all.find(g => g.gateId === 'temp_min')).toBeUndefined()
    expect(all.find(g => g.gateId === 'temp_max')).toBeUndefined()
    expect(all.find(g => g.gateId === 'temperature_env')).toBeTruthy()
    expect(result.status).toBe('RED')
    expect(qualifyVehicle(fixtureVehicle(), { ...completeApp, tempMinF: 14, tempMaxF: 113 }).status).toBe('GREEN')
    expect(qualifyVehicle(fixtureVehicle(), { ...completeApp, tempMaxF: 114 }).status).toBe('RED')
  })
})

describe('qualifyVehicle — ramp grade gate', () => {
  it('skips ramp when no ramp grade specified', () => {
    const result = qualifyVehicle(fixtureVehicle(), emptyApp)
    const ramp = result.softPreferences.find(g => g.gateId === 'ramp')!
    expect(ramp.skipped).toBe(true)
  })

  it('within the rating → pass; slope not given → YELLOW; over the rating → RED', () => {
    const at = (o: Partial<ApplicationRequirements>) => qualifyVehicle(
      fixtureVehicle({ specs: { ...fixtureVehicle().specs, maxRampGrade: 3 } }), { ...completeApp, rampRequired: true, ...o }).status
    expect(at({ maxRampGrade: 3 })).toBe('GREEN')
    expect(at({ maxRampGrade: 0 })).toBe('YELLOW')
    expect(at({ maxRampGrade: 3.5 })).toBe('RED')
    expect(at({ rampRequired: false })).toBe('GREEN')
  })
})

describe('qualifyVehicle — temperature environment (one gate, answer-driven severity)', () => {
  const temp = (r: ReturnType<typeof qualifyVehicle>) =>
    [...r.hardGates, ...r.softPreferences].find(g => g.gateId === 'temperature_env')!

  it('skips when unset (not pre-selected)', () => {
    expect(temp(qualifyVehicle(fixtureVehicle(), emptyApp)).skipped).toBe(true)
  })

  it('Ambient → green pass for any vehicle', () => {
    const r = qualifyVehicle(fixtureVehicle(), completeApp)   // completeApp answers Ambient
    expect(r.status).toBe('GREEN')
    expect(temp(r).passed).toBe(true)
  })

  it('Refrigerated → soft YELLOW for a non-cold-rated vehicle', () => {
    const r = qualifyVehicle(fixtureVehicle(), { ...completeApp, temperatureEnvironment: 'refrigerated' })
    expect(r.status).toBe('YELLOW')
    expect(temp(r).severity).toBe('soft')
    expect(temp(r).passed).toBe(false)
  })

  it('Freezer → hard RED for a non-freezer-rated vehicle', () => {
    const r = qualifyVehicle(fixtureVehicle(), { ...emptyApp, temperatureEnvironment: 'freezer' })
    expect(r.status).toBe('RED')
    expect(temp(r).severity).toBe('hard')
    expect(temp(r).passed).toBe(false)
  })

  it('a freezer-rated vehicle passes both Refrigerated and Freezer', () => {
    const cold = fixtureVehicle({ specs: { ...fixtureVehicle().specs, freezerCapable: true } })
    expect(qualifyVehicle(cold, { ...completeApp, temperatureEnvironment: 'refrigerated' }).status).toBe('GREEN')
    expect(temp(qualifyVehicle(cold, { ...emptyApp, temperatureEnvironment: 'freezer' })).passed).toBe(true)
  })

  it('legacy freezerCapable=true still maps to a Freezer requirement', () => {
    const g = temp(qualifyVehicle(fixtureVehicle(), { ...emptyApp, freezerCapable: true }))
    expect(g.skipped).toBe(false)
    expect(g.severity).toBe('hard')
  })
})

describe('qualifyVehicle — certifications gate', () => {
  it('a missing certification rules the vehicle out → RED, unless it is a safety standard', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...completeApp, certifications: ['Cleanroom', 'ISO 3691-4'] },
    )
    expect(result.status).toBe('RED')
    const certs = result.hardGates.find(g => g.gateId === 'certifications')!
    expect(certs.passed).toBe(false)
    expect(certs.reason).toContain('Cleanroom')
  })

  it('passes when every required cert is listed', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...completeApp, certifications: ['ISO 3691-4', 'ANSI B56.5'] },
    )
    expect(result.status).toBe('GREEN')
    const certs = result.softPreferences.find(g => g.gateId === 'certifications')!
    expect(certs.passed).toBe(true)
  })
})

describe('qualifyVehicle — outdoor gate', () => {
  it('skips when unset (not pre-selected)', () => {
    const result = qualifyVehicle(fixtureVehicle(), emptyApp)
    const outdoor = result.hardGates.find(g => g.gateId === 'outdoor')!
    expect(outdoor.skipped).toBe(true)
  })

  it('Indoor (false) → green pass for any vehicle', () => {
    const result = qualifyVehicle(fixtureVehicle(), { ...emptyApp, outdoorRequired: false })
    const outdoor = result.hardGates.find(g => g.gateId === 'outdoor')!
    expect(outdoor.skipped).toBe(false)
    expect(outdoor.passed).toBe(true)
  })

  it('passes when outdoor required and vehicle is outdoor-capable', () => {
    const result = qualifyVehicle(
      fixtureVehicle({ specs: { ...fixtureVehicle().specs, outdoorCapable: true } }),
      { ...completeApp, outdoorRequired: true },
    )
    expect(result.status).toBe('GREEN')
    const outdoor = result.hardGates.find(g => g.gateId === 'outdoor')!
    expect(outdoor.passed).toBe(true)
  })

  it('fails when outdoor required and vehicle is not outdoor-capable', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      { ...emptyApp, outdoorRequired: true },
    )
    expect(result.status).toBe('RED')
    const outdoor = result.hardGates.find(g => g.gateId === 'outdoor')!
    expect(outdoor.passed).toBe(false)
  })
})


describe('qualifyVehicle — payload type gate', () => {
  it('skips when no typical unit type is set', () => {
    const result = qualifyVehicle(fixtureVehicle(), emptyApp)
    const gate = result.hardGates.find(g => g.gateId === 'payload_type')!
    expect(gate.skipped).toBe(true)
  })

  it('passes when vehicle handles the requested unit type', () => {
    const result = qualifyVehicle(
      fixtureVehicle(),
      completeApp,   // typicalUnitType: 'Standard Pallet'
    )
    expect(result.status).toBe('GREEN')
    const gate = result.hardGates.find(g => g.gateId === 'payload_type')!
    expect(gate.passed).toBe(true)
  })

  it('fails when vehicle does not handle the requested unit type', () => {
    const result = qualifyVehicle(
      fixtureVehicle({ payloadTypes: ['Tote'] }),
      { ...emptyApp, typicalUnitType: 'Standard Pallet' },
    )
    expect(result.status).toBe('RED')
    const gate = result.hardGates.find(g => g.gateId === 'payload_type')!
    expect(gate.passed).toBe(false)
    expect(gate.reason).toContain('Does not carry Standard Pallet')
  })
})

describe('qualifyVehicle — determinism', () => {
  it('produces identical results for identical inputs', () => {
    const v = fixtureVehicle()
    const app = { ...emptyApp, maxLoadWeightLbs: 2000, transferMethod: 'Fork' }
    const a = qualifyVehicle(v, app)
    const b = qualifyVehicle(v, app)
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
})

describe('qualifyVehicle — multi-load rollup (matrix-only)', () => {
  // Fixture vehicle: payloadTypes ['Standard Pallet'], 4000 lbs, deck 48×48×60.
  const palletLoad = { loadId: 'l1', unitType: 'Standard Pallet', lengthIn: 48, widthIn: 40, heightIn: 60, weightLbs: 2000 }
  const toteLoad   = { loadId: 'l2', unitType: 'Tote', lengthIn: 24, widthIn: 16, heightIn: 14, weightLbs: 50 }

  it('GREEN when every load passes all load-coupled gates', () => {
    const result = qualifyVehicle(fixtureVehicle(), { ...completeApp, loads: [palletLoad] })
    expect(result.status).toBe('GREEN')
    expect(result.perLoad).toHaveLength(1)
    expect(result.perLoad![0]).toMatchObject({ loadId: 'l1', passed: true, failedGates: [] })
  })

  it('GREEN when some loads pass and some fail — a mixed fleet splits loads; the failing load is named', () => {
    const result = qualifyVehicle(fixtureVehicle(), { ...completeApp, loads: [palletLoad, toteLoad] })
    expect(result.status).toBe('GREEN')
    const tote = result.perLoad!.find(l => l.loadId === 'l2')!
    expect(tote.passed).toBe(false)
    expect(tote.failedGates).toContain('payload_type')
    const pallet = result.perLoad!.find(l => l.loadId === 'l1')!
    expect(pallet.passed).toBe(true)
  })

  it('RED when no load passes', () => {
    const v = fixtureVehicle({ payloadTypes: ['Cart'] })
    const result = qualifyVehicle(v, { ...emptyApp, loads: [palletLoad, toteLoad] })
    expect(result.status).toBe('RED')
  })

  it('RED on a load-independent hard fail even when all loads pass', () => {
    const result = qualifyVehicle(
      fixtureVehicle(), // outdoorCapable: false
      { ...emptyApp, loads: [palletLoad], outdoorRequired: true },
    )
    expect(result.status).toBe('RED')
  })

  it('per-load weight falls back to project maxLoadWeightLbs', () => {
    const noWeight = { loadId: 'l3', unitType: 'Standard Pallet' }
    const result = qualifyVehicle(
      fixtureVehicle(), // rated 4000 lbs
      { ...emptyApp, maxLoadWeightLbs: 9000, loads: [noWeight] },
    )
    expect(result.status).toBe('RED')
    expect(result.perLoad![0].failedGates).toContain('weight')
  })

  it('no declared loads → legacy single-load behavior, no perLoad detail', () => {
    const result = qualifyVehicle(fixtureVehicle(), emptyApp)
    expect(result.perLoad).toBeUndefined()
  })

  it('multi-load gate rows are name-suffixed with the unit type for display', () => {
    const result = qualifyVehicle(fixtureVehicle(), { ...emptyApp, loads: [palletLoad, toteLoad] })
    expect(result.hardGates.map(g => g.name)).toContain('Payload Type — Tote')
  })
})

describe('payload gate — cart-towing vehicles', () => {
  // A tugger: floor class, doesn't carry the load directly, tows carts that carry pallets.
  const tugger = (over: Partial<Vehicle> = {}): Vehicle => fixtureVehicle({
    payloadTypes: ['Cart'],
    towsCarts: true,
    cartPayloads: ['Standard Pallet', 'Tote', 'Cart'],
    transferMethods: [{ method: 'Custom', loadTimeSec: 10, unloadTimeSec: 10 }],
    calc: { ...fixtureVehicle().calc, liftClass: 'floor', maxLiftHeightFt: null },
    ...over,
  })

  it('passes when a towed cart carries the unit type', () => {
    const result = qualifyVehicle(tugger(), { ...emptyApp, typicalUnitType: 'Standard Pallet' })
    const pt = result.hardGates.find(g => g.gateId === 'payload_type')!
    expect(pt.passed).toBe(true)
    expect(pt.reason).toMatch(/cart/i)
  })

  it('still fails when neither the vehicle nor its carts carry the unit type', () => {
    const result = qualifyVehicle(tugger({ cartPayloads: ['Tote'] }), { ...emptyApp, typicalUnitType: 'Standard Pallet' })
    expect(result.hardGates.find(g => g.gateId === 'payload_type')!.passed).toBe(false)
  })

  it('a non-towing vehicle is unaffected (direct payloadTypes only)', () => {
    const result = qualifyVehicle(fixtureVehicle({ payloadTypes: ['Tote'] }), { ...emptyApp, typicalUnitType: 'Standard Pallet' })
    expect(result.hardGates.find(g => g.gateId === 'payload_type')!.passed).toBe(false)
  })
})

describe('lift gate — explicit Step 1 "Lift type"', () => {
  const withClass = (liftClass: 'forklift' | 'lift_table' | 'floor', maxLiftHeightFt: number | null = null) =>
    fixtureVehicle({ calc: { ...fixtureVehicle().calc, liftClass, maxLiftHeightFt } })
  const lift = (r: ReturnType<typeof qualifyVehicle>) => r.hardGates.find(g => g.gateId === 'lift_height')!

  it('to_height → only a forklift qualifies', () => {
    expect(lift(qualifyVehicle(withClass('forklift', 15), { ...emptyApp, liftTypeNeeded: 'to_height' })).passed).toBe(true)
    expect(lift(qualifyVehicle(withClass('lift_table'), { ...emptyApp, liftTypeNeeded: 'to_height' })).passed).toBe(false)
    expect(lift(qualifyVehicle(withClass('floor'), { ...emptyApp, liftTypeNeeded: 'to_height' })).passed).toBe(false)
  })

  it('to_height respects the forklift reach vs drop height', () => {
    expect(lift(qualifyVehicle(withClass('forklift', 10), { ...emptyApp, liftTypeNeeded: 'to_height', dropHeightFt: 8 })).passed).toBe(true)
    expect(lift(qualifyVehicle(withClass('forklift', 6), { ...emptyApp, liftTypeNeeded: 'to_height', dropHeightFt: 8 })).passed).toBe(false)
  })

  it('forklift transfer reaches the higher of pick-off / drop-off; old projects use transfer height', () => {
    const fork = { ...emptyApp, transferType: 'forklift' as const }
    expect(lift(qualifyVehicle(withClass('forklift', 10), { ...fork, pickHeightFt: 12, dropHeightFt: 0 })).passed).toBe(false)
    expect(lift(qualifyVehicle(withClass('forklift', 14), { ...fork, pickHeightFt: 12, dropHeightFt: 0 })).passed).toBe(true)
    // pick/drop win over a stale transfer height; with neither set, the transfer height is the need.
    expect(lift(qualifyVehicle(withClass('forklift', 10), { ...fork, transferHeightFt: 20, dropHeightFt: 8 })).passed).toBe(true)
    expect(lift(qualifyVehicle(withClass('forklift', 10), { ...fork, transferHeightFt: 12 })).passed).toBe(false)
  })

  it('matched_height → forklift and lift table qualify, floor does not', () => {
    expect(lift(qualifyVehicle(withClass('forklift', 15), { ...emptyApp, liftTypeNeeded: 'matched_height' })).passed).toBe(true)
    expect(lift(qualifyVehicle(withClass('lift_table'), { ...emptyApp, liftTypeNeeded: 'matched_height' })).passed).toBe(true)
    expect(lift(qualifyVehicle(withClass('floor'), { ...emptyApp, liftTypeNeeded: 'matched_height' })).passed).toBe(false)
  })

  it('floor → every vehicle qualifies', () => {
    for (const k of ['forklift', 'lift_table', 'floor'] as const) {
      expect(lift(qualifyVehicle(withClass(k, k === 'forklift' ? 15 : null), { ...emptyApp, liftTypeNeeded: 'floor' })).passed).toBe(true)
    }
  })

  it('unset → falls back to the pick/drop-height logic (gate skips at floor-to-floor)', () => {
    expect(lift(qualifyVehicle(withClass('forklift', 15), emptyApp)).skipped).toBe(true)
  })
})

describe('transfer gate — Step 1 "Transfer type"', () => {
  const veh = (over: Partial<Vehicle>): Vehicle => fixtureVehicle(over)
  const forkliftVeh = veh({ transferMethods: [{ method: 'Lift', loadTimeSec: 5, unloadTimeSec: 5, lifts: true }], calc: { ...fixtureVehicle().calc, liftClass: 'forklift', maxLiftHeightFt: 15 } })
  const tableVeh = veh({ transferMethods: [{ method: 'Lift', loadTimeSec: 5, unloadTimeSec: 5, lifts: true }], calc: { ...fixtureVehicle().calc, liftClass: 'lift_table', maxLiftHeightFt: null } })
  const conveyorVeh = veh({ transferMethods: [{ method: 'Conveyor', loadTimeSec: 3, unloadTimeSec: 3 }], calc: { ...fixtureVehicle().calc, liftClass: 'lift_table', maxLiftHeightFt: null } })
  const tuggerVeh = veh({ transferMethods: [{ method: 'Custom', loadTimeSec: 10, unloadTimeSec: 10 }], payloadTypes: ['Cart'], towsCarts: true, cartPayloads: ['Standard Pallet'], calc: { ...fixtureVehicle().calc, liftClass: 'floor', maxLiftHeightFt: null } })
  const tm = (r: ReturnType<typeof qualifyVehicle>) => r.hardGates.find(g => g.gateId === 'transfer_method')!
  const lift = (r: ReturnType<typeof qualifyVehicle>) => r.hardGates.find(g => g.gateId === 'lift_height')!

  it('forklift → needs a Lift method AND lifts-to-height; a lift table fails the lift gate', () => {
    const fk = qualifyVehicle(forkliftVeh, { ...emptyApp, transferType: 'forklift', transferHeightFt: 10 })
    expect(tm(fk).passed).toBe(true)
    expect(lift(fk).passed).toBe(true)
    expect(lift(qualifyVehicle(tableVeh, { ...emptyApp, transferType: 'forklift', transferHeightFt: 10 })).passed).toBe(false)
  })

  it('forklift respects the reach vs transfer height', () => {
    expect(lift(qualifyVehicle(forkliftVeh, { ...emptyApp, transferType: 'forklift', transferHeightFt: 20 })).passed).toBe(false)
  })

  it('conveyor → requires a Conveyor method', () => {
    expect(tm(qualifyVehicle(conveyorVeh, { ...emptyApp, transferType: 'conveyor' })).passed).toBe(true)
    expect(tm(qualifyVehicle(forkliftVeh, { ...emptyApp, transferType: 'conveyor' })).passed).toBe(false)
  })

  it('tow_cart → a vehicle that tows only with an option passes and names it (ML2: pin topper)', () => {
    const g = tm(qualifyVehicle({ ...tuggerVeh, towingRequires: 'pin topper' }, { ...emptyApp, transferType: 'tow_cart' }))
    expect(g.passed).toBe(true); expect(g.reason).toBe('Tows carts (needs a pin topper)')
  })

  it('tow_cart → requires a cart-towing vehicle (not a specific method)', () => {
    expect(tm(qualifyVehicle(tuggerVeh, { ...emptyApp, transferType: 'tow_cart' })).passed).toBe(true)
    expect(tm(qualifyVehicle(forkliftVeh, { ...emptyApp, transferType: 'tow_cart' })).passed).toBe(false)
  })

  it('pallet_truck → Lift method, no lift-height constraint (floor passes)', () => {
    const r = qualifyVehicle(forkliftVeh, { ...emptyApp, transferType: 'pallet_truck' })
    expect(tm(r).passed).toBe(true)
    expect(lift(r).passed).toBe(true)
    expect(lift(r).skipped).toBe(false)
  })
})

describe('qualifyVehicle — load size and labels per load', () => {
  it('a load the vehicle does not carry adds no review, even when oversize', () => {
    const tote = { loadId: 'l2', unitType: 'Tote', lengthIn: 80, widthIn: 60, heightIn: 70, weightLbs: 50 }
    const pallet = { loadId: 'l1', unitType: 'Standard Pallet', lengthIn: 48, widthIn: 40, heightIn: 50, weightLbs: 1000 }
    expect(qualifyVehicle(fixtureVehicle(), { ...completeApp, loads: [pallet, tote] }).status).toBe('GREEN')
  })

  it('an oversize load fits with review; the label names it', () => {
    const big = { loadId: 'l2', unitType: 'Standard Pallet', label: 'Pallet 2 · Euro', lengthIn: 60, widthIn: 40, heightIn: 50, weightLbs: 1000 }
    const ok = { loadId: 'l1', unitType: 'Standard Pallet', label: 'Pallet 1 · GMA', lengthIn: 48, widthIn: 40, heightIn: 50, weightLbs: 1000 }
    const result = qualifyVehicle(fixtureVehicle(), { ...completeApp, loads: [ok, big] })
    expect(result.status).toBe('YELLOW')
    expect(result.perLoad!.map(l => [l.label, l.passed, l.review])).toEqual([['Pallet 1 · GMA', true, false], ['Pallet 2 · Euro', true, true]])
    expect(result.softPreferences.some(g => g.name === 'Load Size — Pallet 2 · Euro' && !g.passed)).toBe(true)
  })
})

describe('qualifyVehicle — several pick-up / drop-off sets', () => {
  const liftVehicle = (o: Partial<Vehicle> = {}) => fixtureVehicle({ transferMethods: [{ method: 'Lift', loadTimeSec: 5, unloadTimeSec: 5 }], ...o })
  const app = (sets: ApplicationRequirements['transfers']) => ({ ...completeApp, liftTypeNeeded: null, transferType: 'forklift' as const, pickHeightFt: 0, dropHeightFt: 6, transfers: sets })
  const rack = { transferId: 'main', label: 'Floor → Selective racking', transferType: 'forklift' as const, pickHeightFt: 0, dropHeightFt: 6 }
  const conveyor = { transferId: 't2', label: 'Conveyor → Floor', transferType: 'conveyor' as const, pickHeightFt: 3, dropHeightFt: 0 }

  it('one set (or none) keeps the single-set result and no perTransfer detail', () => {
    expect(qualifyVehicle(liftVehicle(), app([])).perTransfer).toBeUndefined()
    expect(qualifyVehicle(liftVehicle(), app([rack])).perTransfer).toBeUndefined()
  })

  it('GREEN when the vehicle can do some sets but not all — the failing set is named', () => {
    const result = qualifyVehicle(liftVehicle(), app([rack, conveyor]))
    expect(result.status).toBe('GREEN')
    expect(result.perTransfer!.map(t => [t.label, t.passed])).toEqual([['Floor → Selective racking', true], ['Conveyor → Floor', false]])
    expect(result.perTransfer![1].failedGates).toContain('transfer_method')
    expect(result.hardGates.some(g => g.name === 'Transfer Method — Conveyor → Floor')).toBe(true)
  })

  it('RED when no set can be done', () => {
    const short = liftVehicle({ calc: { ...fixtureVehicle().calc, maxLiftHeightFt: 2 } })
    const high = { ...rack, transferId: 't3', label: 'Floor → Rack 10', dropHeightFt: 10 }
    expect(qualifyVehicle(short, app([{ ...rack, dropHeightFt: 6 }, high])).status).toBe('RED')
  })

  it('set 2 does not inherit set 1\'s legacy lift fields', () => {
    const legacy = { ...completeApp, transferType: null, liftTypeNeeded: 'to_height' as const, maxLiftHeightFt: 30,
      transfers: [{ ...rack, transferType: null }, { ...conveyor, transferType: 'pallet_truck' as const }] }
    const result = qualifyVehicle(liftVehicle(), legacy)
    expect(result.perTransfer![1].passed).toBe(true)
  })
})
