import { describe, it, expect } from 'vitest'
import { transferSets, pickDropLocations } from '../pickDrop'
import { loadLabel, transferLabel } from '../fitLabels'
import { effectiveTransfers } from '../appRequirements'
import { fixedPicks } from '../complexityMatrix'
import { derivedAnswers } from '../questionnaire/derivedAnswers'
import type { StoredProject } from '../storage'

const project = {
  transferType: 'forklift', pickContext: 'Floor', dropContext: 'Selective racking', pickHeightFt: 0, dropHeightFt: 6,
  extraTransfers: [{ id: 't2', transferType: 'conveyor', pickContext: 'Conveyor', pickHeightFt: 3, dropContext: 'Trailer' }],
} as Partial<StoredProject>

describe('pick-up / drop-off sets', () => {
  it('set 1 is the project fields, then extraTransfers', () => {
    expect(transferSets(project).map(t => t.pickContext)).toEqual(['Floor', 'Conveyor'])
    expect(pickDropLocations(project)).toEqual({ picks: ['Floor', 'Conveyor'], drops: ['Selective racking', 'Trailer'] })
  })
  it('labels name the move, else the set number', () => {
    expect(transferLabel({ pickContext: 'Custom', pickContextCustom: 'Press 4', dropContext: 'Floor' }, 0)).toBe('Press 4 → Floor')
    expect(transferLabel({}, 1)).toBe('Pick-up and drop-off 2')
  })
  it('the gates get sets only when there are 2+', () => {
    expect(effectiveTransfers(project as StoredProject).map(t => t.label)).toEqual(['Floor → Selective racking', 'Conveyor → Trailer'])
    expect(effectiveTransfers({ ...project, extraTransfers: [] } as StoredProject)).toEqual([])
  })
  it('every set\'s locations are fixed picks for the Pricing pick/drop style', () => {
    expect(fixedPicks({ union: ['pickContext', 'dropContext'] }, project)).toEqual(['Floor', 'Selective racking', 'Conveyor', 'Trailer'])
  })
  it('a Trailer drop-off in set 2 answers trailer work', () => {
    const d = derivedAnswers(project as never)
    expect(d.trailerWork).toBe(true)
    expect(d.specialtyApplications).toContain('Trailer loading')
  })
})

describe('load labels', () => {
  it('match the form: numbered by type, with the standard pallet size', () => {
    const rows = [{ unitType: 'Standard Pallet', palletSubtype: 'GMA (48×40)' }, { unitType: 'Standard Pallet', palletSubtype: 'Custom' }, { unitType: 'Tote' }]
    expect(rows.map((_, i) => loadLabel(rows, i))).toEqual(['Pallet 1 · GMA', 'Pallet 2', 'Tote'])
  })
})
