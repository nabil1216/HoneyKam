const { test, expect } = require('@playwright/test')

// Client request: chat Send button and emoji (icon) button should be interactive.
// The chat connection is blocked so no real message is ever sent; "logged in" is faked.
async function openChat(page, { loggedIn }) {
  await page.route('**/chatHub**', (r) => r.abort())
  if (loggedIn) {
    await page.route('**/Home/GetAllChatSubmit', async (route) => {
      try {
        const res = await route.fetch()
        const j = JSON.parse(await res.text())
        j.loggedIn = true
        await route.fulfill({ json: j })
      } catch {
        await route.continue().catch(() => {})
      }
    })
  }
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.locator('.send-btn').waitFor()
  await page.locator('.send-btn').scrollIntoViewIfNeeded()
  await page.waitForTimeout(800)
}

const style = (loc, props) => loc.evaluate((e, ps) => { const c = getComputedStyle(e); return Object.fromEntries(ps.map((p) => [p, c[p]])) }, props)

test('send button: glows, grows and the plane tilts on hover (desktop)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover only')
  await openChat(page, { loggedIn: false })
  const send = page.locator('.send-btn')
  const before = await style(send, ['backgroundColor', 'boxShadow', 'transform'])
  const b = await send.boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.waitForTimeout(450)
  const hov = await style(send, ['backgroundColor', 'boxShadow', 'transform'])
  expect(hov.backgroundColor).not.toBe(before.backgroundColor)
  expect(hov.boxShadow).toContain('rgba(255, 192, 0')
  expect(hov.transform).not.toBe('none')
  expect((await style(send.locator('i'), ['transform'])).transform).not.toBe('none')
})

test('emoji button: glows on hover and stays lit while the picker is open (desktop)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover only')
  await openChat(page, { loggedIn: false })
  const emo = page.locator('.emoji-btn')
  const rest = await style(emo, ['filter', 'color'])
  expect(rest.filter).toBe('none')
  const b = await emo.boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.waitForTimeout(400)
  expect((await style(emo, ['filter'])).filter).toContain('drop-shadow')
  await emo.click()
  await page.mouse.move(300, 300)
  await page.waitForTimeout(400)
  await expect(emo).toHaveAttribute('aria-expanded', 'true')
  expect((await style(emo, ['filter'])).filter, 'lit while picker open').toContain('drop-shadow')
  await expect(page.locator('.emoji-picker')).toBeVisible()
  await emo.click()
  await expect(emo).toHaveAttribute('aria-expanded', 'false')
})

test('send button: "ready" pulse only when there is text; plane flies when a message is sent', async ({ page }) => {
  await openChat(page, { loggedIn: true })
  const send = page.locator('.send-btn')
  const input = page.locator('.massege-input')
  await expect(send).not.toHaveClass(/send-btn-ready/)
  await input.fill('   ')
  await expect(send).not.toHaveClass(/send-btn-ready/)
  await input.fill('hello')
  await expect(send).toHaveClass(/send-btn-ready/)
  // watch for the fly state from inside the page, so a slow machine can't miss the 0.65s window
  await send.evaluate((btn) => {
    window.__fly = null
    new MutationObserver(() => {
      if (btn.classList.contains('send-btn-fly') && !window.__fly) window.__fly = getComputedStyle(btn.querySelector('i')).animationName
    }).observe(btn, { attributes: true, attributeFilter: ['class'] })
  })
  await send.click()
  await expect.poll(() => page.evaluate(() => window.__fly), { timeout: 5000 }).toBe('send-plane-fly')
  await expect(input).toHaveValue('')
  await expect(send).not.toHaveClass(/send-btn-fly/, { timeout: 3000 })
  // nothing typed: clicking does not fire the animation
  await send.click()
  await expect(send).not.toHaveClass(/send-btn-fly/)
})

test('send button: still asks guests to log in (no fly)', async ({ page }) => {
  await openChat(page, { loggedIn: false })
  await page.locator('.massege-input').fill('hi')
  await page.locator('.send-btn').click()
  await expect(page.locator('#loginModal.show, #loginModal.in').first()).toBeVisible()
  await expect(page.locator('.send-btn')).not.toHaveClass(/send-btn-fly/)
})

test('chat buttons: press feedback exists for touch', async ({ page }) => {
  await openChat(page, { loggedIn: false })
  const has = await page.evaluate(() => {
    const sels = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].flatMap((r) => r.selectorText ? [r.selectorText] : []) } catch { return [] } })
    return ['.send-btn:active', '.emoji-btn:active'].every((k) => sels.some((x) => x.includes(k)))
  })
  expect(has).toBe(true)
})
