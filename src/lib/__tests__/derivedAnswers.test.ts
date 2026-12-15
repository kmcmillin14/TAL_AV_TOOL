import { describe, it, expect } from 'vitest'
import { derivedAnswers, seedLoads } from '../questionnaire/derivedAnswers'

describe('derivedAnswers — the questionnaire asks each fact once', () => {
  it('specialty applications follow trailer, outdoor and freezer answers; others stay', () => {
    const p = derivedAnswers({ dropContext: 'Trailer', pickContext: 'Floor', outdoorRequired: false, temperatureEnvironment: 'freezer', specialtyApplications: ['High reach', 'Outdoor'] })
    expect(p.specialtyApplications).toEqual(['High reach', 'Trailer loading', 'Freezer'])
  })
  it('trailer work ticked by hand stays when the pick-off / drop-off is not a trailer', () => {
    expect(derivedAnswers({ pickContext: 'Floor', dropContext: 'Conveyor', specialtyApplications: ['Trailer unloading'], trailerWork: true })).toEqual({})
  })
  it('trailer work: a trailer stop or a ticked direction means Yes; a No clears the directions', () => {
    expect(derivedAnswers({ pickContext: 'Trailer' })).toMatchObject({ trailerWork: true, specialtyApplications: ['Trailer unloading'] })
    expect(derivedAnswers({ specialtyApplications: ['Trailer loading'] }).trailerWork).toBe(true)
    expect(derivedAnswers({ trailerWork: false, specialtyApplications: ['Trailer loading', 'VNA'] }).specialtyApplications).toEqual(['VNA'])
    expect(derivedAnswers({ trailerWork: false, dropContext: 'Trailer' }).trailerWork).toBe(true)
  })
  it('PLC communication drives the PLC interlock; No means no interlocks', () => {
    expect(derivedAnswers({ plcRequired: true, interlocks: ['None'] }).interlocks).toEqual(['PLC Systems'])
    expect(derivedAnswers({ plcRequired: false, interlocks: ['PLC Systems', 'Elevators'] }).interlocks).toEqual(['None'])
    expect(derivedAnswers({ interlocks: ['PLC Systems', 'Conveyors'] })).toEqual({ plcRequired: true })
  })
  it('stretch wrap over pockets is the wrap load check', () => {
    expect(derivedAnswers({ stretchWrapOverPockets: true }).pricingAnswers).toEqual({ loadChecks: ['wrap'] })
    expect(derivedAnswers({ stretchWrapOverPockets: false, pricingAnswers: { loadChecks: ['wrap'] } }).pricingAnswers).toEqual({ loadChecks: undefined })
    expect(derivedAnswers({ pricingAnswers: { loadChecks: ['wrap', 'pocket'] } })).toEqual({ stretchWrapOverPockets: true })
  })
  it('leaves an older draft alone while the source is unanswered', () => {
    expect(derivedAnswers({ specialtyApplications: ['Trailer unloading'] })).toEqual({ trailerWork: true })
  })
  it('outdoor exposure is the indoor / outdoor answer', () => {
    expect(derivedAnswers({ outdoorRequired: true, dustMoisture: ['Dusty environment'] }).dustMoisture).toEqual(['Dusty environment', 'Outdoor exposure'])
    expect(derivedAnswers({ outdoorRequired: false, dustMoisture: ['Outdoor exposure'] }).dustMoisture).toEqual([])
  })
  it('vehicles on site mean AGV experience; a dealer submitter fills the dealer answers', () => {
    expect(derivedAnswers({ hasExistingAutomation: true }).hasAgvExperience).toBe(true)
    expect(derivedAnswers({ hasExistingAutomation: false })).not.toHaveProperty('hasAgvExperience')
    expect(derivedAnswers({ submissionType: 'dealer', dealershipName: ' Acme Lift ' })).toMatchObject({ toyotaRaymondPartnership: true, toyotaRaymondDealer: 'Acme Lift' })
  })
  it('a picked TAL vehicle answers the specific-vehicle question, unless it was answered No', () => {
    expect(derivedAnswers({ vehiclesOfInterest: ['x'] }).specificVehicleInterest).toBe(true)
    expect(derivedAnswers({ vehicleInMind: 'A tugger' }).specificVehicleInterest).toBe(true)
    expect(derivedAnswers({ vehiclesOfInterest: ['x'], specificVehicleInterest: false })).not.toHaveProperty('specificVehicleInterest')
  })
  it('counts distinct flow points and lists the load rows’ types', () => {
    const flows = [{ origin: 'Dock A', destination: 'Rack 1' }, { origin: 'dock a', destination: 'Line 2' }] as never
    expect(derivedAnswers({ flows }).pickDropLocationCount).toBe(3)
    const loads = [{ id: 'a', unitType: 'Tote' }, { id: 'b', unitType: 'Standard Pallet' }, { id: 'c', unitType: 'Tote' }]
    expect(derivedAnswers({ loads }).unitLoadTypes).toEqual(['Tote', 'Standard Pallet'])
  })
})

describe('seedLoads — drafts saved before loads were rows', () => {
  it('one row per ticked type, the first keeps the single size', () => {
    const rows = seedLoads({ unitLoadTypes: ['Tote', 'Cart'], loadLengthIn: 24, maxLoadWeightLbs: 50 })
    expect(rows.map(r => r.unitType)).toEqual(['Tote', 'Cart'])
    expect(rows[0]).toMatchObject({ lengthIn: 24, weightLbs: 50 })
    expect(rows[1].lengthIn).toBeUndefined()
  })
  it('keeps existing rows and seeds nothing from an empty draft', () => {
    expect(seedLoads({ loads: [{ id: 'x', unitType: 'Rack' }] })).toHaveLength(1)
    expect(seedLoads({})).toEqual([])
  })
})
