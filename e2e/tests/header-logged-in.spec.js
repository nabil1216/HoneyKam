const { test, expect } = require('@playwright/test')
const { ensureLoggedIn } = require('./helpers/user')

// Client: "logout button looks odd, icon and everything need an interactive button".
// Signed-in header = Profile + menu (Logout is in the menu), same family as the logged-out header.
// (The profile picture button was removed for now - Profile is in the menu.)

test.beforeEach(async ({ page }, info) => {
  await ensureLoggedIn(page, info.project.name)
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.locator('.header-profile-btn').waitFor()
})

const box = (page, sel) => page.locator(sel).first().boundingBox()

test('Profile and menu are 32px buttons in a row with an even gap, nothing overlaps the logos', async ({ page }) => {
  const profile = await box(page, '.header-combo-btn .header-profile-btn')
  const menu = await box(page, '.header-combo-btn .header-icon-menu')
  for (const [n, b] of [['profile', profile], ['menu', menu]]) expect(Math.round(b.height), `${n} height`).toBe(32)
  expect(menu.x - (profile.x + profile.width), 'gap profile-menu').toBeGreaterThanOrEqual(6)
  const m = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth
    const logoRight = Math.max(...[...document.querySelectorAll('.logo img, .logo a, .logo')].map((e) => e.getBoundingClientRect().right))
    const logoLeft = document.querySelector('.logo img').getBoundingClientRect().left
    const act = document.querySelector('.header-action').getBoundingClientRect()
    return { vw, logoRight, logoLeft, actRight: act.right, over: document.documentElement.scrollWidth - vw }
  })
  expect(profile.x, 'clear of the logos').toBeGreaterThan(m.logoRight)
  expect(menu.x + menu.width).toBeLessThanOrEqual(m.vw)
  expect(m.over).toBeLessThanOrEqual(0)
  expect(Math.abs(m.logoLeft - (m.vw - m.actRight)), 'same inset left and right').toBeLessThanOrEqual(2)
})

test('the profile picture button is gone (Profile lives in the menu)', async ({ page }) => {
  await expect(page.locator('.header-avatar-btn')).toHaveCount(0)
  await expect(page.locator('.header-combo-btn img')).toHaveCount(0)
})

test('Profile is a real link with an icon; the word is hidden on phones (icon only)', async ({ page }) => {
  const btn = page.locator('.header-profile-btn')
  await expect(btn).toHaveAttribute('href', '/Profile')
  await expect(btn).toHaveAttribute('aria-label', 'Profile')
  await expect(btn.locator('i.fa-user')).toBeVisible()
  const vw = page.viewportSize().width
  const label = btn.locator('.header-profile-label')
  if (vw <= 575) {
    await expect(label).toBeHidden()
    expect((await btn.boundingBox()).width).toBeLessThan(48)
  } else {
    await expect(label).toHaveText('Profile')
    await expect(label).toBeVisible()
  }
})

test('Logout lives in the hamburger menu and signs you out', async ({ page }) => {
  await page.locator('.header-icon-menu').click()
  await page.locator('.header-combo-btn .dropdown-menu a[href="/Account/Logout"]').click()
  await page.waitForURL((u) => u.pathname === '/')
  await expect(page.locator('.header-combo-btn .login-button-anon')).toBeVisible()
  await expect(page.locator('.header-profile-btn')).toHaveCount(0)
})

test('the menu still opens, with Logout in it (no Profile / Chat History) (and no Admin for a normal player)', async ({ page }) => {
  await page.locator('.header-combo-btn .header-icon-menu').click()
  const menu = page.locator('.header-combo-btn .dropdown-menu')
  await expect(menu).toBeVisible()
  for (const t of ['Advertise', 'Instructions', 'Help', 'Logout', 'Privacy Policy']) await expect(menu.getByText(t, { exact: true })).toBeVisible()
  for (const t of ['Profile', 'Chat History']) await expect(menu.getByText(t, { exact: true })).toHaveCount(0)
  await expect(menu.getByText('Admin', { exact: true })).toHaveCount(0)
})

test('interactive: Profile turns yellow, lifts and the icon moves (desktop)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover is desktop only')
  const btn = page.locator('.header-profile-btn')
  const st = () => btn.evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, fg: getComputedStyle(e).color, tf: getComputedStyle(e).transform, anim: getComputedStyle(e.querySelector('i')).animationName }))
  const before = await st()
  expect(before.bg).toBe('rgb(28, 20, 33)')
  expect(before.anim).toBe('none')
  const b = await btn.boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.waitForTimeout(450)
  const hov = await st()
  expect(hov.bg).toBe('rgb(255, 192, 0)')
  expect(hov.fg).toBe('rgb(28, 20, 33)')
  expect(hov.tf).not.toBe('none')
  expect(hov.anim).toBe('header-profile-exit')
})

test('interactive: a press shrinks the Profile button (touch too)', async ({ page }) => {
  const has = await page.evaluate(() => {
    const sels = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].flatMap((r) => (r.selectorText ? [r.selectorText] : [])) } catch { return [] } })
    return ['.header-profile-btn:active'].every((k) => sels.some((x) => x.includes(k)))
  })
  expect(has).toBe(true)
})

// Client: "profile and admin sub menu click in hamburger not working in one click, needs 2/3 times".
// The click did work - the page was just slow to answer and nothing showed, so people clicked again.
const openMenu = async (page) => {
  await page.locator('.header-combo-btn .header-icon-menu').click()
  await expect(page.locator('.header-combo-btn .dropdown-menu')).toBeVisible()
  await page.waitForTimeout(450) // the menu swings in for ~0.35s
}

test('menu link: one click shows it is working at once, ignores repeat clicks, and goes there once', async ({ page }) => {
  // a slow server: the Instructions page takes 1.5s to answer
  let requests = 0
  await page.route('**/Account/Instructions', async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue()
    requests++
    await new Promise((r) => setTimeout(r, 1500))
    await route.continue()
  })
  await openMenu(page)
  // Click it three times in a row and read the page in the very same moment - before any server
  // answer is possible - so this proves the feedback is immediate rather than racing the slow page.
  const snap = await page.evaluate(() => {
    const menu = document.querySelector('.header-combo-btn .dropdown-menu')
    const item = [...menu.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Instructions')
    const help = [...menu.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Help')
    item.click()
    const afterFirst = {
      pending: item.classList.contains('is-pending'),
      busyAttr: item.getAttribute('aria-busy'),
      menuBusy: menu.classList.contains('menu-busy'),
      menuOpen: menu.classList.contains('show'),
      bar: document.getElementById('nav-progress')?.className || '',
      otherLocked: getComputedStyle(help).pointerEvents,
    }
    // the impatient 2nd and 3rd click
    const second = item.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    const third = item.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    return { afterFirst, repeatsIgnored: second === false && third === false }
  })
  expect(snap.afterFirst.pending).toBe(true)
  expect(snap.afterFirst.busyAttr).toBe('true')
  expect(snap.afterFirst.menuBusy).toBe(true)
  expect(snap.afterFirst.menuOpen, 'menu stays open so the spinner is visible').toBe(true)
  expect(snap.afterFirst.bar).toContain('run')
  expect(snap.afterFirst.otherLocked, 'other items cannot be clicked meanwhile').toBe('none')
  expect(snap.repeatsIgnored, 'repeat clicks are cancelled (preventDefault)').toBe(true)
  await page.waitForURL('**/Account/Instructions', { timeout: 10000 })
  expect(requests, 'only one request for the page').toBe(1)
})

test('Admin-style link (opens a new tab): the tab appears at once and only ONE opens however many clicks', async ({ page, context }) => {
  await openMenu(page)
  // normal players have no Admin item, so put an identical one into the menu
  await page.evaluate(() => {
    const li = document.createElement('li')
    li.className = 'drop-menu'
    li.innerHTML = '<a target="_blank" href="/Account/Help" id="fake-admin">Admin</a>'
    document.querySelector('.header-combo-btn .dropdown-menu').prepend(li)
  })
  const opened = []
  context.on('page', (p) => opened.push(p))
  // three real clicks in a burst (one triple-click action, so machine load can't space them out),
  // like someone who thinks nothing happened
  const t0 = Date.now()
  await page.locator('#fake-admin').click({ clickCount: 3, noWaitAfter: true })
  await expect.poll(() => opened.length, { timeout: 5000 }).toBeGreaterThanOrEqual(1)
  expect(Date.now() - t0, 'the new tab shows up straight away').toBeLessThan(2500)
  await opened[0].waitForURL('**/Account/Help', { timeout: 10000 })
  await page.waitForTimeout(1500)
  expect(opened.length, 'one tab, not one per click').toBe(1)
  // the menu is free again afterwards
  await expect(page.locator('.header-combo-btn .dropdown-menu a.is-pending')).toHaveCount(0, { timeout: 5000 })
  // ...and the menu closed itself properly: the hamburger no longer looks "open"
  const toggle = page.locator('.header-combo-btn .header-icon-menu')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('.header-combo-btn .dropdown-menu')).not.toHaveClass(/show/)
  await opened[0].close()
})

test('the spinner never sticks: going back to the page finds a normal menu', async ({ page }) => {
  await openMenu(page)
  await page.locator('.header-combo-btn .dropdown-menu a', { hasText: /^Help$/ }).click()
  await page.waitForURL('**/Account/Help')
  await page.goBack()
  await page.locator('.header-profile-btn').waitFor()
  await expect(page.locator('a.is-pending')).toHaveCount(0)
  await expect(page.locator('.dropdown-menu.menu-busy')).toHaveCount(0)
})
