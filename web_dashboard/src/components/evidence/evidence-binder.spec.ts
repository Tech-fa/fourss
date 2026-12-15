import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = dirname(fileURLToPath(import.meta.url))

describe('evidence-binder.vue (AC-7)', () => {
    it('labels filters and table for agent helper', () => {
        const src = readFileSync(resolve(dir, 'evidence-binder.vue'), 'utf8')
        expect(src).toContain('name="evidence-binder-filters"')
        expect(src).toContain('name="staleOnly"')
        expect(src).toContain('evidenceBinder.table.clause')
    })
})

describe('binder-clause-drawer.vue', () => {
    it('names owner form and candidate actions', () => {
        const src = readFileSync(resolve(dir, 'binder-clause-drawer.vue'), 'utf8')
        expect(src).toContain('name="evidence-binder-owner"')
        expect(src).toContain('evidenceBinder.drawer.accept_candidate')
    })
})