import { describe, expect, it } from 'vitest'
import { flowPerHour, type FlowState, type SimState } from '../engine'

const at = (t: number) => ({ t }) as SimState
const flow = (hourly: number[]) => ({ hourly }) as FlowState

describe('flowPerHour (live flow rate)', () => {
  it('is null for the first 10 minutes', () => {
    expect(flowPerHour(at(599), flow([3]))).toBeNull()
  })
  it('scales the first partial hour to an hour', () => {
    expect(flowPerHour(at(1800), flow([10]))).toBeCloseTo(20)
  })
  it('slides: this hour so far plus the previous hour\'s share still in the window', () => {
    // 1 h 15 min: 6 this hour, 40 last hour → 6 + 40 × 0.75
    expect(flowPerHour(at(4500), flow([40, 6]))).toBeCloseTo(36)
  })
  it('counts a missing hour as zero', () => {
    expect(flowPerHour(at(7200 + 1800), flow([40]))).toBe(0)
  })
})
