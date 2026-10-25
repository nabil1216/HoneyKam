// TEMP-TEST-RULE: tests for the temporary "every 3rd round is a win" client-test rule.
// Delete this file together with the rule (see DRAGINWIN.WEB/Extensions/TempTestRule.cs).
const { test, expect } = require('@playwright/test')

// Real endpoint, real (local) database: guests only, so no Play rows are written,
// only the shared turn counter advances - same as any normal round.
async function rounds(request, n) {
  const board = await (await request.get('/Home/GetPlayBoard')).json()
  const ids = board.board.slice(0, 5).map((c) => c.id)
  const out = []
  for (let i = 0; i < n; i++) {
    const res = await request.post('/Home/playinsert', { data: { advertisementIds: ids } })
    expect(res.status()).toBe(200)
    out.push((await res.json()).status)
  }
  return out
}

test('every 3rd round of a session is a win (3, 6, 9, 12), the rest follow the normal algorithm', async ({ request }) => {
  const s = await rounds(request, 12)
  // a guest's win is "RequiresLogin" (login prompt after the teaser), a logged-in win is "Win"
  const isWin = (x) => x === 'RequiresLogin' || x === 'Win'
  for (const r of [3, 6, 9, 12]) expect(isWin(s[r - 1]), `round ${r} is a win (got ${s[r - 1]})`).toBe(true)
  // the other rounds are decided by the real algorithm: almost always a loss
  // (a natural prize turn can land on one of them, so don't demand all 8)
  const others = s.filter((_, i) => (i + 1) % 3 !== 0)
  expect(others.filter((x) => x === 'Loose').length, `others: ${others.join(',')}`).toBeGreaterThanOrEqual(6)
})

test('the count is per session: a brand-new player starts again at round 1', async ({ playwright, baseURL }) => {
  const a = await playwright.request.newContext({ baseURL })
  const b = await playwright.request.newContext({ baseURL })
  const sa = await rounds(a, 3)
  const sb = await rounds(b, 3)
  for (const s of [sa, sb]) expect(['RequiresLogin', 'Win']).toContain(s[2])
  await a.dispose()
  await b.dispose()
})

test('the win screen appears on the 3rd round when playing the real game in the browser', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop flow; the touch flow is covered by touch-drag.spec.js')
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.waitForSelector('.pb-card-flip')
  await page.waitForTimeout(1800)
  const play = async () => {
    for (let i = 0; i < 5; i++) { await page.locator('.pb-card-flip').nth(i).dblclick(); await page.waitForTimeout(120) }
  }
  for (const round of [1, 2]) {
    await play()
    // not a forced win: either the no-winner screen (normal) or - very rarely - a natural prize turn
    await expect(page.locator('[data-state=lose], [data-state=teaser], [data-state=win]').first()).toBeVisible({ timeout: 8000 })
    if (await page.locator('[data-state=lose]').count()) {
      await page.getByRole('button', { name: 'Play now' }).click()
      await page.waitForSelector('.pb-card-flip')
      await page.waitForTimeout(1800)
    } else {
      test.skip(true, `round ${round} hit a natural prize turn on this database - rerun`)
    }
  }
  await play()
  await expect(page.locator('[data-state=teaser], [data-state=win]').first(), 'round 3 shows the win screen').toBeVisible({ timeout: 8000 })
})
