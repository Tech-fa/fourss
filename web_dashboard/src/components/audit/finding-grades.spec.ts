import { describe, expect, it } from 'vitest'
import { gradeDisplayName } from '@/util/audit-grades'

describe('finding grades tab helpers', () => {
  it('uses locale keys for default grades and custom names otherwise', () => {
    const t = (key: string) =>
      key === 'audit.grades.major_nc' ? 'Major nonconformity' : key

    expect(
      gradeDisplayName(
        { code: 'major_nc', name: 'Major nonconformity', isDefault: true },
        t
      )
    ).toBe('Major nonconformity')

    expect(
      gradeDisplayName(
        { code: 'custom_x', name: 'Critical nonconformity', isDefault: false },
        t
      )
    ).toBe('Critical nonconformity')
  })
})