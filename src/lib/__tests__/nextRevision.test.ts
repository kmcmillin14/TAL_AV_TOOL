import { describe, expect, it } from 'vitest'
import { nextRevision } from '../projectFilename'

describe('nextRevision', () => {
  it.each([['v1.0', 'v1.1'], ['v1.9', 'v1.10'], ['3', '4'], ['Rev 2', 'Rev 3'], ['1a', '2a'], ['B', 'C'], [' v2 ', 'v3']])('%s → %s', (a, b) => {
    expect(nextRevision(a)).toBe(b)
  })
  it.each(['', 'draft', 'Z'])('has nothing to offer after "%s"', r => expect(nextRevision(r)).toBeNull())
})
