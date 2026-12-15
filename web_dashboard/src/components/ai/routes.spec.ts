import { describe, expect, it } from 'vitest'
import { aiRoutes } from './routes'

describe('ai routes', () => {
    it('declares admin AI settings route metadata', () => {
        expect(aiRoutes).toHaveLength(1)
        const route = aiRoutes[0]
        expect(route.path).toBe('/admin/ai')
        expect(route.name).toBe('AiSettings')
        expect(route.meta?.subject).toBe('ai_settings')
        expect(route.meta?.actions).toEqual(['read', 'update'])
        expect(route.meta?.purpose).toMatch(/call log/i)
    })
})