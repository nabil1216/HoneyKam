const { test, expect } = require('@playwright/test')

// Header search box (every page): products / channels / people, keyboard friendly,
// collapses to a magnifier button on phones. Uses whatever products the site really has.

let term // a few letters of a real product title, so a hit is guaranteed

test.beforeAll(async ({ request }) => {
  const board = await (await request.get('/Home/GetPlayBoard')).json()
  const title = (board.board[0] && board.board[0].title) || ''
  term = title.replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, 4)
})

test.beforeEach(async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
})

// phones show only the magnifier until it is tapped
async function openSearch(page) {
  const toggle = page.locator('#hk-search-toggle')
  if (await toggle.isVisible()) await toggle.click()
  const input = page.locator('#hk-search-input')
  await expect(input).toBeVisible()
  return input
}

const panel = (page) => page.locator('#hk-search-panel')
const rows = (page) => page.locator('#hk-search-panel .hk-search-item')

test('API: under 2 letters returns nothing, a real term finds products', async ({ request }) => {
  const none = await (await request.get('/Home/Search?q=a')).json()
  expect([none.products.length, none.channels.length, none.people.length]).toEqual([0, 0, 0])
  const hit = await (await request.get(`/Home/Search?q=${encodeURIComponent(term)}`)).json()
  expect(hit.products.length).toBeGreaterThan(0)
  expect(hit.products.length).toBeLessThanOrEqual(5)
  expect(hit.products[0].url).toMatch(/^\/Blog\/ProductTitle\/\d+$/)
})

test('API: a hostile or very long query is harmless', async ({ request }) => {
  for (const q of ['<script>alert(1)</script>', "'; DROP TABLE Users;--", 'x'.repeat(500), '%']) {
    const res = await request.get(`/Home/Search?q=${encodeURIComponent(q)}`)
    expect(res.status()).toBe(200)
  }
})

test('layout: search sits in the header row and does not make it taller or overflow the page', async ({ page }) => {
  const m = await page.evaluate(() => {
    const h = document.querySelector('#sticky-header').getBoundingClientRect()
    const s = document.querySelector('#hk-search').getBoundingClientRect()
    const a = document.querySelector('.header-action').getBoundingClientRect()
    return {
      headerH: h.height, searchH: s.height, searchBottom: s.bottom, headerBottom: h.bottom,
      overlapsActions: s.right > a.left + 1,
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  expect(m.searchH).toBeLessThanOrEqual(34)
  expect(m.headerH).toBeLessThan(50) // slim header, same as before
  expect(m.searchBottom).toBeLessThanOrEqual(m.headerBottom)
  expect(m.overlapsActions).toBe(false)
  expect(m.over).toBeLessThanOrEqual(0)
})

test('typing shows grouped results; one letter shows nothing', async ({ page }) => {
  const input = await openSearch(page)
  await input.fill('a')
  await page.waitForTimeout(500)
  await expect(panel(page)).toBeHidden()
  await input.fill(term)
  await expect(rows(page).first()).toBeVisible()
  await expect(panel(page).locator('.hk-search-group', { hasText: 'Products' })).toBeVisible()
})

test('no match says "Nothing found"', async ({ page }) => {
  const input = await openSearch(page)
  await input.fill('zzqxjvk9')
  await expect(panel(page)).toContainText('Nothing found')
})

test('clear (x) empties the box and closes the list', async ({ page }) => {
  const input = await openSearch(page)
  await input.fill(term)
  await expect(rows(page).first()).toBeVisible()
  await page.locator('#hk-search-clear').click()
  await expect(input).toHaveValue('')
  await expect(panel(page)).toBeHidden()
})

test('arrow keys move the highlight, Enter opens that result', async ({ page }) => {
  const input = await openSearch(page)
  await input.fill(term)
  await expect(rows(page).first()).toBeVisible()
  await input.press('ArrowDown')
  await expect(rows(page).first()).toHaveClass(/sel/)
  const href = await rows(page).first().getAttribute('href')
  await input.press('Enter')
  await page.waitForURL(`**${href}`)
})

test('Enter with no highlight opens the first result', async ({ page }) => {
  const input = await openSearch(page)
  await input.fill(term)
  await expect(rows(page).first()).toBeVisible()
  const href = await rows(page).first().getAttribute('href')
  await input.press('Enter')
  await page.waitForURL(`**${href}`)
})

test('clicking a product result opens its product page', async ({ page }) => {
  const input = await openSearch(page)
  await input.fill(term)
  const link = panel(page).locator('a[href^="/Blog/ProductTitle/"]').first()
  await expect(link).toBeVisible()
  await link.click()
  await expect(page).toHaveURL(/\/Blog\/ProductTitle\/\d+/)
})

test('Esc clears the text first; clicking outside closes the list', async ({ page }) => {
  const input = await openSearch(page)
  await input.fill(term)
  await expect(rows(page).first()).toBeVisible()
  await input.press('Escape')
  await expect(input).toHaveValue('')
  await expect(panel(page)).toBeHidden()
  // on phones Esc also folds the box back to the magnifier, so open it again
  const again = await openSearch(page)
  await again.fill(term)
  await expect(rows(page).first()).toBeVisible()
  await page.locator('.play-row').click({ position: { x: 5, y: 5 }, force: true })
  await expect(panel(page)).toBeHidden()
})

test('result text is never injected as HTML', async ({ page }) => {
  await page.route('**/Home/Search*', (r) =>
    r.fulfill({
      json: {
        products: [{ id: 1, title: '<img src=x onerror="window.__xss=1">', imageUrl: '/img/images/featured_game_thumb01.jpg', url: '/Blog/ProductTitle/1' }],
        channels: [], people: [],
      },
    }))
  const input = await openSearch(page)
  await input.fill('anything')
  await expect(rows(page).first()).toBeVisible()
  await expect(rows(page).first()).toContainText('<img src=x')
  expect(await page.evaluate(() => window.__xss)).toBeUndefined()
})

test('phones: only a magnifier at first; tapping opens the box over the header, results fit the screen', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) > 575, 'phone layout only')
  await expect(page.locator('.hk-search-box')).toBeHidden()
  await expect(page.locator('#hk-search-toggle')).toBeVisible()
  const w = await page.locator('#hk-search-toggle').boundingBox()
  expect(w.width).toBeLessThanOrEqual(34)
  await page.locator('#hk-search-toggle').click()
  const input = page.locator('#hk-search-input')
  await expect(input).toBeFocused()
  await input.fill(term)
  await expect(rows(page).first()).toBeVisible()
  const box = await panel(page).boundingBox()
  const vw = page.viewportSize().width
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(vw)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  // closing: Esc twice (clear, then collapse) brings the magnifier back
  await input.press('Escape')
  await input.press('Escape')
  await expect(page.locator('#hk-search-toggle')).toBeVisible()
})

test('search is available on other pages too (shared header)', async ({ page }) => {
  await page.goto('/Account/Instructions', { waitUntil: 'networkidle' })
  const input = await openSearch(page)
  await input.fill(term)
  await expect(rows(page).first()).toBeVisible()
})
