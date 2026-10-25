// A persistent throw-away player on the LOCAL test database, used by tests that need a logged-in
// session (e.g. the Channel Link page). Registered on first use, logged in afterwards.
const EMAIL = 'e2e-channels@example.test'
const PASSWORD = 'E2e-Channels-1!'
const NAME = 'e2e_channels'

async function ensureLoggedIn(page) {
  const login = await page.request.get(`/Account/LoginCred?Email=${encodeURIComponent(EMAIL)}&Password=${encodeURIComponent(PASSWORD)}`)
  if ((await login.json()) === 'success') return
  await page.goto('/Account/Registration')
  await page.fill('input[name=UserName]', NAME)
  await page.fill('input[name=Email]', EMAIL)
  await page.fill('input[name=Password]', PASSWORD)
  await page.fill('input[name=RetypePassword]', PASSWORD)
  await Promise.all([page.waitForURL('**/'), page.locator('form button[type=submit], form input[type=submit]').first().click()])
}

module.exports = { ensureLoggedIn, EMAIL, PASSWORD }
