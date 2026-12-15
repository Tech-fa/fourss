import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config'

const resolvedViteConfig =
    typeof viteConfig === 'function'
        ? await viteConfig({ command: 'serve', mode: 'test' })
        : viteConfig

export default mergeConfig(
    resolvedViteConfig,
    defineConfig({
        test: {
            environment: 'jsdom',
            environmentOptions: {
                jsdom: { url: 'http://localhost:3003/' }
            },
            setupFiles: [fileURLToPath(new URL('./vitest.setup.ts', import.meta.url))],
            exclude: [...configDefaults.exclude, 'e2e/**'],
            root: fileURLToPath(new URL('./', import.meta.url))
        }
    })
)
