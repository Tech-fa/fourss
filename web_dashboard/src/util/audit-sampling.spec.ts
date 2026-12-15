import { describe, expect, it } from 'vitest'
import { parseSampleRecordIds } from './audit-sampling'

describe('audit sampling fields (WI-2023)', () => {
  it('parses record identifiers from lines and commas', () => {
    expect(parseSampleRecordIds('A-1\nA-2,A-3')).toEqual(['A-1', 'A-2', 'A-3'])
    expect(parseSampleRecordIds('   ')).toBeUndefined()
  })
})