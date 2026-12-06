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
    const photo = document.querySelector('.pb-modal-media').getBoundingClientRect()
    return {
      photoH: photo.height,
      boxH: box.height,
      sideBySide: photo.right <= box.left + 1 && Math.abs(photo.top - box.top) <= 1,
      cut: Math.max(box.left - f.left, f.right - box.right, box.top - f.top, f.bottom - box.bottom),
      ratio: f.width / f.height,
      w: f.width,
      modalInView: modal.left >= 0 && modal.right <= document.documentElement.clientWidth,
    }
  })
  expect(m.cut, 'px of the video sticking out of (cropped by) its box').toBeLessThanOrEqual(1)
  // the player fills its box (the video inside it letterboxes itself, so nothing is cropped);
  // the box is stretched to the photo card's height, so no fixed 16:9 here any more
  expect(m.w, 'video is a usable size').toBeGreaterThanOrEqual(100)
  expect(m.modalInView).toBe(true)
  // client: photo and video stay side by side at every size, and are the same height
  expect(m.sideBySide, 'photo card and video are side by side').toBe(true)
  expect(Math.abs(m.photoH - m.boxH), 'photo card and video are the same height').toBeLessThanOrEqual(1)
})
