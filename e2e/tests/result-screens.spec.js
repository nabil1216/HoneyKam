const { test, expect } = require('@playwright/test')

// Client feedback: Win / Lost / 3-2-1 reset screens - full game-screen size, large, clear.
// The server answer is faked so the round outcome is deterministic.
const WIN = { status: 'Win', awarded: { id: 1, title: 'Samsung Galaxy Tab S9', imageUrl: '/img/logo/diw-card-back.jpg' } }

async function play(page, { outcome, loggedIn }) {
  const stats = { boardLoads: 0 } // how many times the board was (re)loaded from the server
  await page.route('**/Home/GetPlayBoard', async (route) => {
    stats.boardLoads++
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
  return stats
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
  await page.locator('.pb-result-close').click()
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

// Client: "when anyone wins, if we close the prize popup the game board didn't refresh"
// Closing the prize pop-up (for a guest: the login box that follows "YOU WON!") must start a
// fresh round: the board is loaded again, the bottom row is emptied, the cards are re-dealt.
const freshRound = async (page, stats, loadsBefore) => {
  await expect.poll(() => stats.boardLoads, { timeout: 8000 }).toBeGreaterThan(loadsBefore)
  await expect(page.locator('.pb-tray-empty')).toHaveCount(5, { timeout: 8000 })
  await expect(page.locator('.pb-card-flip')).toHaveCount(25, { timeout: 8000 })
  await expect(page.locator('[data-state]')).toHaveCount(0)
}

async function guestWinLoginBox(page) {
  const stats = await play(page, { outcome: { status: 'RequiresLogin' }, loggedIn: false })
  await expect(page.locator('[data-state=teaser]')).toBeVisible()
  await expect(page.locator('#loginModal')).toBeVisible({ timeout: 8000 }) // opens by itself after the teaser
  expect(await page.$$eval('.pb-tray-slot', (s) => s.filter((e) => e.querySelector('img')).length), 'board is still on the finished round').toBe(5)
  return stats
}

test('guest wins: closing the login box (x) starts a fresh round', async ({ page }) => {
  const stats = await guestWinLoginBox(page)
  const before = stats.boardLoads
  await page.locator('#loginModal .am-x').first().click()
  await freshRound(page, stats, before)
})

test('guest wins: closing the login box with Escape starts a fresh round', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no keyboard on touch devices')
  const stats = await guestWinLoginBox(page)
  const before = stats.boardLoads
  await page.keyboard.press('Escape')
  await freshRound(page, stats, before)
})

test('guest wins: clicking outside the login box starts a fresh round', async ({ page }) => {
  const stats = await guestWinLoginBox(page)
  const before = stats.boardLoads
  await page.locator('#loginModal').click({ position: { x: 4, y: 4 } })
  await freshRound(page, stats, before)
})

const WIN_LOGGED_IN = { outcome: WIN, loggedIn: true }

test('logged-in win: the prize pop-up now has a close x, and it starts a fresh round', async ({ page }) => {
  const stats = await play(page, WIN_LOGGED_IN)
  await expect(page.locator('[data-state=win]')).toBeVisible()
  const before = stats.boardLoads
  const x = page.locator('[data-state=win] .pb-result-close')
  await expect(x).toBeVisible()
  // fully inside the board, not cut off
  const r = await rects(page, '[data-state=win]')
  const xb = await x.boundingBox()
  expect(xb.x + xb.width).toBeLessThanOrEqual(r.o.r)
  expect(xb.y).toBeGreaterThanOrEqual(r.o.t)
  await x.click()
  await freshRound(page, stats, before)
})

test('logged-in win: Escape closes the prize pop-up and starts a fresh round', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no keyboard on touch devices')
  const stats = await play(page, WIN_LOGGED_IN)
  await expect(page.locator('[data-state=win]')).toBeVisible()
  const before = stats.boardLoads
  await page.keyboard.press('Escape')
  await freshRound(page, stats, before)
})

test('logged-in win: clicking outside the prize panel closes it and starts a fresh round (clicking the panel does not)', async ({ page }) => {
  const stats = await play(page, WIN_LOGGED_IN)
  const box = page.locator('[data-state=win]')
  await expect(box).toBeVisible()
  const before = stats.boardLoads
  await box.locator('.pb-result-prize-name').click() // inside the panel: stays open
  await expect(box).toBeVisible()
  expect(stats.boardLoads).toBe(before)
  await box.click({ position: { x: 6, y: 6 } })
  await freshRound(page, stats, before)
})

test('logged-in win: Keep Playing still starts a fresh round', async ({ page }) => {
  const stats = await play(page, WIN_LOGGED_IN)
  await expect(page.locator('[data-state=win]')).toBeVisible()
  const before = stats.boardLoads
  await page.locator('[data-state=win]').getByRole('button', { name: /Keep Playing/ }).click()
  await freshRound(page, stats, before)
})

test('no-winner pop-up: Escape also starts the next round at once', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no keyboard on touch devices')
  const stats = await play(page, { outcome: { status: 'Loose' }, loggedIn: true })
  await expect(page.locator('[data-state=lose]')).toBeVisible()
  const before = stats.boardLoads
  await page.keyboard.press('Escape')
  await freshRound(page, stats, before)
})
