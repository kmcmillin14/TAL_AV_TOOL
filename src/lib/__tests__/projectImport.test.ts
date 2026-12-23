import { describe, expect, it } from 'vitest'
import { importProjectFile } from '../projectImport'

describe('importProjectFile with a file that is not a project', () => {
  const xlsx = new File(['PK..'], 'fleet.xlsx')
  it('says to choose a saved revision on Home', () =>
    expect(importProjectFile(xlsx, { jsonOnly: true })).rejects.toThrow('Choose a saved revision (.json).'))
  it('names both file types on Start', () =>
    expect(importProjectFile(xlsx)).rejects.toThrow('Choose a questionnaire (.pdf) or a saved revision (.json).'))
})
