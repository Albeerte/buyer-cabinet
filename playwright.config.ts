import { defineConfig } from '@playwright/test'

const remote = process.env.DEMO_URL
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  use: {
    baseURL: remote ?? 'http://127.0.0.1:4183/',
    channel: process.env.CHROME_CHANNEL,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true } },
  ],
  webServer: remote
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --port 4183 --strictPort',
        url: 'http://127.0.0.1:4183/',
      },
})
