const { test, expect } = require('@playwright/test')

// Client: "on the mobile version the Next/Previous buttons stay constant and don't disappear like
// the website... I would like all one version, same for all devices/platforms."
// One behaviour everywhere: bright for a moment (load, channel change, hover/tap), then a faint
// but still tappable hint - never fully gone, because the stream iframe swallows every touch/mouse
// event so a fully hidden arrow could not be brought back on a phone.

const state = (page, sel = '.chan-overlay-next') => page.$eval(sel, (e) => {
  const c = getComputedStyle(e)
  return { opacity: +(+c.opacity).toFixed(2), pe: c.pointerEvents, visible: e.classList.contains('chan-overlay-visible') }
})
const active = (page) => page.$$eval('.channel-dot', (d) => d.findIndex((x) => x.classList.contains('channel-dot-active')))

test.beforeEach(async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.locator('.chan-overlay-next').waitFor()
})

test('arrows settle to the same faint-but-tappable hint on every device', async ({ page }) => {
  await expect.poll(async () => (await state(page)).opacity, { timeout: 6000 }).toBeLessThan(0.5)
  for (const sel of ['.chan-overlay-next', '.chan-overlay-prev']) {
    const s = await state(page, sel)
    expect(s.opacity, `${sel} faint but present`).toBeGreaterThanOrEqual(0.3)
    expect(s.opacity).toBeLessThanOrEqual(0.4)
    expect(s.pe, `${sel} still tappable`).toBe('auto')
  }
})

test('the faint arrow works at once and goes bright again; channel change peeks again', async ({ page }) => {
  await expect.poll(async () => (await state(page)).opacity, { timeout: 6000 }).toBeLessThan(0.5)
  const before = await active(page)
  await page.locator('.chan-overlay-next').click()
  await expect.poll(() => active(page)).not.toBe(before)
  await expect.poll(async () => (await state(page)).opacity, { timeout: 1500 }).toBe(1)
  // and fades back to the same faint hint afterwards (cursor moved away - a hovered arrow stays bright)
  await page.mouse.move(2, 2)
  await expect.poll(async () => (await state(page)).opacity, { timeout: 6000 }).toBeLessThan(0.5)
  expect((await state(page)).pe).toBe('auto')
  // previous works too, from the faint state (move the cursor off first: a hovered arrow is bright)
  const mid = await active(page)
  await page.mouse.move(2, 2)
  await page.locator('.chan-overlay-prev').click()
  await expect.poll(() => active(page)).not.toBe(mid)
})
