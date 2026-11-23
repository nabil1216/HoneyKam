import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'

// The Enter / Join / More pop-up. Client: "when we try to join through the pop-up, after pressing
// submit it redirects us to another page". The Join tab used to be only a link to the full
// Registration page (what you had typed was thrown away). Now both tabs submit inside the
// pop-up, each problem shows under its own box, and on success you are signed in and the page
// simply refreshes in place.

const TABS = [
  { id: 'enter', label: 'Enter' },
  { id: 'join', label: 'Join' },
  { id: 'more', label: 'More' },
]

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function token() {
  return document.querySelector('#auth-token input[name="__RequestVerificationToken"]')?.value || ''
}

async function post(url, data) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ ...data, __RequestVerificationToken: token() }).toString(),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

function closeModal() {
  window.jQuery?.('#loginModal').modal('hide')
}

function Icon({ name }) {
  return <i className={`fas fa-${name}`} aria-hidden="true" />
}

// What a password needs. The server enforces exactly the same rules (AccountController.JoinJson),
// the checklist under the box just shows them live so nobody has to guess. Unicode-aware like the server.
const RULES = [
  { id: 'len', label: 'At least 6 characters', need: 'at least 6 characters', test: (p) => p.length >= 6 },
  { id: 'letter', label: 'A letter', need: 'a letter', test: (p) => /\p{L}/u.test(p) },
  { id: 'num', label: 'A number', need: 'a number', test: (p) => /\p{Nd}/u.test(p) },
  { id: 'special', label: 'A special character (! @ # $ % ...)', need: 'a special character (like ! @ # $ %)', test: (p) => /[^\p{L}\p{Nd}\s]/u.test(p) },
]

function passwordMissing(pw) {
  return RULES.filter((r) => !r.test(pw))
}

// 0-4: how many rules are met, a notch more for a long password. Just the colour of the bar.
function strength(pw) {
  if (!pw) return 0
  const met = RULES.filter((r) => r.test(pw)).length
  if (met === 4) return pw.length >= 10 ? 4 : 3
  return met >= 3 ? 2 : 1
}
const STRENGTH_LABEL = ['', 'Weak', 'OK', 'Good', 'Strong']

function Rules({ pw, flag }) {
  return (
    <ul className="am-rules" aria-label="Password requirements">
      {RULES.map((r) => {
        const ok = r.test(pw)
        return (
          <li key={r.id} className={ok ? 'am-rule-ok' : flag ? 'am-rule-bad' : ''}>
            <Icon name={ok ? 'check-circle' : 'circle'} /> {r.label}
          </li>
        )
      })}
    </ul>
  )
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className={`am-field${error ? ' am-field-bad' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p className="am-error" role="alert" id={`${id}-err`}>
          <Icon name="exclamation-circle" /> {error}
        </p>
      ) : (
        hint
      )}
    </div>
  )
}

function PasswordInput({ id, value, onChange, autoComplete, placeholder, invalid, describedBy, onFocus }) {
  const [show, setShow] = useState(false)
  return (
    <div className="am-pw">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={invalid ? 'true' : undefined}
        aria-describedby={describedBy}
      />
      <button type="button" className="am-eye" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} title={show ? 'Hide password' : 'Show password'} tabIndex={-1}>
        <Icon name={show ? 'eye-slash' : 'eye'} />
      </button>
    </div>
  )
}

function Submit({ busy, children }) {
  return (
    <button type="submit" className="am-btn am-btn-go" disabled={busy}>
      {busy ? <i className="fas fa-circle-notch fa-spin" aria-hidden="true" /> : null} {children}
    </button>
  )
}

function Enter({ onDone }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [n, setN] = useState(0)

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (!email.trim() || !password) {
      setError('Invalid Email or Password!')
      setN((v) => v + 1)
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await post('/Account/LoginCred', { Email: email.trim(), Password: password })
      if (result === 'success') {
        onDone({ title: 'Welcome back!', text: 'Taking you back to the game...' })
        return
      }
      setError(String(result))
      setN((v) => v + 1)
    } catch {
      setError("Couldn't reach the server - check your connection and try again.")
      setN((v) => v + 1)
    }
    setBusy(false)
  }

  return (
    <form className="am-form" onSubmit={submit} noValidate>
      <Field id="am-email" label="Email">
        <input id="am-email" data-autofocus type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" placeholder="you@example.com" />
      </Field>
      <Field id="am-password" label="Password">
        <PasswordInput id="am-password" value={password} onChange={setPassword} autoComplete="current-password" placeholder="Your password" />
      </Field>
      <a className="am-forgot" href="/Account/Help">Forgot Password?</a>
      {error && (
        <p key={n} className="am-error am-form-error am-shake" role="alert">
          <Icon name="exclamation-circle" /> {error}
        </p>
      )}
      <div className="am-actions">
        <Submit busy={busy}>Login</Submit>
        <button type="button" className="am-btn am-btn-ghost" onClick={closeModal}>Close</button>
      </div>
    </form>
  )
}

function Join({ onDone }) {
  const [v, setV] = useState({ email: '', userName: '', password: '', retypePassword: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [pwOpen, setPwOpen] = useState(false) // the checklist shows once the password box is used
  const set = (k) => (val) => {
    setV((o) => ({ ...o, [k]: val }))
    if (errors[k]) setErrors((o) => ({ ...o, [k]: undefined }))
  }
  const score = strength(v.password)
  const matches = v.retypePassword && v.password === v.retypePassword

  function check() {
    const e = {}
    if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address.'
    const u = v.userName.trim()
    if (!u) e.userName = 'Choose a username.'
    else if (u.length < 3 || u.length > 30) e.userName = 'Use 3 to 30 characters.'
    if (!v.password) e.password = 'Choose a password.'
    else if (passwordMissing(v.password).length) e.password = `Your password needs ${passwordMissing(v.password).map((r) => r.need).join(', ')}.`
    else if (v.password !== v.retypePassword) e.retypePassword = "The passwords don't match."
    return e
  }

  async function submit(ev) {
    ev.preventDefault()
    if (busy) return
    const e = check()
    setErrors(e)
    setFormError('')
    if (Object.keys(e).length) {
      document.querySelector('.am-field-bad input')?.focus()
      return
    }
    setBusy(true)
    try {
      const r = await post('/Account/JoinJson', { email: v.email.trim(), userName: v.userName.trim(), password: v.password, retypePassword: v.retypePassword })
      if (r.ok) {
        onDone({ title: `Welcome to DragInWin, ${r.userName}!`, text: 'Your account is ready - taking you back to the game...' })
        return
      }
      setErrors(r.errors || {})
      setTimeout(() => document.querySelector('.am-field-bad input')?.focus(), 0)
    } catch {
      setFormError("Couldn't reach the server - check your connection and try again.")
    }
    setBusy(false)
  }

  return (
    <form className="am-form" onSubmit={submit} noValidate>
      <div className="am-stack">
        <Field id="am-j-email" label="Email" error={errors.email}>
          <input id="am-j-email" data-autofocus type="email" value={v.email} onChange={(e) => set('email')(e.target.value)} autoComplete="email" placeholder="you@example.com" aria-invalid={errors.email ? 'true' : undefined} />
        </Field>
        <Field id="am-j-user" label="Username" error={errors.userName}>
          <input id="am-j-user" type="text" value={v.userName} onChange={(e) => set('userName')(e.target.value)} autoComplete="username" placeholder="Pick a username" maxLength={30} aria-invalid={errors.userName ? 'true' : undefined} />
        </Field>
        <Field id="am-j-pw" label="Password" error={errors.password}>
          <PasswordInput id="am-j-pw" value={v.password} onChange={set('password')} autoComplete="new-password" placeholder="Choose a strong password" invalid={!!errors.password} onFocus={() => setPwOpen(true)} />
          {(pwOpen || v.password) && (
            <div className="am-pw-help">
              <div className={`am-meter am-meter-${score}`} aria-live="polite">
                <span className="am-meter-bar"><i style={{ width: `${score * 25}%` }} /></span>
                <span className="am-meter-label">{STRENGTH_LABEL[score]}</span>
              </div>
              <Rules pw={v.password} flag={!!errors.password} />
            </div>
          )}
        </Field>
        <Field
          id="am-j-pw2"
          label="Retype password"
          error={errors.retypePassword}
          hint={v.retypePassword ? (
            <p className={`am-match${matches ? ' am-match-ok' : ''}`}>
              <Icon name={matches ? 'check-circle' : 'circle'} /> {matches ? 'Passwords match' : 'Not the same yet'}
            </p>
          ) : null}
        >
          <PasswordInput id="am-j-pw2" value={v.retypePassword} onChange={set('retypePassword')} autoComplete="new-password" placeholder="Same password again" invalid={!!errors.retypePassword} />
        </Field>
      </div>
      <p className="am-terms">
        By clicking Join, you are indicating that you have read and acknowledge our{' '}
        <a href="/Account/Privacy" target="_blank" rel="noopener noreferrer">General Policies and Terms of Use</a>.
      </p>
      {formError && (
        <p className="am-error am-form-error am-shake" role="alert">
          <Icon name="exclamation-circle" /> {formError}
        </p>
      )}
      <div className="am-actions">
        <Submit busy={busy}>Join</Submit>
        <button type="button" className="am-btn am-btn-ghost" onClick={closeModal}>Close</button>
      </div>
    </form>
  )
}

function More() {
  return (
    <div className="am-more">
      <video controls preload="none" playsInline>
        <source src="/video/Join.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>
    </div>
  )
}

export default function App() {
  const [tab, setTab] = useState(() => (TABS.some((t) => t.id === window.__diwAuthTab) ? window.__diwAuthTab : 'enter'))
  const [done, setDone] = useState(null)
  const rootRef = useRef(null)

  const focusFirst = useCallback(() => {
    requestAnimationFrame(() => rootRef.current?.querySelector('[data-autofocus]')?.focus())
  }, [])

  // loginModalShow(tab) (header buttons, the game, ...) tells us which tab to open
  useEffect(() => {
    const onTab = (e) => {
      if (TABS.some((t) => t.id === e.detail)) setTab(e.detail)
    }
    window.addEventListener('diw-auth-tab', onTab)
    return () => window.removeEventListener('diw-auth-tab', onTab)
  }, [])

  // each time the pop-up opens: fresh state, first box focused
  useEffect(() => {
    const $ = window.jQuery
    if (!$) return undefined
    const el = $('#loginModal')
    const onShown = () => focusFirst()
    el.on('shown.bs.modal.am', onShown)
    return () => el.off('shown.bs.modal.am', onShown)
  }, [focusFirst])

  useEffect(() => {
    focusFirst()
  }, [tab, focusFirst])

  function finish(info) {
    setDone(info)
    // refresh in place: the page picks up the signed-in state (and the game starts a fresh round)
    // from the Advertise page the player lands on their profile instead
    const toProfile = /^\/advertise/i.test(window.location.pathname)
    setTimeout(() => {
      if (toProfile) window.location.href = '/Profile'
      else window.location.reload()
    }, 1100)
  }

  function onTabKey(e) {
    const i = TABS.findIndex((t) => t.id === tab)
    if (e.key === 'ArrowRight') setTab(TABS[(i + 1) % TABS.length].id)
    if (e.key === 'ArrowLeft') setTab(TABS[(i + TABS.length - 1) % TABS.length].id)
  }

  const index = TABS.findIndex((t) => t.id === tab)

  return (
    <div className="am-root" ref={rootRef}>
      <div className="am-head">
        <a href="/" className="am-logo"><img src="/img/logo/logo-text.png" alt="DragInWin" /></a>
        <button type="button" className="am-x" onClick={closeModal} aria-label="Close" title="Close">×</button>
        <h5 className="am-title">Keep Playing!!!!!!</h5>
      </div>

      {done ? (
        <div className="am-done" role="status">
          <span className="am-done-check"><Icon name="check" /></span>
          <h3>{done.title}</h3>
          <p><i className="fas fa-circle-notch fa-spin" aria-hidden="true" /> {done.text}</p>
        </div>
      ) : (
        <>
          <div className="am-tabs" role="tablist" aria-label="Enter or Join" style={{ '--i': index }} onKeyDown={onTabKey}>
            <span className="am-tab-pill" aria-hidden="true" />
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" id={`am-tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`am-pane-${t.id}`} tabIndex={tab === t.id ? 0 : -1} className={`am-tab${tab === t.id ? ' am-tab-on' : ''}`} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          {/* Enter and Join stay mounted (just hidden) so what you typed is still there when you switch back */}
          <div className="am-pane" role="tabpanel" id="am-pane-enter" aria-labelledby="am-tab-enter" hidden={tab !== 'enter'}>
            <Enter onDone={finish} />
          </div>
          <div className="am-pane" role="tabpanel" id="am-pane-join" aria-labelledby="am-tab-join" hidden={tab !== 'join'}>
            <Join onDone={finish} />
          </div>
          <div className="am-pane" role="tabpanel" id="am-pane-more" aria-labelledby="am-tab-more" hidden={tab !== 'more'}>
            {tab === 'more' && <More />}
          </div>
        </>
      )}
    </div>
  )
}
