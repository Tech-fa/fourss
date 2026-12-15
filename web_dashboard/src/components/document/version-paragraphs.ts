export type VersionParagraph = {
    number: number
    text: string
    normalized: string
}

const BLOCK_SELECTOR =
    'p,h1,h2,h3,h4,h5,h6,li,td,blockquote,pre'

export function normalizeParagraphText(text: string): string {
    return text.replace(/\s+/g, ' ').trim()
}

export function paragraphsFromHtml(html: string): VersionParagraph[] {
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    const blocks = doc.querySelectorAll(BLOCK_SELECTOR)
    const paragraphs: VersionParagraph[] = []
    blocks.forEach((node) => {
        const text = normalizeParagraphText(node.textContent ?? '')
        if (!text) return
        paragraphs.push({
            number: paragraphs.length + 1,
            text,
            normalized: text
        })
    })
    return paragraphs
}

/** Used in tests and when docx paragraphs are already extracted as plain strings. */
export function paragraphsFromTexts(texts: string[]): VersionParagraph[] {
    return texts
        .map((raw) => raw.trim())
        .filter(Boolean)
        .map((text, index) => ({
            number: index + 1,
            text,
            normalized: normalizeParagraphText(text)
        }))
}