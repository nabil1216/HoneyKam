const { test, expect } = require('@playwright/test')

// Client: "Video Pop-Up is restricted to the domain page only; want it to overlay the
// whole screen so it can be viewed with other apps/tabs open".
// Real Picture-in-Picture (Chrome/Edge on https/localhost) already does that; browsers
// without it (Firefox, Safari, the http IP address) now get a separate popup window on
// desktop instead of a box trapped inside the page. Phones keep the in-page box.

async function load(page, { noPip }) {
  if (noPip) await page.addInitScript(() => { delete window.documentPictureInPicture })
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.locator('.pop-out-btn').waitFor()
  await page.waitForTimeout(800)
}

test('no Picture-in-Picture (http / Firefox / Safari): Pop-Up opens its own window with the player', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones keep the in-page window')
  await load(page, { noPip: true })
  expect(await page.evaluate(() => 'documentPictureInPicture' in window)).toBe(false)
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.locator('.pop-out-btn').click()])
  await popup.waitForLoadState('domcontentloaded')
  await expect(popup.locator('iframe')).toHaveCount(1)
  expect(await popup.title()).toContain('DragInWin')
  // the page itself shows the placeholder (stream is playing in the other window), not a second copy
  await expect(page.getByText('Playing in Pop-Up')).toBeVisible()
  await expect(page.locator('.player-iframe')).toHaveCount(0)
  // "Return" brings it back and closes the window
  await page.locator('.pop-out-return-btn').click()
  await expect(page.locator('.player-iframe')).toHaveCount(1)
  await expect.poll(() => popup.isClosed()).toBe(true)
})

test('closing the popup window by hand puts the player back on the page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones keep the in-page window')
  await load(page, { noPip: true })
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.locator('.pop-out-btn').click()])
  await popup.waitForLoadState('domcontentloaded')
  await popup.close()
  await expect(page.locator('.player-iframe')).toHaveCount(1, { timeout: 5000 })
  await expect(page.getByText('Playing in Pop-Up')).toHaveCount(0)
  // and it can be popped out again afterwards
  const [again] = await Promise.all([page.waitForEvent('popup'), page.locator('.pop-out-btn').click()])
  await again.waitForLoadState('domcontentloaded')
  await expect(again.locator('iframe')).toHaveCount(1)
})

test('popup is closed when the main page is left', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones keep the in-page window')
  await load(page, { noPip: true })
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.locator('.pop-out-btn').click()])
  await popup.waitForLoadState('domcontentloaded')
  await page.goto('/Account/Help')
  await expect.poll(() => popup.isClosed(), { timeout: 5000 }).toBe(true)
})

test('with Picture-in-Picture available, the real always-on-top window is still used', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'desktop browser feature')
  await load(page, { noPip: false })
  test.skip(!(await page.evaluate(() => 'documentPictureInPicture' in window)), 'this browser has no Document PiP')
  const before = context.pages().length
  await page.locator('.pop-out-btn').click()
  await expect.poll(() => context.pages().length).toBeGreaterThan(before)
  await expect(page.getByText('Playing in Pop-Up')).toBeVisible()
  await expect(page.locator('.player-floating')).toHaveCount(0)
})

test('phones: Pop-Up stays an in-page floating window (no new browser window)', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, 'phone/touch only')
  await load(page, { noPip: true })
  const before = context.pages().length
  await page.evaluate(() => document.querySelector('.pop-out-btn').click())
  await expect(page.locator('.player-floating')).toHaveCount(1)
  expect(context.pages().length).toBe(before)
})
