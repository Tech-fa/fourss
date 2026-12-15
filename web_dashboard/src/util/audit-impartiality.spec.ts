import { describe, expect, it } from 'vitest'
import type { OrganizationUnit } from './interfaces'
import { conflictsFor, teamIdsForUser } from './audit-impartiality'

describe('audit impartiality (dashboard)', () => {
  it('flags own_team conflict for warning UI', () => {
    const conflicts = conflictsFor('u1', [5], [], [5])
    expect(conflicts).toEqual([{ kind: 'own_team', teamId: 5 }])
  })

  it('resolves user team memberships from org units', () => {
    const teams = [
      {
        id: 5,
        name: 'Warehouse',
        members: [{ id: 1, user: { id: 'u1', fname: 'A', lname: 'B' } }],
      },
    ] as OrganizationUnit[]
    expect(teamIdsForUser('u1', teams)).toEqual([5])
    expect(teamIdsForUser(null, teams)).toEqual([])
  })
})