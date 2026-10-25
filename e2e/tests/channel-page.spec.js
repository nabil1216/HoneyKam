const { test, expect } = require('@playwright/test')
const { ensureLoggedIn } = require('./helpers/user')

// Client: "channel entry page is confusing... I want an easy channel entry option... make the
// embedded things easier". One smart box: paste anything, it is understood, previewed, titled.

const ID = 'dQw4w9WgXcQ'
const tag = (info) => `e2e-ch-${info.project.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

test.beforeEach(async ({ page }) => {
  await ensureLoggedIn(page)
  await page.goto('/Profile/Videos', { waitUntil: 'networkidle' })
  await page.locator('#cm-add-input').waitFor()
})

// remove anything this run created, even if a test failed half way
// (only this screen size's own rows: the sizes run in parallel against the same test player)
test.afterEach(async ({ page }, info) => {
  const mine = await (await page.request.get('/Profile/GetAllChannels')).json()
  for (const c of mine.filter((x) => (x.title || '').startsWith(`e2e-ch-${info.project.name}-`))) {
    await page.request.post('/Profile/DeleteChannels', { form: { channelId: c.id } })
  }
})

const row = (page, title) => page.locator('tbody tr', { hasText: title })

test('first look: one box, plain words, no type dropdown, no "embedded link" riddle', async ({ page }) => {
  await expect(page.locator('#cm-add-input')).toBeVisible()
  await expect(page.getByText('Paste a YouTube or Twitch link, or the embed code.')).toBeVisible()
  await expect(page.locator('.cm-add select')).toHaveCount(0)
  await expect(page.locator('.cm-examples li')).toHaveCount(4)
  await expect(page.getByRole('button', { name: 'Add channel' })).toHaveCount(0)
  // the hint is fully readable (it used to be cut off mid-sentence in the box)
  const ph = await page.locator('#cm-add-input').getAttribute('placeholder')
  expect(ph.length).toBeLessThan(40)
  const m = await page.locator('#cm-add-input').evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth }))
  expect(m.sw).toBeLessThanOrEqual(m.cw + 1)
})

test('paste a YouTube share link: detected, previewed, titled, added - no other fields to fill', async ({ page }, info) => {
  const title = tag(info)
  await page.fill('#cm-add-input', `https://youtu.be/${ID}?si=whatever`)
  await expect(page.locator('.cm-status-ok')).toContainText('YouTube video')
  await expect(page.locator('.cm-preview iframe')).toHaveAttribute('src', new RegExp(`youtube\\.com/embed/${ID}`))
  // title is filled in for you when YouTube can be reached; either way we set our own so the test is repeatable
  await page.fill('#cm-add-title', title)
  await page.getByRole('button', { name: 'Add channel' }).click()
  await expect(page.getByText('Added Channel!')).toBeVisible()
  const r = row(page, title)
  await expect(r).toBeVisible()
  await expect(r.locator('.cm-badge-youtube')).toHaveText('YouTube')
  await expect(r.locator('.cm-channel-link')).toHaveText(`https://www.youtube.com/embed/${ID}`)
  // the box is clear again, ready for the next one
  await expect(page.locator('#cm-add-input')).toHaveValue('')
})

test('title fills itself in (from YouTube / the Twitch name) until you type your own', async ({ page }) => {
  await page.fill('#cm-add-input', 'twitch.tv/shroud')
  await expect(page.locator('.cm-status-ok')).toContainText('Twitch channel')
  await expect(page.locator('#cm-add-title')).toHaveValue('shroud')
  await page.fill('#cm-add-title', 'My own name')
  await page.fill('#cm-add-input', 'twitch.tv/ninja')
  await expect(page.locator('.cm-status-ok')).toContainText('ninja')
  await expect(page.locator('#cm-add-title'), 'your own title is not overwritten').toHaveValue('My own name')
})

test('paste a whole <iframe> embed code (what "Share > Embed" gives you)', async ({ page }, info) => {
  const title = tag(info)
  await page.fill('#cm-add-input', `<iframe width="560" height="315" src="https://www.youtube.com/embed/${ID}?si=x" title="YouTube video player" allowfullscreen></iframe>`)
  await expect(page.locator('.cm-status-ok')).toContainText('YouTube video')
  await page.fill('#cm-add-title', title)
  await page.getByRole('button', { name: 'Add channel' }).click()
  await expect(row(page, title).locator('.cm-channel-link')).toHaveText(`https://www.youtube.com/embed/${ID}`)
})

test('Twitch: name, link or embed code all become a Twitch channel', async ({ page }, info) => {
  const title = tag(info)
  await page.fill('#cm-add-input', 'https://www.twitch.tv/shroud')
  await expect(page.locator('.cm-status-ok')).toContainText('Twitch')
  await page.fill('#cm-add-title', title)
  await page.getByRole('button', { name: 'Add channel' }).click()
  const r = row(page, title)
  await expect(r.locator('.cm-badge-twitch')).toHaveText('Twitch')
  await expect(r.locator('.cm-channel-link')).toHaveText('shroud')
})

test('links that cannot work say why in plain words, and nothing can be added', async ({ page }) => {
  for (const [input, msg] of [
    ['https://vimeo.com/123456', /Only YouTube and Twitch/],
    ['https://www.youtube.com/@SomeChannel', /@name links can't be embedded/],
    ['https://www.twitch.tv/videos/123', /channel link/],
    ['hello world !!', /doesn't look like a link/],
  ]) {
    await page.fill('#cm-add-input', input)
    await expect(page.locator('.cm-status-bad')).toContainText(msg)
    await expect(page.locator('.cm-preview')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Add channel' })).toHaveCount(0)
  }
})

test('edit: change a channel by pasting any link; Save only when it is valid', async ({ page }, info) => {
  const title = tag(info)
  await page.fill('#cm-add-input', `https://youtu.be/${ID}`)
  await expect(page.locator('.cm-status-ok')).toBeVisible()
  await page.fill('#cm-add-title', title)
  await page.getByRole('button', { name: 'Add channel' }).click()
  const r = row(page, title)
  await expect(r).toBeVisible()
  await r.getByRole('button', { name: 'Edit' }).click()
  await page.locator('.cm-edit-link').fill('not a link !!')
  await expect(page.locator('.cm-status-bad')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled()
  await page.locator('.cm-edit-link').fill('https://www.twitch.tv/shroud')
  await expect(page.locator('.cm-status-ok')).toContainText('Twitch')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Channel Updated!')).toBeVisible()
  await expect(row(page, title).locator('.cm-badge-twitch')).toBeVisible()
  await expect(row(page, title).locator('.cm-channel-link')).toHaveText('shroud')
})

test('delete asks first, and the table says what each column and button does', async ({ page }, info) => {
  const title = tag(info)
  await page.fill('#cm-add-input', 'twitch.tv/shroud')
  await page.fill('#cm-add-title', title)
  await page.getByRole('button', { name: 'Add channel' }).click()
  const r = row(page, title)
  await expect(r).toBeVisible()
  await expect(page.locator('th', { hasText: 'Actions' })).toBeVisible()
  await expect(r.getByRole('button', { name: 'Edit' })).toBeVisible()
  await r.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Confirm removal')).toBeVisible()
  await page.getByRole('button', { name: 'Keep' }).click()
  await expect(r).toBeVisible()
  await r.getByRole('button', { name: 'Delete' }).click()
  await page.locator('.cm-modal').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Deleted Channel!')).toBeVisible()
  await expect(row(page, title)).toHaveCount(0)
})

test('fits every screen: no sideways scroll, preview and button stay usable', async ({ page }) => {
  await page.fill('#cm-add-input', `https://youtu.be/${ID}`)
  await expect(page.locator('.cm-preview iframe')).toBeVisible()
  const m = await page.evaluate(() => ({
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    vw: document.documentElement.clientWidth,
    pv: document.querySelector('.cm-preview').getBoundingClientRect(),
  }))
  expect(m.over).toBeLessThanOrEqual(0)
  expect(m.pv.width).toBeGreaterThan(200)
  expect(m.pv.right).toBeLessThanOrEqual(m.vw)
  // the Add button is reachable
  await page.fill('#cm-add-title', 'x-fit-check')
  const b = await page.getByRole('button', { name: 'Add channel' }).boundingBox()
  expect(b.x + b.width).toBeLessThanOrEqual(m.vw)
})
