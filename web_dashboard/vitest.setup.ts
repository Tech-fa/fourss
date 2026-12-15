import { beforeEach, vi } from 'vitest'

const storage = new Map<string, string>()

const localStorageMock = {
    get length() {
        return storage.size
    },
    clear: () => storage.clear(),
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
        storage.set(key, value)
    },
    removeItem: (key: string) => {
        storage.delete(key)
    },
    key: (index: number) => [...storage.keys()][index] ?? null
}

// Node 22+ may expose a broken experimental `localStorage` global; replace it for Vitest.
try {
    delete (globalThis as { localStorage?: Storage }).localStorage
} catch {
    /* non-configurable */
}
Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageMock,
    configurable: true,
    writable: true
})
vi.stubGlobal('localStorage', localStorageMock)
if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'localStorage', {
        value: localStorageMock,
        configurable: true,
        writable: true
    })
}

beforeEach(() => {
    storage.clear()
})