import { describe, expect, it } from 'vitest'
import { documentRoutes } from './routes'

describe('document routes metadata', () => {
    it('declares purpose for compare with version query parameters', () => {
        const compare = documentRoutes.find((route) => route.path === '/plan/documents/:id/compare')
        expect(compare?.name).toBe('Compare Versions')
        expect(compare?.meta?.subject).toBe('documents')
        expect(compare?.meta?.actions).toEqual(['read'])
        expect(String(compare?.meta?.purpose)).toContain('a and b')
    })
})