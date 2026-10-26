const { test, expect } = require('@playwright/test')

// Client: "product details page UI needs to be beautified, the YouTube video and image look not good".
// Two matching cards (product photo + 16:9 video, same height), tidy title / link chip / Full Specs
// pill / Close + Select, a full-width photo when there is no video, stacked on phones.

async function openBoard(page) {
  await page.route('**/Home/GetPlayBoard', async (route) => {
    try {
      const res = await route.fetch()
      const j = JSON.parse(await res.text())
      // card 0: with video + specs + site link; card 1: no video at all
      Object.assign(j.board[0], { title: 'Test Phone With Video', videoEmbedUrl: 'about:blank', videoLink: 'https://youtu.be/dQw4w9WgXcQ', fullSpecification: 'specs', productInfo: 'A short description of the phone.', productLink: 'https://www.dazzle.com.bd/x' })
      Object.assign(j.board[1], { title: 'Test Phone No Video', videoEmbedUrl: null, videoLink: null, fullSpecification: null, productInfo: 'No video for this one.', productLink: 'https://www.dazzle.com.bd/y' })
      await route.fulfill({ json: j })
    } catch {
      await route.continue().catch(() => {})
    }
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.waitForSelector('.pb-card-flip')
  await page.waitForTimeout(1500)
}

async function open(page, n) {
  const z = page.locator('.pb-info-zone').nth(n)
  await z.scrollIntoViewIfNeeded()
  await z.click({ force: true })
  await expect(page.locator('.pb-modal')).toBeVisible()
  await page.waitForTimeout(400) // pop-in animation
}

const rect = (page, sel) => page.locator(sel).first().boundingBox()

test('with a video: photo card and video card sit side by side at the same height (stacked and full width on phones)', async ({ page }) => {
  await openBoard(page)
  await open(page, 0)
  const photo = await rect(page, '.pb-modal-media')
  const video = await rect(page, '.pb-modal-video')
  expect(Math.abs(video.width / video.height - 16 / 9), 'video is a true 16:9').toBeLessThan(0.03)
  // narrow pop-up (phones, and a mid-size laptop whose board is narrow): stacked; otherwise side by side
  const stacked = video.y >= photo.y + photo.height - 2
  const popup = await rect(page, '.pb-modal')
  if (popup.width < 700) expect(stacked, `a ${Math.round(popup.width)}px wide pop-up is stacked`).toBe(true)
  else expect(stacked, `a ${Math.round(popup.width)}px wide pop-up is side by side`).toBe(false)
  if (stacked) {
    expect(video.y, 'photo above video').toBeGreaterThan(photo.y + photo.height - 2)
    const phone = page.viewportSize().width <= 575
    if (phone) {
      expect(Math.abs(video.width - photo.width), 'phones: full width').toBeLessThanOrEqual(2)
      expect(video.width).toBeGreaterThanOrEqual(250)
    } else {
      // mid-size screen: the video may be narrower so the whole sheet fits, but is centred under the photo card
      expect(video.width).toBeLessThanOrEqual(photo.width + 2)
      expect(video.width).toBeGreaterThanOrEqual(240)
      expect(Math.abs((video.x + video.width / 2) - (photo.x + photo.width / 2)), 'centred').toBeLessThanOrEqual(3)
    }
  } else {
    expect(video.x, 'photo left of video').toBeGreaterThan(photo.x + photo.width - 2)
    expect(Math.abs(video.height - photo.height), 'same height').toBeLessThanOrEqual(2)
    expect(Math.abs(video.y - photo.y), 'aligned at the top').toBeLessThanOrEqual(2)
  }
})

test('the photo is shown whole (never cropped) and the video is never cut off', async ({ page }) => {
  await openBoard(page)
  await open(page, 0)
  const m = await page.evaluate(() => {
    const img = document.querySelector('.pb-modal-photo img')
    const box = document.querySelector('.pb-modal-photo').getBoundingClientRect()
    const f = document.querySelector('.pb-modal-video iframe').getBoundingClientRect()
    const v = document.querySelector('.pb-modal-video').getBoundingClientRect()
    return {
      fit: getComputedStyle(img).objectFit,
      imgW: img.getBoundingClientRect().width, boxW: box.width,
      cut: Math.max(v.left - f.left, f.right - v.right, v.top - f.top, f.bottom - v.bottom),
    }
  })
  expect(m.fit).toBe('contain')
  expect(m.imgW).toBeLessThanOrEqual(m.boxW + 1)
  expect(m.cut, 'px of the video outside its card').toBeLessThanOrEqual(1)
})

test('no video: the photo gets the whole width, no empty video box', async ({ page }) => {
  await openBoard(page)
  await open(page, 1)
  await expect(page.locator('.pb-modal-video')).toHaveCount(0)
  await expect(page.locator('.pb-modal-body')).toHaveClass(/pb-modal-body-novideo/)
  const body = await rect(page, '.pb-modal-body')
  const photo = await rect(page, '.pb-modal-media')
  const pad = await page.locator('.pb-modal-body').evaluate((e) => parseFloat(getComputedStyle(e).paddingLeft) + parseFloat(getComputedStyle(e).paddingRight))
  expect(photo.width, 'photo card spans the body').toBeGreaterThanOrEqual(body.width - pad - 2)
  expect(photo.height).toBeGreaterThan(150)
  await expect(page.locator('.pb-full-specs-link'), 'no specs -> no Full Specs pill').toHaveCount(0)
})

test('title, site link chip, description, Full Specs pill and both buttons are all there', async ({ page }) => {
  await openBoard(page)
  await open(page, 0)
  await expect(page.locator('.pb-modal-header h5')).toHaveText('Test Phone With Video')
  const chip = page.locator('.pb-product-link')
  await expect(chip).toContainText('dazzle.com.bd')
  await expect(chip).toHaveAttribute('href', 'https://www.dazzle.com.bd/x')
  await expect(chip).toHaveAttribute('target', '_blank')
  await expect(page.locator('.pb-modal-info')).toContainText('A short description of the phone.')
  await expect(page.locator('.pb-full-specs-link')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close' }).last()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Select' })).toBeVisible()
})

test('fits the screen: nothing sticks out sideways, the whole pop-up is reachable', async ({ page }) => {
  await openBoard(page)
  await open(page, 0)
  const m = await page.evaluate(() => {
    const md = document.querySelector('.pb-modal').getBoundingClientRect()
    const bd = document.querySelector('.pb-modal-backdrop').getBoundingClientRect()
    return { left: md.left - bd.left, right: bd.right - md.right, top: md.top - bd.top, bottom: bd.bottom - md.bottom, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, scrolls: document.querySelector('.pb-modal').scrollHeight > document.querySelector('.pb-modal').clientHeight + 1 }
  })
  expect(m.left).toBeGreaterThanOrEqual(0)
  expect(m.right).toBeGreaterThanOrEqual(0)
  expect(m.top).toBeGreaterThanOrEqual(0)
  expect(m.bottom).toBeGreaterThanOrEqual(0)
  expect(m.over).toBeLessThanOrEqual(0)
  // the title bar and the Close / Select bar stay on screen even when the sheet is taller than the board
  await expect(page.locator('.pb-modal-header')).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Select' })).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Close' }).last()).toBeInViewport()
  // ...also after scrolling the sheet to the very bottom
  await page.locator('.pb-modal').evaluate((e) => { e.scrollTop = e.scrollHeight })
  await expect(page.getByRole('button', { name: 'Select' })).toBeInViewport()
  await expect(page.locator('.pb-modal-header')).toBeInViewport()
})

test('Select picks the product and closes; Close, the x and clicking outside just close', async ({ page }) => {
  await openBoard(page)
  const filled = () => page.$$eval('.pb-tray-slot', (s) => s.filter((e) => e.querySelector('img')).length)
  await open(page, 0)
  await page.getByRole('button', { name: 'Close' }).last().click()
  await expect(page.locator('.pb-modal')).toHaveCount(0)
  await open(page, 0)
  await page.locator('.pb-modal-close').click()
  await expect(page.locator('.pb-modal')).toHaveCount(0)
  await open(page, 0)
  await page.locator('.pb-modal-backdrop').click({ position: { x: 3, y: 3 } })
  await expect(page.locator('.pb-modal')).toHaveCount(0)
  expect(await filled(), 'closing never picks anything').toBe(0)
  await open(page, 0)
  await page.getByRole('button', { name: 'Select' }).click()
  await expect(page.locator('.pb-modal')).toHaveCount(0)
  await expect.poll(filled).toBe(1)
})

test('interactive: buttons and the x react to the pointer (desktop)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover is desktop only')
  await openBoard(page)
  await open(page, 0)
  const sel = page.getByRole('button', { name: 'Select' })
  await expect(sel).toBeInViewport() // sticky bar: always on screen
  const before = await sel.evaluate((e) => getComputedStyle(e).transform)
  const b = await sel.boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.waitForTimeout(350)
  expect(await sel.evaluate((e) => getComputedStyle(e).transform), 'Select lifts').not.toBe(before)
  const x = await page.locator('.pb-modal-close').boundingBox()
  await page.mouse.move(x.x + x.width / 2, x.y + x.height / 2)
  await page.waitForTimeout(350)
  expect(await page.locator('.pb-modal-close').evaluate((e) => getComputedStyle(e).backgroundColor), 'x turns yellow').toBe('rgb(255, 192, 0)')
})
