const { test, expect } = require('@playwright/test')

// Client feedback: in the Ad video (info box) the video was cut off at smaller viewing sizes.
test('info box: the whole ad video is visible (not cropped) and fits the box at every size', async ({ page }) => {
  await page.route('**/Home/GetPlayBoard', async (route) => {
    try {
      const res = await route.fetch()
      const j = JSON.parse(await res.text())
      j.board[0].videoEmbedUrl = 'about:blank' // deterministic - does not need YouTube
      await route.fulfill({ json: j })
    } catch {
      await route.continue().catch(() => {})
    }
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.waitForSelector('.pb-card-flip')
  await page.waitForTimeout(1500)
  const zone = page.locator('.pb-info-zone').first()
  await zone.scrollIntoViewIfNeeded()
  await zone.click({ force: true })
  await expect(page.locator('.pb-modal')).toBeVisible()
  await page.waitForTimeout(300)

  const m = await page.evaluate(() => {
    const box = document.querySelector('.pb-modal-video').getBoundingClientRect()
    const f = document.querySelector('.pb-modal-video iframe').getBoundingClientRect()
    const modal = document.querySelector('.pb-modal').getBoundingClientRect()
    return {
      cut: Math.max(box.left - f.left, f.right - box.right, box.top - f.top, f.bottom - box.bottom),
      ratio: f.width / f.height,
      w: f.width,
      modalInView: modal.left >= 0 && modal.right <= document.documentElement.clientWidth,
    }
  })
  expect(m.cut, 'px of the video sticking out of (cropped by) its box').toBeLessThanOrEqual(1)
  expect(m.ratio).toBeGreaterThan(1.7)
  expect(m.ratio).toBeLessThan(1.85)
  expect(m.w, 'video is a usable size').toBeGreaterThanOrEqual(150)
  expect(m.modalInView).toBe(true)
  if ((page.viewportSize().width) <= 575) expect(m.w, 'phone: video is wide, not squeezed beside the photo').toBeGreaterThanOrEqual(250)
})
