// Throw-away players on the LOCAL test database, used by tests that need a logged-in session
// (e.g. the Channel Link page). One player per key (the tests pass their screen-size project name)
// so tests running in parallel never see each other's channels. Registered on first use, logged in after.
function account(key = '') {
  const k = String(key).toLowerCase().replace(/[^a-z0-9]/g, '')
  return {
    email: k ? `e2e-channels-${k}@example.test` : 'e2e-channels@example.test',
    password: 'E2e-Channels-1!',
    name: k ? `e2e_ch_${k}` : 'e2e_channels',
  }
}

async function ensureLoggedIn(page, key = '') {
  const { email, password, name } = account(key)
  const login = await page.request.get(`/Account/LoginCred?Email=${encodeURIComponent(email)}&Password=${encodeURIComponent(password)}`)
  if ((await login.json()) === 'success') return
  await page.goto('/Account/Registration')
  await page.fill('input[name=UserName]', name)
  await page.fill('input[name=Email]', email)
  await page.fill('input[name=Password]', password)
  await page.fill('input[name=RetypePassword]', password)
  await Promise.all([page.waitForURL('**/'), page.locator('form button[type=submit], form input[type=submit]').first().click()])
}

module.exports = { ensureLoggedIn, account }
