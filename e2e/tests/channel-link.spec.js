const { test, expect } = require('@playwright/test')
const { ensureLoggedIn } = require('./helpers/user')

// Client: "channel entry page is confusing, I want an easy channel entry option, make the embedded
// things easier". Whatever is pasted must be understood by the server: the type (YouTube/Twitch) is
// detected, the stored value is what the player needs, and bad input says why.

const ID = 'dQw4w9WgXcQ'
const EMBED = `https://www.youtube.com/embed/${ID}`
const UC = 'UC_x5XG1OV2P6uZZ5FSM9Ttw'

const cases = [
  // YouTube video, every common shape
  ['normal watch link', `https://www.youtube.com/watch?v=${ID}`, { ok: true, status: 1, link: EMBED, kind: 'youtube-video' }],
  ['watch link with extra params first', `https://www.youtube.com/watch?feature=share&t=42&v=${ID}`, { ok: true, status: 1, link: EMBED }],
  ['mobile link', `https://m.youtube.com/watch?v=${ID}`, { ok: true, status: 1, link: EMBED }],
  ['short link', `https://youtu.be/${ID}?si=abc`, { ok: true, status: 1, link: EMBED }],
  ['no https', `youtube.com/watch?v=${ID}`, { ok: true, status: 1, link: EMBED }],
  ['already an embed link', EMBED, { ok: true, status: 1, link: EMBED }],
  ['privacy-enhanced embed link', `https://www.youtube-nocookie.com/embed/${ID}`, { ok: true, status: 1, link: EMBED }],
  ['live link', `https://www.youtube.com/live/${ID}`, { ok: true, status: 1, link: EMBED }],
  ['Shorts link', `https://www.youtube.com/shorts/${ID}`, { ok: true, status: 1, link: EMBED }],
  ['whole <iframe> embed code', `<iframe width="560" height="315" src="https://www.youtube.com/embed/${ID}?si=xyz" title="YouTube video player" frameborder="0" allowfullscreen></iframe>`, { ok: true, status: 1, link: EMBED }],
  ['iframe code with HTML-escaped &', `<iframe src="https://www.youtube.com/watch?feature=x&amp;v=${ID}"></iframe>`, { ok: true, status: 1, link: EMBED }],
  ['spaces around it', `   https://youtu.be/${ID}  `, { ok: true, status: 1, link: EMBED }],
  // YouTube live channel + playlist
  ['channel live page', `https://www.youtube.com/channel/${UC}/live`, { ok: true, status: 1, kind: 'youtube-live-channel', link: `https://www.youtube.com/embed/live_stream?channel=${UC}` }],
  ['live_stream embed', `https://www.youtube.com/embed/live_stream?channel=${UC}`, { ok: true, status: 1, kind: 'youtube-live-channel' }],
  ['playlist link', 'https://www.youtube.com/playlist?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf', { ok: true, status: 1, kind: 'youtube-playlist', link: 'https://www.youtube.com/embed/videoseries?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf' }],
  // Twitch
  ['twitch channel link', 'https://www.twitch.tv/shroud', { ok: true, status: 0, link: 'shroud', kind: 'twitch' }],
  ['twitch no https + trailing path', 'twitch.tv/shroud/about', { ok: true, status: 0, link: 'shroud' }],
  ['bare twitch name', 'shroud', { ok: true, status: 0, link: 'shroud' }],
  ['twitch player embed link', 'https://player.twitch.tv/?channel=shroud&parent=example.com', { ok: true, status: 0, link: 'shroud' }],
  ['twitch iframe code', '<iframe src="https://player.twitch.tv/?channel=shroud&parent=example.com" height="378" width="620"></iframe>', { ok: true, status: 0, link: 'shroud' }],
  // things that can't work: say why
  ['YouTube @handle', 'https://www.youtube.com/@SomeChannel', { ok: false, message: /@name|video link/i }],
  ['Twitch recorded video', 'https://www.twitch.tv/videos/123456789', { ok: false, message: /channel link/i }],
  ['Twitch clip', 'https://clips.twitch.tv/SomeClipName', { ok: false, message: /clip/i }],
  ['another site', 'https://vimeo.com/123456', { ok: false, message: /Only YouTube and Twitch/i }],
  ['gibberish', 'hello world !!', { ok: false, message: /doesn't look like a link/i }],
  ['YouTube link with no video', 'https://www.youtube.com/', { ok: false }],
  ['empty', '   ', { ok: false, message: /Paste/i }],
  ['iframe without src', '<iframe width="1"></iframe>', { ok: false, message: /embed code/i }],
]

// (own test player per file: this file and channel-page.spec.js run at the same time at each screen size)
test.describe('server understands pasted channel links', () => {
  test.beforeEach(async ({ page }, info) => { await ensureLoggedIn(page, `${info.project.name}-api`) })

  for (const [name, input, want] of cases) {
    test(name, async ({ page }) => {
      const res = await page.request.get(`/Profile/ResolveChannel?input=${encodeURIComponent(input)}`)
      expect(res.status()).toBe(200)
      const got = await res.json()
      expect(got.ok, JSON.stringify(got)).toBe(want.ok)
      if (want.status !== undefined) expect(got.status).toBe(want.status)
      if (want.link !== undefined) expect(got.link).toBe(want.link)
      if (want.kind !== undefined) expect(got.kind).toBe(want.kind)
      if (want.message) expect(got.message).toMatch(want.message)
      if (!want.ok) expect(got.link ?? null).toBeNull()
    })
  }

  test('only a signed-in person can use it', async ({ playwright, baseURL }) => {
    const anon = await playwright.request.newContext({ baseURL, maxRedirects: 0 })
    const res = await anon.get(`/Profile/ResolveChannel?input=${ID}`)
    expect([301, 302, 401, 403]).toContain(res.status())
    await anon.dispose()
  })

  test('the stored channel uses the same understanding (add with a messy link, read it back clean)', async ({ page }) => {
    const title = `e2e-link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    // old-style call with a WRONG type hint (Twitch=0) and a YouTube share link: the server corrects it
    const add = await page.request.post('/Profile/Submitchannels', { form: { title, name: `https://youtu.be/${ID}?si=1`, status: 0 } })
    expect(add.status()).toBe(200)
    const mine = await (await page.request.get('/Profile/GetAllChannels')).json()
    const row = mine.find((c) => c.title === title)
    expect(row, 'channel was stored').toBeTruthy()
    expect(row.link).toBe(EMBED)
    expect(row.status).toBe(1)
    // edit it with an embed code
    const upd = await page.request.post('/Profile/Updatechannels', { form: { channelId: row.id, title, name: '<iframe src="https://player.twitch.tv/?channel=shroud&parent=x"></iframe>', status: 1 } })
    expect(await upd.json()).toBe(true)
    const after = (await (await page.request.get('/Profile/GetAllChannels')).json()).find((c) => c.id === row.id)
    expect(after.link).toBe('shroud')
    expect(after.status).toBe(0)
    // clean up
    await page.request.post('/Profile/DeleteChannels', { form: { channelId: row.id } })
    const left = (await (await page.request.get('/Profile/GetAllChannels')).json()).find((c) => c.id === row.id)
    expect(left).toBeUndefined()
  })
})

test.describe('moving channels up/down', () => {
  test.beforeEach(async ({ page }, info) => { await ensureLoggedIn(page, `${info.project.name}-api`) })

  test('MoveChannel swaps neighbours and repairs duplicate numbers (delete then add leaves two with the same rank)', async ({ page }) => {
    const base = `e2e-move-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const add = (t) => page.request.post('/Profile/Submitchannels', { form: { title: t, name: 'twitch.tv/shroud', status: 0 } })
    const mine = async () => (await (await page.request.get('/Profile/GetAllChannels')).json())
    const mineTitles = async () => (await mine()).filter((c) => c.title.startsWith(base)).map((c) => c.title)
    const ids = {}
    try {
      for (const n of ['A', 'B', 'C']) await add(`${base}-${n}`)
      let all = await mine()
      for (const c of all.filter((x) => x.title.startsWith(base))) ids[c.title.slice(-1)] = c.id
      // make a duplicate rank: delete A, add D (new rank = number of channels the person has)
      await page.request.post('/Profile/DeleteChannels', { form: { channelId: ids.A } })
      await add(`${base}-D`)
      all = await mine()
      ids.D = all.find((c) => c.title === `${base}-D`).id
      expect(await mineTitles(), 'ties are broken the same way every time').toEqual([`${base}-B`, `${base}-C`, `${base}-D`])
      // move D up: swaps with C, and ranks become 0..n-1 with no repeats
      expect(await (await page.request.post('/Profile/MoveChannel', { form: { channelId: ids.D, direction: 'up' } })).json()).toBe(true)
      expect(await mineTitles()).toEqual([`${base}-B`, `${base}-D`, `${base}-C`])
      const ranks = (await mine()).map((c) => c.rank)
      expect(new Set(ranks).size, `ranks are unique: ${ranks}`).toBe(ranks.length)
      // edges: first cannot go up, last cannot go down; junk direction does nothing
      expect(await (await page.request.post('/Profile/MoveChannel', { form: { channelId: ids.B, direction: 'up' } })).json()).toBe(false)
      expect(await (await page.request.post('/Profile/MoveChannel', { form: { channelId: ids.C, direction: 'down' } })).json()).toBe(false)
      expect(await (await page.request.post('/Profile/MoveChannel', { form: { channelId: ids.B, direction: 'sideways' } })).json()).toBe(false)
      // and someone else's / unknown channel cannot be moved
      expect(await (await page.request.post('/Profile/MoveChannel', { form: { channelId: 999999999, direction: 'down' } })).json()).toBe(false)
      expect(await mineTitles()).toEqual([`${base}-B`, `${base}-D`, `${base}-C`])
    } finally {
      for (const c of (await mine()).filter((x) => x.title.startsWith(base))) {
        await page.request.post('/Profile/DeleteChannels', { form: { channelId: c.id } })
      }
    }
  })
})
