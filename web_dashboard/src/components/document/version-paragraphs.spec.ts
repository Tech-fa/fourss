import { describe, expect, it } from 'vitest'
import { paragraphsFromHtml, paragraphsFromTexts, normalizeParagraphText } from './version-paragraphs'

describe('version-paragraphs', () => {
    it('extracts block paragraphs from legacy HTML', () => {
        const html = '<h1>Scope</h1><p>A</p><p>B</p>'
        const paragraphs = paragraphsFromHtml(html)
        expect(paragraphs.map((p) => p.text)).toEqual(['Scope', 'A', 'B'])
    })

    it('diff shows B removed and C added against DOCX paragraphs', async () => {
        const htmlParagraphs = paragraphsFromHtml('<h1>Scope</h1><p>A</p><p>B</p>')
        const docxParagraphs = paragraphsFromTexts(['Scope', 'A', 'C'])
        const { diffArrays } = await import('diff')
        const diff = diffArrays(htmlParagraphs, docxParagraphs, {
            comparator: (a, b) => a.normalized === b.normalized
        })
        const removed = diff
            .filter((part) => part.removed)
            .flatMap((part) => part.value.map((p) => p.text))
        const added = diff
            .filter((part) => part.added)
            .flatMap((part) => part.value.map((p) => p.text))
        expect(removed).toEqual(['B'])
        expect(added).toEqual(['C'])
        expect(normalizeParagraphText('  Scope \n')).toBe('Scope')
    })
})