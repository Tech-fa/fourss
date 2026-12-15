import { describe, expect, it } from 'vitest'
import { conflictsFor } from '@/util/audit-impartiality'

describe('auditor competence tab (conflict helper)', () => {
  it('exposes conflict preview used by team member UI', () => {
    expect(conflictsFor('u', [1], ['u'], [1])).toHaveLength(2)
  })
})