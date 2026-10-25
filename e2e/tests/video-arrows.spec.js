const { test, expect } = require('@playwright/test')

// Client: "on the mobile version the Next/Previous buttons stay constant and don't disappear like
// the website... I would like all one version, same for all devices/platforms."
// -> ONE behaviour everywhere: the arrows show for a moment (load, channel change, hover/tap),
// then hide completely. The stream iframe swallows every touch/mouse event, so thin invisible
// "wake-up" strips at the video's left/right edge (arrow height only) bring them back.

const state = (page, sel = '.chan-overlay-next') => page.$eval(sel, (e) => {
  const c = getComputedStyle(e)
  return { opacity: +(+c.opacity).toFixed(2), pe: c.pointerEvents }
})
const active = (page) => page.$$eval('.channel-dot', (d) => d.findIndex((x) => x.classList.contains('channel-dot-active')))
const hidden = async (page) => {
  for (const sel of ['.chan-overlay-next', '.chan-overlay-prev']) {
    const s = await state(page, sel)
    if (s.opacity !== 0 || s.pe !== 'none') return false
  }
  return true
}
// real pointer on the wake-up strip: mouse hover on desktop, a tap on touch devices
async function wake(page, side) {
  const b = await page.locator(`.chan-hotspot-${side}`).boundingBox()
  const x = b.x + b.width / 2
  const y = b.y + 10 // the strip's top part - clear of the arrow in its middle
  if (await page.evaluate(() => matchMedia('(hover: none)').matches)) await page.touchscreen.tap(x, y)
  else { await page.mouse.move(x - 5, y - 5); await page.mouse.move(x, y, { steps: 3 }) }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.locator('.chan-overlay-next').waitFor()
})

test('arrows are fully hidden when idle - identical on every device', async ({ page }) => {
  await expect.poll(() => hidden(page), { timeout: 8000 }).toBe(true)
})

test('hover (desktop) / tap (touch) on the edge strip brings the arrows back, then they hide again', async ({ page }) => {
  await expect.poll(() => hidden(page), { timeout: 8000 }).toBe(true)
  await wake(page, 'next')
  await expect.poll(async () => (await state(page)).opacity, { timeout: 1500 }).toBe(1)
  expect((await state(page)).pe).toBe('auto')
  // leave it alone: they auto-hide again
  await page.mouse.move(2, 2)
  await expect.poll(() => hidden(page), { timeout: 8000 }).toBe(true)
  // the left strip wakes them too
  await wake(page, 'prev')
  await expect.poll(async () => (await state(page, '.chan-overlay-prev')).opacity, { timeout: 1500 }).toBe(1)
})

test('revealed arrow works; channel change shows the arrows again, then they hide', async ({ page }) => {
  await expect.poll(() => hidden(page), { timeout: 8000 }).toBe(true)
  const before = await active(page)
  await wake(page, 'next')
  await expect.poll(async () => (await state(page)).pe, { timeout: 1500 }).toBe('auto')
  await page.locator('.chan-overlay-next').click()
  await expect.poll(() => active(page)).not.toBe(before)
  expect((await state(page)).opacity, 'peeks after the channel change').toBe(1)
  await page.mouse.move(2, 2)
  await expect.poll(() => hidden(page), { timeout: 8000 }).toBe(true)
})

test('wake-up strips are small: they never cover the middle of the video or its bottom controls', async ({ page }) => {
  const m = await page.evaluate(() => {
    const frame = document.querySelector('.player-frame').getBoundingClientRect()
    return ['prev', 'next'].map((s) => {
      const r = document.querySelector(`.chan-hotspot-${s}`).getBoundingClientRect()
      return { w: r.width, h: r.height, fh: frame.height, fw: frame.width, bottomGap: frame.bottom - r.bottom, topGap: r.top - frame.top }
    })
  })
  for (const s of m) {
    expect(s.w).toBeLessThanOrEqual(48)
    expect(s.h / s.fh, 'strip height as a share of the video').toBeLessThanOrEqual(0.55)
    expect(s.bottomGap, 'clear of the bottom controls').toBeGreaterThanOrEqual(35)
    expect(s.topGap).toBeGreaterThan(0)
    expect(s.w / s.fw).toBeLessThan(0.15)
  }
})
