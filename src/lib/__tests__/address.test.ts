import { describe, it, expect } from 'vitest'
import { formatAddress, parseAddress, stateCode } from '../address'

describe('facility address', () => {
  it('formats the parts as one line, skipping blanks', () => {
    expect(formatAddress({ street: '1200 Industrial Pkwy', city: 'Columbus', state: 'OH', zip: '43215' }))
      .toBe('1200 Industrial Pkwy, Columbus, OH 43215')
    expect(formatAddress({ city: 'Columbus', state: 'OH' })).toBe('Columbus, OH')
    expect(formatAddress(undefined)).toBe('')
  })
  it('splits a lookup line into street, city, state, ZIP', () => {
    expect(parseAddress('1200 Industrial Pkwy, Columbus, OH 43215, USA'))
      .toEqual({ street: '1200 Industrial Pkwy', city: 'Columbus', state: 'OH', zip: '43215' })
    expect(parseAddress('Bldg 4, 1200 Industrial Pkwy, Columbus, Ohio'))
      .toEqual({ street: 'Bldg 4, 1200 Industrial Pkwy', city: 'Columbus', state: 'OH', zip: '' })
  })
  it('keeps anything it cannot place in the street line', () => {
    expect(parseAddress('Phoenix')).toEqual({ street: 'Phoenix' })
    expect(parseAddress('10 Rue X, Lyon, France')).toEqual({ street: '10 Rue X, Lyon, France' })
  })
  it('reads a city-and-state line (the old intake placeholder) as city and state', () => {
    expect(parseAddress('Phoenix, AZ')).toEqual({ street: '', city: 'Phoenix', state: 'AZ', zip: '' })
  })
  it('reads a state from its code or name', () => {
    expect(stateCode('oh')).toBe('OH'); expect(stateCode('New York')).toBe('NY'); expect(stateCode('Ontario')).toBe('')
  })
})
