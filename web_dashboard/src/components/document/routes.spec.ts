import { describe, expect, it } from 'vitest'
import { documentRoutes } from './routes'

describe('document routes metadata', () => {
    it('declares metadata for document review report route', () => {
        const report = documentRoutes.find((route) => route.path === '/plan/documents/review-report')
        expect(report?.name).toBe('Document Review Report')
        expect(report?.meta?.subject).toBe('documents')
        expect(report?.meta?.actions).toEqual(['read'])
        expect(String(report?.meta?.purpose)).toContain('periodic review')
    })

    it('declares purpose for compare with version query parameters', () => {
        const compare = documentRoutes.find((route) => route.path === '/plan/documents/:id/compare')
        expect(compare?.name).toBe('Compare Versions')
        expect(compare?.meta?.subject).toBe('documents')
        expect(compare?.meta?.actions).toEqual(['read'])
        expect(String(compare?.meta?.purpose)).toContain('a and b')
    })
})