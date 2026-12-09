import { defineConfig } from 'vite'
import { cp, copyFile } from 'node:fs/promises'

export default defineConfig({
  base: './',
  build: { outDir: 'demo-dist', target: 'es2022' },
  plugins: [{
    name: 'retain-license-notices',
    async closeBundle() {
      await cp('licenses', 'demo-dist/licenses', { recursive: true })
      await copyFile('LICENSE', 'demo-dist/LICENSE')
      await copyFile('THIRD_PARTY_NOTICES.md', 'demo-dist/THIRD_PARTY_NOTICES.md')
    }
  }]
})
