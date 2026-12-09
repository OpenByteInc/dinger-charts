import { defineConfig } from '@playwright/test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export default defineConfig({
  testDir: './tests/browser',
  outputDir: process.env.DINGER_TEST_OUTPUT || join(tmpdir(), 'dinger-charts-browser-results'),
  workers: 1,
  timeout: 45000,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4190', viewport: { width: 1440, height: 1080 },
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
  },
  webServer: { command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4190 --strictPort', url: 'http://127.0.0.1:4190', reuseExistingServer: !process.env.CI }
})
