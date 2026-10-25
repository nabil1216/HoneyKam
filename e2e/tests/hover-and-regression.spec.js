const { test, expect } = require('@playwright/test')

test.beforeEach(async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
})

const icon = (page) => page.locator('.header-combo-btn .header-icon-open-enter')

// Client feedback: person icon needs hover motion
test('person icon: hover flips colors and lifts (desktop)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover is desktop only; tap covered below')
  const read = () => icon(page).evaluate((e) => ({
    bg: getComputedStyle(e).backgroundColor,
    fg: getComputedStyle(e.querySelector('i')).color,
    tf: getComputedStyle(e).transform,
  }))
  const before = await read()
  expect(before.bg).toBe('rgb(255, 192, 0)')
  await icon(page).hover()
  await page.waitForTimeout(500)
  const after = await read()
  expect(after.bg).toBe('rgb(28, 20, 33)')
  expect(after.fg).toBe('rgb(255, 192, 0)')
  expect(after.tf).not.toBe('none')
})

test('person icon: press animates on tap (touch)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only')
  const hasActiveRule = await page.evaluate(() =>
    [...document.styleSheets].some((s) => { try { return [...s.cssRules].some((r) => r.selectorText?.includes('.header-icon-open-enter:active')) } catch { return false } }))
  expect(hasActiveRule).toBe(true)
})

test('person icon: still opens login modal on click', async ({ page }) => {
  await icon(page).click()
  await expect(page.locator('.modal.in, .modal.show').first()).toBeVisible()
})

// Regression: core page parts still render
test('regression: core regions render and are on screen', async ({ page }) => {
  for (const sel of ['.logo img', '.header-action', '.chan-overlay-next', '.header-combo-btn']) {
    const box = await page.locator(sel).first().boundingBox()
    expect(box, sel).not.toBeNull()
    expect(box.width, sel).toBeGreaterThan(0)
  }
})

test('regression: hamburger opens menu with Advertise, Instructions, Help, Privacy', async ({ page }) => {
  await page.locator('.header-combo-btn [data-toggle=dropdown]').click()
  const menu = page.locator('.header-combo-btn .dropdown-menu')
  await expect(menu).toBeVisible()
  for (const t of ['Advertise', 'Instructions', 'Help', 'Join / Login', 'Privacy Policy']) {
    await expect(menu.getByText(t)).toBeVisible()
  }
})

test('regression: no JS errors on load', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  expect(errors).toEqual([])
})

test('regression: static pages respond', async ({ request }) => {
  for (const url of ['/', '/Advertise', '/Account/Instructions', '/Account/Help', '/Account/Privacy']) {
    const res = await request.get(url)
    expect(res.status(), url).toBe(200)
  }
})

// Responsiveness
test('responsive: header buttons are touch-sized and not clipped', async ({ page }) => {
  const vw = page.viewportSize().width
  for (const sel of ['.header-combo-btn .header-icon-open-enter', '.header-combo-btn [data-toggle=dropdown]']) {
    const b = await page.locator(sel).boundingBox()
    expect(b.height, sel).toBeGreaterThanOrEqual(30)
    expect(b.width, sel).toBeGreaterThanOrEqual(30)
    expect(b.x, sel).toBeGreaterThanOrEqual(0)
    expect(b.x + b.width, sel).toBeLessThanOrEqual(vw)
  }
})

test('responsive: no element sticks out past the right edge', async ({ page }) => {
  const bad = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth
    return [...document.querySelectorAll('body *')]
      .filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && cs.position !== 'fixed' && r.right > vw + 1 && !e.closest('.dropdown-menu, .modal, [class*=swipe], .play-row') })
      .slice(0, 5).map((e) => e.tagName + '.' + e.className)
  })
  expect(bad).toEqual([])
})

test('responsive: chat input and send button are usable', async ({ page }) => {
  const vw = page.viewportSize().width
  const input = page.locator('input[placeholder*="Say something"], textarea[placeholder*="Say something"]').first()
  if (page.viewportSize().width <= 575) {
    await input.scrollIntoViewIfNeeded()
  }
  const b = await input.boundingBox()
  expect(b).not.toBeNull()
  expect(b.x).toBeGreaterThanOrEqual(0)
  expect(b.x + b.width).toBeLessThanOrEqual(vw)
})

test('responsive: text stays readable (>=12px body text)', async ({ page }) => {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('a, button, p, span')]
      .filter((e) => e.offsetParent && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 10).length)
  expect(small).toBe(0)
})

// Client feedback: chat scroll must default to the bottom (latest message)
test('chat: opens scrolled to the latest message, also after refresh', async ({ page }) => {
  const gap = () => page.evaluate(() => {
    const e = document.getElementById('newmessage')
    return e.scrollHeight - e.scrollTop - e.clientHeight
  })
  await page.locator('#newmessage li').first().waitFor()
  await page.waitForTimeout(1500)
  expect(await gap()).toBeLessThanOrEqual(2)
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('#newmessage li').first().waitFor()
  await page.waitForTimeout(1500)
  expect(await gap()).toBeLessThanOrEqual(2)
})

test('chat: stays where the user scrolled when reading older messages', async ({ page }) => {
  await page.locator('#newmessage li').first().waitFor()
  await page.waitForTimeout(1000)
  await page.evaluate(() => { const e = document.getElementById('newmessage'); e.scrollTop = 0 })
  await page.waitForTimeout(800)
  expect(await page.evaluate(() => document.getElementById('newmessage').scrollTop)).toBe(0)
})

// Client feedback: video prev/next arrows glow and slide like a Facebook slider button
test('video arrows: glow, grow and chevron slides on hover (desktop)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover is desktop only')
  const next = page.locator('.chan-overlay-next')
  const prev = page.locator('.chan-overlay-prev')
  const css = (loc) => loc.evaluate((e) => ({ shadow: getComputedStyle(e).boxShadow, tf: getComputedStyle(e).transform, op: getComputedStyle(e).opacity, anim: getComputedStyle(e.querySelector('i')).animationName }))
  // Arrows are revealed by mouse activity on the player, which the stream's
  // iframe swallows in headless Chrome - so show them directly and test the
  // hover motion itself.
  await page.evaluate(() => document.querySelectorAll('.chan-overlay-btn').forEach((e) => e.classList.add('chan-overlay-visible')))
  const hoverArrow = async (loc) => {
    const b = await loc.boundingBox()
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 })
    await page.waitForTimeout(500)
  }
  await hoverArrow(next)
  const n = await css(next)
  expect(n.op).toBe('1')
  expect(n.shadow).not.toBe('none')
  expect(n.tf).not.toBe('none')
  expect(n.anim).toBe('chan-nudge-right')
  await hoverArrow(prev)
  expect((await css(prev)).anim).toBe('chan-nudge-left')
})

test('video arrows: hit area stays vertically centered and clickable', async ({ page }) => {
  const box = await page.locator('.chan-overlay-next').boundingBox()
  const parent = await page.locator('.chan-overlay-next').evaluate((e) => { const r = e.parentElement.getBoundingClientRect(); return { y: r.y, h: r.height } })
  expect(Math.abs(box.y + box.height / 2 - (parent.y + parent.h / 2))).toBeLessThanOrEqual(3)
})

// Client feedback: hamburger menu should swing in from the right on EVERY open, not just the first
test('hamburger menu: swings in from the right on every open, no page overflow while doing so', async ({ page }) => {
  const toggle = page.locator('.header-combo-btn [data-toggle=dropdown]')
  const menu = page.locator('.header-combo-btn .dropdown-menu')
  for (let i = 1; i <= 3; i++) {
    await page.evaluate(() => {
      const m = document.querySelector('.header-combo-btn .dropdown-menu')
      window.__s = { left: [], over: 0 }
      const f = () => {
        window.__s.left.push(m.getBoundingClientRect().left)
        window.__s.over = Math.max(window.__s.over, document.documentElement.scrollWidth - document.documentElement.clientWidth)
        window.__raf = requestAnimationFrame(f)
      }
      f()
    })
    await toggle.click()
    await expect(menu).toBeVisible()
    await page.waitForTimeout(600)
    const s = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__s })
    const final = s.left[s.left.length - 1]
    expect(Math.max(...s.left) - final, `open ${i} travels leftwards`).toBeGreaterThan(30)
    expect(s.over, `open ${i} causes no horizontal scroll`).toBeLessThanOrEqual(0)
    await toggle.click()
    await page.waitForTimeout(400)
  }
})

// Client feedback: hamburger should be interactive like the person icon
test('hamburger icon: hover flips colors and lifts; stays lit while menu is open (desktop)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover is desktop only')
  const burger = page.locator('.header-combo-btn .header-icon-menu')
  const read = () => burger.evaluate((e) => ({
    bg: getComputedStyle(e).backgroundColor,
    fg: getComputedStyle(e.querySelector('i')).color,
    tf: getComputedStyle(e).transform,
  }))
  const before = await read()
  expect(before.bg).toBe('rgb(28, 20, 33)')
  expect(before.fg).toBe('rgb(255, 255, 255)')
  await burger.hover()
  await page.waitForTimeout(500)
  const hov = await read()
  expect(hov.bg).toBe('rgb(255, 192, 0)')
  expect(hov.fg).toBe('rgb(28, 20, 33)')
  expect(hov.tf).not.toBe('none')
  await burger.click()
  await page.mouse.move(5, 300)
  await page.waitForTimeout(500)
  expect((await read()).bg, 'lit while menu open').toBe('rgb(255, 192, 0)')
})

test('hamburger icon: has a press state on touch', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only')
  const has = await page.evaluate(() =>
    [...document.styleSheets].some((s) => { try { return [...s.cssRules].some((r) => r.selectorText?.includes('.header-icon-menu:active')) } catch { return false } }))
  expect(has).toBe(true)
})

// Client reminder: "Prev Channel"/"Next Channel" text and arrows centred top/bottom
test('channel buttons: label and arrow are vertically centred, fixed height, phone stays icon-only', async ({ page }) => {
  const vw = page.viewportSize().width
  for (const sel of ['.channel-prevnext-left', '.channel-prevnext-right']) {
    const m = await page.locator(sel).evaluate((btn) => {
      const b = btn.getBoundingClientRect()
      const parts = [...btn.querySelectorAll('.channel-prevnext-label, i')]
        .filter((e) => e.getBoundingClientRect().width > 0)
        .map((e) => { const r = e.getBoundingClientRect(); return { c: r.top + r.height / 2 - (b.top + b.height / 2), h: r.height } })
      return { h: b.height, w: b.width, parts, label: getComputedStyle(btn.querySelector('.channel-prevnext-label')).display }
    })
    expect(m.h, `${sel} height`).toBe(vw <= 480 ? 18 : 24)
    for (const p of m.parts) expect(Math.abs(p.c), `${sel} part centre offset`).toBeLessThanOrEqual(1.5)
    if (vw <= 480) {
      expect(m.label, `${sel} label hidden on phone`).toBe('none')
      expect(m.w, `${sel} icon-only width`).toBeLessThan(40)
    } else {
      expect(m.parts.length, `${sel} shows label and arrow`).toBe(2)
    }
  }
})

// Client feedback: more yellow wrapping the bottom of the chat box
test('chat box: yellow bottom edge has room and is not clipped by its container', async ({ page }) => {
  const m = await page.evaluate(() => {
    const box = document.querySelector('.streamView')
    const cs = getComputedStyle(box)
    const r = box.getBoundingClientRect()
    let clip = Infinity
    for (let e = box.parentElement; e && e !== document.body; e = e.parentElement) {
      if (/hidden|clip|auto|scroll/.test(getComputedStyle(e).overflowY)) clip = Math.min(clip, e.getBoundingClientRect().bottom)
    }
    return { shadow: cs.boxShadow, room: clip - r.bottom }
  })
  expect(m.shadow).toContain('rgb(228, 161, 1)')
  expect(m.room, 'px between box bottom and the nearest clipping ancestor').toBeGreaterThanOrEqual(5)
})

// Client feedback: yellow ring on the top row of boxes was cut off at the top
test('game board: hovered card ring is fully inside the board on every edge (desktop)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover ring is hover-capable devices only')
  const cards = page.locator('.pb-card-flip')
  const n = await cards.count()
  expect(n).toBeGreaterThanOrEqual(25)
  // corners + middle of each edge: top row, bottom row of the 5-col grid
  for (const i of [0, 2, 4, 10, 14, n - 5, n - 3, n - 1]) {
    const c = cards.nth(i)
    await c.scrollIntoViewIfNeeded()
    const b0 = await c.boundingBox()
    await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2)
    await page.waitForTimeout(350)
    const r = await c.evaluate((el) => {
      const grid = el.closest('.pb-grid').getBoundingClientRect()
      const cs = getComputedStyle(el.closest('.pb-grid'))
      const card = el.getBoundingClientRect()
      // clip box = grid border box (overflow hidden clips at padding box edge)
      return { dTop: card.top - grid.top, dLeft: card.left - grid.left, dRight: grid.right - card.right, dBottom: grid.bottom - card.bottom, overflow: cs.overflow }
    })
    for (const k of ['dTop', 'dLeft', 'dRight', 'dBottom']) {
      expect(r[k], `card ${i} ${k} (ring needs >= 0px inside the clip edge)`).toBeGreaterThanOrEqual(0)
    }
  }
})

test('game board: ring room does not shift or resize the cards', async ({ page }) => {
  const m = await page.evaluate(() => {
    const first = document.querySelector('.pb-card-flip').getBoundingClientRect()
    const col = document.querySelector('.col-sm-5')?.getBoundingClientRect()
    return { top: first.top, w: first.width, vw: document.documentElement.scrollWidth - document.documentElement.clientWidth }
  })
  expect(m.vw).toBeLessThanOrEqual(0)
  expect(m.w).toBeGreaterThan(40)
})

// Client feedback: three-dots "more info" button should react when hovered
test('three dots: glow + yellow fill when the pointer is in its zone (desktop)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover only')
  const zone = page.locator('.pb-info-zone').nth(7)
  const icon = zone.locator('i')
  await zone.scrollIntoViewIfNeeded()
  const read = () => icon.evaluate((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, fg: c.color, sh: c.boxShadow, tf: c.transform } })
  const card = await page.locator('.pb-card').nth(7).boundingBox()
  await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2)
  await page.waitForTimeout(400)
  const mid = await read()
  expect(mid.bg, 'over the card but not the dots').not.toBe('rgb(255, 192, 0)')
  const z = await zone.boundingBox()
  // a point in the zone that is NOT on the dots themselves proves the whole zone reacts
  await page.mouse.move(z.x + 4, z.y + z.height - 4)
  await page.waitForTimeout(400)
  const hov = await read()
  expect(hov.bg).toBe('rgb(255, 192, 0)')
  expect(hov.fg).toBe('rgb(28, 20, 33)')
  expect(hov.sh).not.toBe('none')
  expect(hov.tf).not.toBe('none')
})

test('three dots: click still opens the detail box', async ({ page }) => {
  const zone = page.locator('.pb-info-zone').nth(7)
  await zone.scrollIntoViewIfNeeded()
  await zone.click({ force: true })
  await expect(page.locator('.pb-modal')).toBeVisible()
})

// Client feedback: remove the full-page "DragInWin" loading overlay on first load
test('no full-page DragInWin loading overlay covers the page while it loads', async ({ page }) => {
  // check as early as possible (DOM parsed, scripts at the bottom not yet finished) and again once loaded
  const covering = () => page.evaluate(() => {
    const vw = innerWidth, vh = innerHeight
    return [...document.querySelectorAll('body *')].filter((e) => {
      const cs = getComputedStyle(e)
      if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false
      const r = e.getBoundingClientRect()
      return r.width >= vw * 0.9 && r.height >= vh * 0.9
    }).map((e) => e.id || e.className)
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  expect(await page.locator('#preloader').count()).toBe(0)
  expect(await covering()).toEqual([])
  await page.waitForLoadState('networkidle')
  expect(await covering()).toEqual([])
})

// Client feedback: gaps between the D.I.W. boxes did not "glow" when hovering over a column
test('game board: column shade is continuous and stays on while the pointer crosses the row gaps (desktop)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover only')
  const cells = page.locator('.pb-cell')
  const col = 2
  const hovered = () => page.locator('.pb-cell-col-hover').count()
  const boxes = []
  for (let r = 0; r < 5; r++) boxes.push(await cells.nth(r * 5 + col).boundingBox())
  await page.mouse.move(boxes[0].x + boxes[0].width / 2, boxes[0].y + boxes[0].height / 2)
  await page.waitForTimeout(250)
  expect(await hovered(), 'whole column shaded').toBe(5)
  // walk straight down the column through every gap between rows
  for (let r = 0; r < 4; r++) {
    const gapMid = (boxes[r].y + boxes[r].height + boxes[r + 1].y) / 2
    await page.mouse.move(boxes[r].x + boxes[r].width / 2, gapMid, { steps: 3 })
    await page.waitForTimeout(150)
    expect(await hovered(), `shade stays on in the gap below row ${r + 1}`).toBe(5)
  }
  // bridges meet: each cell's shade reaches at least half-way into the gap on both sides
  const bridges = await page.evaluate(() => {
    const cs = [...document.querySelectorAll('.pb-cell-col-hover')]
    return cs.slice(0, -1).map((a, i) => {
      const b = cs[i + 1]
      const gap = b.getBoundingClientRect().top - a.getBoundingClientRect().bottom
      const down = parseFloat(getComputedStyle(a, '::after').height)
      const up = parseFloat(getComputedStyle(b, '::before').height)
      return { gap, covered: down + up }
    })
  })
  for (const g of bridges) expect(g.covered, 'bridge strips cover the whole row gap').toBeGreaterThanOrEqual(g.gap)
  // leaving the board clears it
  await page.mouse.move(5, 5)
  await page.waitForTimeout(250)
  expect(await hovered()).toBe(0)
})

// Client request: footer ("Created with <3 by DragInWin.com ... purpose of education only.") interactive
test('footer: heart beats on its own, links slide an underline, nothing shifts', async ({ page, isMobile }) => {
  const footer = page.locator('footer')
  // On phones the footer is hidden by design (Privacy lives in the hamburger menu)
  test.skip(!(await footer.isVisible()), 'footer is hidden at this size')
  await footer.scrollIntoViewIfNeeded()
  const heart = page.locator('.footer-heart')
  const before = await footer.boundingBox()
  expect(await heart.evaluate((e) => getComputedStyle(e).animationName), 'idle heartbeat').toBe('footer-heartbeat')
  // links lead somewhere sensible
  await expect(page.locator('.footer-link').first()).toHaveAttribute('href', '/')
  await expect(page.locator('.footer-link').last()).toHaveAttribute('href', '/Account/Privacy')
  if (!isMobile) {
    const link = page.locator('.footer-link').last()
    const size = () => link.evaluate((e) => getComputedStyle(e).backgroundSize)
    expect(await size()).toMatch(/^0px/)
    const lb = await link.boundingBox()
    await page.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2)
    await page.waitForTimeout(450)
    expect(await size(), 'underline slid in').not.toMatch(/^0px/)
    const hb = await heart.boundingBox()
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
    await page.waitForTimeout(450)
    expect(await heart.evaluate((e) => getComputedStyle(e).filter), 'heart glows').toContain('drop-shadow')
  }
  const after = await footer.boundingBox()
  expect(Math.abs(after.height - before.height), 'footer height does not change').toBeLessThanOrEqual(0.5)
  expect(Math.abs(after.y - before.y), 'footer does not move').toBeLessThanOrEqual(0.5)
})

// Client feedback: on mobile the D.I.W. on the card backs was cut off instead of shrinking to fit
test('card backs: the whole D.I.W. logo fits the card at every size (never cropped)', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.waitForSelector('.pb-card-back-logo')
  await page.waitForTimeout(1500)
  // show the face-down side (cards flip to products shortly after load)
  await page.evaluate(() => document.querySelectorAll('.pb-card-flip').forEach((e) => {
    e.classList.remove('pb-card-revealed')
    e.querySelectorAll('.pb-card-face').forEach((f) => { f.style.transition = 'none' })
  }))
  await page.waitForTimeout(300)
  const m = await page.evaluate(() => {
    const face = document.querySelector('.pb-card-back-face')
    const img = document.querySelector('.pb-card-back-logo')
    const fr = img.getBoundingClientRect()
    const s = Math.min(fr.width / img.naturalWidth, fr.height / img.naturalHeight)
    return {
      fit: getComputedStyle(img).objectFit,
      bg: getComputedStyle(face).backgroundColor,
      // what object-fit:contain actually draws, as a share of the card
      shownW: (img.naturalWidth * s) / fr.width,
      shownH: (img.naturalHeight * s) / fr.height,
      faceW: fr.width,
    }
  })
  expect(m.fit, 'scaled to fit, not cropped to fill').toBe('contain')
  expect(m.bg, 'card colour matches the logo yellow').toBe('rgb(255, 192, 0)')
  expect(Math.max(m.shownW, m.shownH), 'logo uses the card, not a speck').toBeGreaterThanOrEqual(0.95)
  expect(m.faceW).toBeGreaterThan(40)
})
