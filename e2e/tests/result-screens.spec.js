const { test, expect } = require('@playwright/test')

// Client feedback: Win / Lost / 3-2-1 reset screens - full game-screen size, large, clear.
// The server answer is faked so the round outcome is deterministic.
const WIN = { status: 'Win', awarded: { id: 1, title: 'Samsung Galaxy Tab S9', imageUrl: '/img/logo/diw-card-back.jpg' } }

async function play(page, { outcome, loggedIn }) {
  await page.route('**/Home/GetPlayBoard', async (route) => {
    try {
      const res = await route.fetch()
      const j = JSON.parse(await res.text())
      j.loggedIn = loggedIn
      await route.fulfill({ json: j })
    } catch {
      await route.continue().catch(() => {})
    }
  })
  await page.route('**/Home/playinsert', (route) => route.fulfill({ json: outcome }))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.waitForSelector('.pb-card-flip')
  await page.waitForTimeout(1500)
  const touch = await page.evaluate(() => matchMedia('(hover: none)').matches)
  const cards = page.locator('.pb-card-flip')
  for (let i = 0; i < 5; i++) {
    await cards.nth(i).scrollIntoViewIfNeeded()
    if (touch) await cards.nth(i).tap()
    else await cards.nth(i).dblclick()
    await page.waitForTimeout(120)
  }
}

const rects = (page, sel) => page.evaluate((s) => {
  const o = document.querySelector(s).getBoundingClientRect()
  const root = document.querySelector('.pb-root').getBoundingClientRect()
  const inner = document.querySelector(s + ' .pb-result').getBoundingClientRect()
  return { o: { t: o.top, l: o.left, r: o.right, b: o.bottom }, root: { t: root.top, l: root.left, r: root.right, b: root.bottom }, inner: { t: inner.top, l: inner.left, r: inner.right, b: inner.bottom } }
}, sel)

test('no-winner screen: fills the whole game board, big and fully inside it (guest)', async ({ page }) => {
  await play(page, { outcome: { status: 'Loose' }, loggedIn: false })
  const box = page.locator('[data-state=lose]')
  await expect(box).toBeVisible()
  const r = await rects(page, '[data-state=lose]')
  for (const [k, tol] of [['t', 1], ['l', 1], ['r', 1], ['b', 1]]) expect(Math.abs(r.o[k] - r.root[k]), `overlay edge ${k} matches the board`).toBeLessThanOrEqual(tol)
  // everything stays inside the board - nothing cut off
  expect(r.inner.t).toBeGreaterThanOrEqual(r.o.t)
  expect(r.inner.b).toBeLessThanOrEqual(r.o.b)
  expect(r.inner.l).toBeGreaterThanOrEqual(r.o.l)
  expect(r.inner.r).toBeLessThanOrEqual(r.o.r)
  const m = await page.evaluate(() => ({
    title: parseFloat(getComputedStyle(document.querySelector('.pb-result-title')).fontSize),
    ring: document.querySelector('.pb-result-ring').getBoundingClientRect().width,
    bg: getComputedStyle(document.querySelector('[data-state=lose]')).backgroundImage,
  }))
  expect(m.title).toBeGreaterThanOrEqual(24)
  expect(m.ring).toBeGreaterThanOrEqual(110)
  await expect(page.getByRole('button', { name: 'Enter' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Join' })).toBeVisible()
})

test('countdown: READY, 3, 2, 1 then the round resets and the tray is emptied', async ({ page }) => {
  await play(page, { outcome: { status: 'Loose' }, loggedIn: true })
  await expect(page.locator('[data-state=lose]')).toBeVisible()
  const seen = []
  const start = Date.now()
  while (Date.now() - start < 7500) {
    const t = await page.locator('.pb-result-num').first().textContent({ timeout: 500 }).catch(() => null)
    if (t && seen[seen.length - 1] !== t) seen.push(t)
    if (t === null) break
    await page.waitForTimeout(150)
  }
  expect(seen).toEqual(['READY', '3', '2', '1'])
  await expect(page.locator('[data-state=lose]')).toHaveCount(0)
  await expect(page.locator('.pb-tray-empty')).toHaveCount(5)
})

test('"Play now" skips the wait and resets at once; close (x) does too', async ({ page }) => {
  await play(page, { outcome: { status: 'Loose' }, loggedIn: true })
  await expect(page.locator('[data-state=lose]')).toBeVisible()
  await page.getByRole('button', { name: 'Play now' }).click()
  await expect(page.locator('[data-state=lose]')).toHaveCount(0)
  await expect(page.locator('.pb-tray-empty')).toHaveCount(5)
  // and the same via the close button on the next round (board reloads and re-deals first)
  await page.waitForSelector('.pb-card-flip')
  await page.waitForTimeout(1800)
  for (let i = 0; i < 5; i++) {
    const c = page.locator('.pb-card-flip').nth(i)
    if (await page.evaluate(() => matchMedia('(hover: none)').matches)) await c.tap(); else await c.dblclick()
    await page.waitForTimeout(120)
  }
  await expect(page.locator('[data-state=lose]')).toBeVisible()
  await page.getByTitle('Close').click()
  await expect(page.locator('[data-state=lose]')).toHaveCount(0)
})

test('win screen: prize shown big with Claim Prize / Keep Playing, all inside the board', async ({ page }) => {
  await play(page, { outcome: WIN, loggedIn: true })
  const box = page.locator('[data-state=win]')
  await expect(box).toBeVisible()
  const r = await rects(page, '[data-state=win]')
  expect(r.inner.t).toBeGreaterThanOrEqual(r.o.t)
  expect(r.inner.b).toBeLessThanOrEqual(r.o.b)
  expect(r.inner.l).toBeGreaterThanOrEqual(r.o.l)
  expect(r.inner.r).toBeLessThanOrEqual(r.o.r)
  await expect(box.getByText('CONGRATULATIONS!')).toBeVisible()
  await expect(box.getByText('Samsung Galaxy Tab S9').first()).toBeVisible()
  await expect(box.getByRole('link', { name: 'Claim Prize' })).toBeVisible()
  const img = await box.locator('.pb-result-prize-img').boundingBox()
  expect(img.width).toBeGreaterThanOrEqual(100)
  await box.getByRole('button', { name: /Keep Playing/ }).click()
  await expect(page.locator('[data-state=win]')).toHaveCount(0)
})

test('win teaser for a guest says YOU WON and is a distinct (gold) screen', async ({ page }) => {
  await play(page, { outcome: { status: 'RequiresLogin' }, loggedIn: false })
  const box = page.locator('[data-state=teaser]')
  await expect(box).toBeVisible()
  await expect(box.getByText('YOU WON!')).toBeVisible()
  const color = await box.locator('.pb-result-title').evaluate((e) => getComputedStyle(e).color)
  expect(color).toBe('rgb(255, 192, 0)')
})
