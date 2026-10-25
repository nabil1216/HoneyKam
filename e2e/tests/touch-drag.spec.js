const { test, expect } = require('@playwright/test')

// Client: "On the mobile version the drag feature (manually with thumb) doesn't work or is unavailable
// (it's click only)... possible to have a manual drag as well (same as on website)... I like the option
// of having both options for players."
// Touch: press and hold a card to lift it, slide it onto the bottom row, let go. Tap still picks.

// The shop's server answer is never needed: a full row of picks would auto-submit, so we only ever pick 1-2 cards.
async function openBoard(page) {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.waitForSelector('.pb-card-flip')
  await page.waitForTimeout(1800)
}

const centre = async (loc) => {
  await loc.scrollIntoViewIfNeeded()
  const b = await loc.boundingBox()
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}
const filledSlots = (page) => page.$$eval('.pb-tray-slot', (s) => s.map((e, i) => (e.querySelector('img') ? i : -1)).filter((i) => i >= 0))

// real finger via DevTools protocol: down, optional hold, move in steps, optional pause, up
async function finger(page, steps, { hold = 0, release = true } = {}) {
  const cdp = await page.context().newCDPSession(page)
  const [first, ...rest] = steps
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: first.x, y: first.y }] })
  if (hold) await page.waitForTimeout(hold)
  for (const p of rest) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x, y: p.y }] })
    await page.waitForTimeout(25)
  }
  return {
    cdp,
    up: () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
  }
}
const lineTo = (a, b, n = 8) => Array.from({ length: n }, (_, i) => ({ x: a.x + ((b.x - a.x) * (i + 1)) / n, y: a.y + ((b.y - a.y) * (i + 1)) / n }))

test('thumb drag: hold a card, slide it onto the bottom row, it lands in its own column slot', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch devices')
  await openBoard(page)
  const card = page.locator('.pb-card-front-face').nth(2) // row 0, column 2
  const from = await centre(card)
  const slot = page.locator('.pb-tray-slot').nth(0) // a DIFFERENT slot than its column (2) on purpose; slot 0 is never under the floating mini-player
  const to = await centre(slot)
  const scrollBefore = await page.evaluate(() => document.querySelector('.play-row')?.scrollTop ?? 0)

  const f = await finger(page, [from, ...lineTo(from, to)], { hold: 450 })
  // while dragging: a ghost follows the finger, the target slot lights up, the card is dimmed
  await expect(page.locator('.pb-touch-ghost')).toHaveCount(1)
  await expect(page.locator('.pb-tray-slot-over')).toHaveCount(1)
  await expect(card).toHaveClass(/pb-card-lifted/)
  await f.up()

  await expect(page.locator('.pb-touch-ghost')).toHaveCount(0)
  expect(await filledSlots(page), 'lands in the card\'s own column (2), not the slot it was dropped on').toEqual([2])
  expect(await page.evaluate(() => document.querySelector('.play-row')?.scrollTop ?? 0), 'the page did not scroll while dragging').toBe(scrollBefore)
})

test('thumb drag: letting go anywhere else cancels, nothing is picked', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch devices')
  await openBoard(page)
  const from = await centre(page.locator('.pb-card-front-face').nth(1))
  const away = { x: from.x, y: from.y + 30 } // still on the board, not on the bottom row
  const f = await finger(page, [from, ...lineTo(from, away, 4)], { hold: 450 })
  await expect(page.locator('.pb-touch-ghost')).toHaveCount(1)
  await f.up()
  await expect(page.locator('.pb-touch-ghost')).toHaveCount(0)
  expect(await filledSlots(page)).toEqual([])
})

test('a quick swipe that starts on a card is a swipe (page scroll), not a drag or a pick', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch devices')
  await openBoard(page)
  const from = await centre(page.locator('.pb-card-front-face').nth(3))
  const f = await finger(page, [from, ...lineTo(from, { x: from.x, y: from.y + 60 }, 4)], { hold: 0 })
  await expect(page.locator('.pb-touch-ghost')).toHaveCount(0)
  await f.up()
  await page.waitForTimeout(500)
  expect(await filledSlots(page)).toEqual([])
})

test('tap still picks a card (both options available)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch devices')
  await openBoard(page)
  const c = await centre(page.locator('.pb-card-front-face').nth(4))
  await page.touchscreen.tap(c.x, c.y)
  await expect.poll(() => filledSlots(page)).toEqual([4])
})

test('website (mouse) drag and drop still works', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse devices')
  await openBoard(page)
  await page.locator('.pb-card-front-face').nth(1).dragTo(page.locator('.pb-tray-slot').nth(3))
  await expect.poll(() => filledSlots(page)).toEqual([1])
})
