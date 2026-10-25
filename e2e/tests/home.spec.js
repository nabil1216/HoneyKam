const { test, expect } = require('@playwright/test')

test.beforeEach(async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
})

test('header: login icon + hamburger visible and inset like the logos', async ({ page }) => {
  const m = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth
    const logo = document.querySelector('.logo img').getBoundingClientRect()
    const act = document.querySelector('.header-action').getBoundingClientRect()
    const user = document.querySelector('.header-combo-btn .login-button-anon')?.getBoundingClientRect()
    return { left: logo.left, right: vw - act.right, userW: user?.width ?? 0 }
  })
  expect(m.userW).toBeGreaterThan(0)
  expect(Math.abs(m.left - m.right)).toBeLessThanOrEqual(2)
})

test('header: gap between login icon and hamburger', async ({ page }) => {
  const gap = await page.evaluate(() => {
    const a = document.querySelector('.header-combo-btn .login-button-anon').getBoundingClientRect()
    const b = document.querySelector('.header-combo-btn [data-toggle=dropdown]').getBoundingClientRect()
    return b.left - a.right
  })
  expect(gap).toBeGreaterThanOrEqual(6)
})

test('page has no horizontal overflow', async ({ page }) => {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(over).toBeLessThanOrEqual(0)
})

test('video: prev/next arrows stay available after pop-out and return (touch)', async ({ page, isMobile }) => {
  test.skip(!isMobile || (page.viewportSize()?.width ?? 0) > 575, 'phone swipe layout only')
  // arrows fade to a faint hint when idle (same on every device) but must never be lost
  const arrow = () => page.$eval('.chan-overlay-next', (e) => ({ opacity: +getComputedStyle(e).opacity, pe: getComputedStyle(e).pointerEvents }))
  await page.evaluate(() => { const r = document.querySelector('.play-row'); r.scrollTo({ top: r.scrollHeight }) })
  await page.waitForSelector('.player-floating')
  await page.evaluate(() => document.querySelector('.play-row').scrollTo({ top: 0 }))
  await page.waitForSelector('.player-floating', { state: 'detached' })
  await page.waitForTimeout(3500)
  const a = await arrow()
  expect(a.pe).toBe('auto')
  expect(a.opacity).toBeGreaterThanOrEqual(0.3)
})

test('screenshot @shots', async ({ page }, info) => {
  await page.screenshot({ path: `results/${info.project.name}.png` })
})
