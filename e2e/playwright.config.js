const { defineConfig } = require('@playwright/test')

// Run against an already-running site: BASE_URL=http://localhost:5080 npm test
// Uses the locally installed Chrome (no browser download).
const baseURL = process.env.BASE_URL || 'http://localhost:5080'

const sizes = {
  'phone-360': { width: 360, height: 740, isMobile: true, hasTouch: true },
  'phone-390': { width: 390, height: 844, isMobile: true, hasTouch: true },
  'tablet-768': { width: 768, height: 1024, isMobile: true, hasTouch: true },
  'laptop-1100': { width: 1100, height: 800 },
  'desktop-1440': { width: 1440, height: 900 },
}

module.exports = defineConfig({
  testDir: './tests',
  outputDir: './results',
  reporter: [['list']],
  use: { baseURL, channel: 'chrome' },
  projects: Object.entries(sizes).map(([name, o]) => ({
    name,
    use: { viewport: { width: o.width, height: o.height }, isMobile: !!o.isMobile, hasTouch: !!o.hasTouch },
  })),
})
