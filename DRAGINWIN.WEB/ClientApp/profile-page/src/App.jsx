import { memo, useEffect, useRef, useState } from 'react'
import './App.css'

function postForm(url, data) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data).toString(),
  })
}

// ---- link check (same server-side parser the channel manager uses) -------------------------
// People paste whatever they have (link, share link, Twitch name, <iframe> embed code); the
// server (ChannelLinkParser via /Profile/ResolveChannel) works out YouTube vs Twitch and what
// to store. This hook asks it after a short pause in typing.
function useResolve(input) {
  const [state, setState] = useState({ phase: 'idle' }) // idle | checking | ok | bad

  useEffect(() => {
    const text = input.trim()
    if (!text) {
      setState({ phase: 'idle' })
      return undefined
    }
    setState({ phase: 'checking' })
    let cancelled = false
    const t = setTimeout(() => {
      fetch(`/Profile/ResolveChannel?input=${encodeURIComponent(text)}`)
        .then((r) => r.json())
        .then((d) => {
          if (cancelled) return
          setState(d.ok ? { phase: 'ok', ...d } : { phase: 'bad', message: d.message })
        })
        .catch(() => {
          if (!cancelled) setState({ phase: 'bad', message: "Couldn't check that link just now - check your connection and try again." })
        })
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [input])

  return state
}

function previewSrc(r) {
  if (r.status === 0) {
    return `https://player.twitch.tv/?channel=${encodeURIComponent(r.link)}&parent=${window.location.hostname}&autoplay=false&muted=true`
  }
  return `${r.link}${r.link.includes('?') ? '&' : '?'}rel=0`
}

function LinkStatus({ r }) {
  if (r.phase === 'checking') return <p className="pp-hint pp-hint-wait"><i className="fas fa-circle-notch fa-spin" /> Checking…</p>
  if (r.phase === 'ok') return <p className="pp-hint pp-hint-ok"><i className="fas fa-check-circle" /> {r.detected} - looks good.</p>
  if (r.phase === 'bad') return <p className="pp-hint pp-hint-bad"><i className="fas fa-exclamation-circle" /> {r.message}</p>
  return null
}

// ---- slide-over drawer (Esc / backdrop / X close it) ---------------------------------------
function Drawer({ title, subtitle, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="pp-drawer-wrap">
      <div className="pp-drawer-backdrop" onClick={onClose} />
      <aside className="pp-drawer" role="dialog" aria-modal="true" aria-label={title}>
        <header className="pp-drawer-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="pp-x" onClick={onClose} aria-label="Close"><i className="fas fa-times" /></button>
        </header>
        {children}
      </aside>
    </div>
  )
}

function Chips({ categories, value, onChange }) {
  return (
    <div className="pp-chips" role="radiogroup" aria-label="Category">
      {categories.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={value === c.id}
          className={`pp-chip${value === c.id ? ' pp-chip-on' : ''}`}
          onClick={() => onChange(c.id)}
        >
          {c.name}
        </button>
      ))}
    </div>
  )
}

// ---- add / edit a channel -------------------------------------------------------------------
function ChannelDrawer({ categories, channel, onClose, onSaved }) {
  const editing = channel != null
  const [input, setInput] = useState(editing ? (channel.status === 0 ? `https://www.twitch.tv/${channel.link}` : channel.link || '') : '')
  const [title, setTitle] = useState(editing ? channel.title || '' : '')
  const [titleTouched, setTitleTouched] = useState(editing)
  const [category, setCategory] = useState(() => {
    if (!editing) return null
    if (categories.some((c) => c.id === channel.categoryId)) return channel.categoryId
    const other = categories.find((c) => c.name === 'Other')
    return other ? other.id : null // channels filed before categories existed show as "Other"
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const resolved = useResolve(input)
  const firstRef = useRef(null)

  useEffect(() => {
    if (firstRef.current) firstRef.current.focus()
  }, [])

  // fill the title with the video's own name until the person types their own
  useEffect(() => {
    if (resolved.phase === 'ok' && !titleTouched) setTitle(resolved.suggestedTitle || '')
    if (resolved.phase === 'idle' && !titleTouched) setTitle('')
  }, [resolved, titleTouched])

  const canSave = resolved.phase === 'ok' && title.trim().length > 0 && category != null && !saving

  async function submit(e) {
    e.preventDefault()
    if (!canSave) return
    setSaving(true)
    setError('')
    try {
      const body = { title: title.trim(), name: input.trim(), status: resolved.status, categoryId: category }
      const res = await postForm(editing ? '/Profile/Updatechannels' : '/Profile/Submitchannels', editing ? { ...body, channelId: channel.id } : body)
      if (!res.ok) throw new Error('bad status')
      await onSaved(editing ? 'Channel updated!' : 'Channel added!')
    } catch {
      setError(editing ? 'Could not save the channel. Try again.' : 'Could not add the channel. Try again.')
      setSaving(false)
    }
  }

  return (
    <Drawer title={editing ? 'Edit channel' : 'Add channel'} subtitle="Paste a YouTube or Twitch link, or the embed code. We work out the rest." onClose={onClose}>
      <form className="pp-form" onSubmit={submit}>
        <div className="pp-form-body">
          <label className="pp-label" htmlFor="pp-ch-link">Channel link</label>
          <input
            id="pp-ch-link"
            ref={firstRef}
            className={`pp-input${resolved.phase === 'bad' ? ' pp-input-bad' : ''}${resolved.phase === 'ok' ? ' pp-input-ok' : ''}`}
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="youtube.com/watch?v=… or twitch.tv/name"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <LinkStatus r={resolved} />

          {resolved.phase === 'ok' && (
            <div className="pp-preview">
              <iframe key={resolved.link} src={previewSrc(resolved)} title="Preview" allow="encrypted-media; picture-in-picture" allowFullScreen />
            </div>
          )}

          <label className="pp-label" htmlFor="pp-ch-title">Title</label>
          <input
            id="pp-ch-title"
            className="pp-input"
            type="text"
            placeholder="Name shown for this channel"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              setTitleTouched(true)
            }}
          />

          <span className="pp-label" id="pp-ch-cat">Category</span>
          <Chips categories={categories} value={category} onChange={setCategory} />
        </div>

        <footer className="pp-drawer-foot">
          {error && <p className="pp-hint pp-hint-bad pp-foot-error">{error}</p>}
          <div className="pp-foot-row">
            <button type="button" className="pp-btn pp-btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="pp-btn pp-btn-primary" disabled={!canSave}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add channel'}
            </button>
          </div>
        </footer>
      </form>
    </Drawer>
  )
}

// ---- edit profile (plain form post, the server redirects back to /Profile) ----------------
function ProfileDrawer({ profile, onClose }) {
  const u = profile.user || {}
  const field = (name, label, props = {}) => (
    <div className="pp-field">
      <label className="pp-label" htmlFor={`pp-f-${name}`}>{label}</label>
      <input id={`pp-f-${name}`} className="pp-input" name={name} defaultValue={u[name] || ''} {...props} />
    </div>
  )
  return (
    <Drawer title="Edit profile" subtitle="Your details and where prizes are shipped." onClose={onClose}>
      <form className="pp-form" method="post" action="/Profile/UpdateProfile">
        <div className="pp-form-body">
          <div className="pp-field">
            <label className="pp-label" htmlFor="pp-f-username">User name</label>
            <input id="pp-f-username" className="pp-input" value={profile.userName} disabled readOnly />
          </div>
          <div className="pp-grid2">
            {field('firstName', 'First name')}
            {field('lastname', 'Last name')}
          </div>
          <div className="pp-grid2">
            {field('dob', 'Date of birth', { type: 'date' })}
            <div className="pp-field">
              <label className="pp-label" htmlFor="pp-f-gender">Gender</label>
              <select id="pp-f-gender" className="pp-input" name="gender" defaultValue={u.gender || ''}>
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
          </div>
          {field('email', 'Email', { type: 'email' })}
          <p className="pp-section">Ship to</p>
          <div className="pp-grid2">
            {field('number', 'Number')}
            {field('ext', 'Ext.')}
          </div>
          {field('street', 'Street')}
          <div className="pp-grid2">
            {field('city', 'City')}
            {field('zip', 'Zip')}
          </div>
        </div>
        <footer className="pp-drawer-foot">
          <div className="pp-foot-row">
            <button type="button" className="pp-btn pp-btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="pp-btn pp-btn-primary">Save</button>
          </div>
        </footer>
      </form>
    </Drawer>
  )
}

// The change-picture app (a separate micro-frontend) mounts itself into this div when its
// script runs. It never re-renders, so React leaves what that app puts inside alone.
const PictureSlot = memo(function PictureSlot({ currentImage }) {
  return <div id="change-picture-root" data-current-image={currentImage} />
})

function Avatar({ profile }) {
  return (
    <img
      className="pp-avatar"
      src={profile.avatarUrl}
      alt=""
      onError={(e) => {
        e.currentTarget.onerror = null
        e.currentTarget.src = '/img/logo/logo.png'
      }}
    />
  )
}

export default function App({ profile }) {
  const { isOwn, categories } = profile
  const [channels, setChannels] = useState(profile.channels || [])
  const [drawer, setDrawer] = useState(null) // null | { type: 'add' } | { type: 'edit', channel } | { type: 'profile' }
  const [confirmId, setConfirmId] = useState(null)
  const [toast, setToast] = useState(null)
  const [gifts, setGifts] = useState(() => Object.fromEntries((profile.itemsWon || []).map((w) => [w.playId, w.giftStatus])))

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 1800)
    return () => clearTimeout(id)
  }, [toast])

  const catName = (id) => {
    const c = categories.find((x) => x.id === id) || categories.find((x) => x.name === 'Other')
    return c ? c.name : 'Other'
  }

  async function reloadChannels(message) {
    try {
      const r = await fetch('/Profile/GetAllChannels')
      const data = await r.json()
      setChannels((data || []).filter((c) => c.link !== 'Admin'))
    } catch {
      // keep what is on screen; the next page load shows the truth
    }
    setDrawer(null)
    if (message) setToast(message)
  }

  // reorder / main channel / private: same endpoints the old channel page used
  async function channelAction(url, data, message) {
    await postForm(url, data)
    await reloadChannels(message)
  }

  async function share() {
    const url = `${window.location.origin}/Profile/${profile.userName}`
    // Nico's spec: display/share text capitalizes D, I, W in "DragInWin.com".
    const text = url.replace(/draginwin\.com/i, 'DragInWin.com')
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // clipboard blocked: the toast still confirms the intent
    }
    setToast('Link copied!')
  }

  async function removeChannel(id) {
    setConfirmId(null)
    await postForm('/Profile/DeleteChannels', { channelId: id })
    setChannels((list) => list.filter((c) => c.id !== id))
    setToast('Channel deleted!')
  }

  async function changeGift(playId, status) {
    setGifts((g) => ({ ...g, [playId]: status }))
    await postForm('/Profile/UpdateGiftStatus', { playId, status })
    setToast('Saved!')
  }

  const itemsWon = profile.itemsWon || []
  const ads = profile.ads || []

  return (
    <div className={`pp-root${isOwn ? ' pp-own' : ''}`}>
      <header className="pp-head">
        <Avatar profile={profile} />
        <div className="pp-who">
          <h1>{profile.userName}</h1>
          <p><i className="fas fa-trophy" /> {profile.wins} {profile.wins === 1 ? 'win' : 'wins'}</p>
        </div>
        <ul className="pp-social" aria-label="Social links">
          <li><a href="#" aria-label="Facebook"><i className="fab fa-facebook-f" /></a></li>
          <li><a href="#" aria-label="Instagram"><i className="fab fa-instagram" /></a></li>
          <li><a href="#" aria-label="Twitter"><i className="fab fa-twitter" /></a></li>
          <li><a href="#" aria-label="YouTube"><i className="fab fa-youtube" /></a></li>
          <li><a href="#" aria-label="Twitch"><i className="fab fa-twitch" /></a></li>
        </ul>
        <div className="pp-head-actions">
          {isOwn && <PictureSlot currentImage={profile.avatarUrl} />}
          <button type="button" className="pp-btn pp-btn-ghost" onClick={share} title="Copy the link to this profile"><i className="fas fa-share-alt" /> Share</button>
          {isOwn && (
            <>
              <button type="button" className="pp-btn pp-btn-ghost" onClick={() => setDrawer({ type: 'profile' })}><i className="fas fa-user-edit" /> Edit profile</button>
              <button type="button" className="pp-btn pp-btn-primary pp-pulse" onClick={() => setDrawer({ type: 'add' })}><i className="fas fa-plus" /> Add channel</button>
            </>
          )}
        </div>
      </header>

      <div className="pp-panels">
        <section className="pp-panel" style={{ '--i': 0 }}>
          <div className="pp-panel-head">
            <h2>Channels <span className="pp-count">{channels.length}</span></h2>
          </div>
          <ul className="pp-list">
            {channels.map((c, i) => (
              <li key={c.id} className="pp-row">
                <div className="pp-row-main">
                  <span className="pp-row-title">
                    {c.primaryStatus === 1 && <i className="fas fa-star pp-star" title="Main channel" />}
                    {c.title}
                  </span>
                  <span className="pp-tags">
                    <span className="pp-tag pp-tag-cat">{catName(c.categoryId)}</span>
                    <span className={`pp-tag ${c.status === 0 ? 'pp-tag-twitch' : 'pp-tag-youtube'}`}>{c.status === 0 ? 'Twitch' : 'YouTube'}</span>
                    {c.privacyStatus === 1 && <span className="pp-tag pp-tag-private"><i className="fas fa-lock" /> Private</span>}
                  </span>
                </div>
                {isOwn &&
                  (confirmId === c.id ? (
                    <div className="pp-row-actions pp-confirm">
                      <span>Delete?</span>
                      <button type="button" className="pp-mini pp-mini-del" onClick={() => removeChannel(c.id)}>Yes</button>
                      <button type="button" className="pp-mini" onClick={() => setConfirmId(null)}>No</button>
                    </div>
                  ) : (
                    <div className="pp-row-actions">
                      <button type="button" className="pp-icon" title="Move up" aria-label={`Move ${c.title} up`} disabled={i === 0} onClick={() => channelAction('/Profile/MoveChannel', { channelId: c.id, direction: 'up' })}><i className="fas fa-chevron-up" /></button>
                      <button type="button" className="pp-icon" title="Move down" aria-label={`Move ${c.title} down`} disabled={i === channels.length - 1} onClick={() => channelAction('/Profile/MoveChannel', { channelId: c.id, direction: 'down' })}><i className="fas fa-chevron-down" /></button>
                      <button
                        type="button"
                        className={`pp-icon${c.primaryStatus === 1 ? ' pp-icon-on' : ''}`}
                        title={c.primaryStatus === 1 ? 'Your main channel: plays first on the player' : 'Make this your main channel'}
                        aria-label={c.primaryStatus === 1 ? `${c.title} is your main channel` : `Make ${c.title} your main channel`}
                        aria-pressed={c.primaryStatus === 1}
                        disabled={c.primaryStatus === 1}
                        onClick={() => channelAction('/Profile/Primarychannels', { channelId: c.id }, 'Main channel updated!')}
                      >
                        <i className={c.primaryStatus === 1 ? 'fas fa-star' : 'far fa-star'} />
                      </button>
                      <button
                        type="button"
                        className={`pp-icon${c.privacyStatus === 1 ? ' pp-icon-on' : ''}`}
                        title={c.privacyStatus === 1 ? 'Private: hidden from other people. Click to make public' : 'Public. Click to hide from other people'}
                        aria-label={c.privacyStatus === 1 ? `${c.title} is private, make public` : `Make ${c.title} private`}
                        aria-pressed={c.privacyStatus === 1}
                        onClick={() => channelAction('/Profile/Privacychannels', { channelId: c.id }, c.privacyStatus === 1 ? 'Channel is public' : 'Channel is private')}
                      >
                        <i className={c.privacyStatus === 1 ? 'fas fa-lock' : 'fas fa-lock-open'} />
                      </button>
                      <button type="button" className="pp-icon" title="Edit" aria-label={`Edit ${c.title}`} onClick={() => setDrawer({ type: 'edit', channel: c })}><i className="fas fa-pen" /></button>
                      <button type="button" className="pp-icon pp-icon-del" title="Delete" aria-label={`Delete ${c.title}`} onClick={() => setConfirmId(c.id)}><i className="fas fa-trash" /></button>
                    </div>
                  ))}
              </li>
            ))}
            {channels.length === 0 && (
              <li className="pp-empty">
                {isOwn ? (
                  <>
                    <p>No channels yet.</p>
                    <button type="button" className="pp-btn pp-btn-primary" onClick={() => setDrawer({ type: 'add' })}><i className="fas fa-plus" /> Add your first channel</button>
                  </>
                ) : (
                  <p>No channels yet.</p>
                )}
              </li>
            )}
          </ul>
        </section>

        {isOwn && (
          <section className="pp-panel" style={{ '--i': 1 }}>
            <div className="pp-panel-head">
              <h2>Items won <span className="pp-count">{itemsWon.length}</span></h2>
            </div>
            <ul className="pp-list">
              {itemsWon.map((w) => (
                <li key={w.playId} className="pp-row">
                  <div className="pp-row-main">
                    <span className="pp-row-title">{w.title || <em className="pp-muted">(item unavailable)</em>}</span>
                  </div>
                  <select className="pp-select" aria-label={`Status of ${w.title || 'item'}`} value={gifts[w.playId]} onChange={(e) => changeGift(w.playId, e.target.value)}>
                    <option value="Unclaimed">Unclaimed</option>
                    <option value="Claimed">Claimed</option>
                    <option value="Used">Used</option>
                    <option value="Barter">Barter</option>
                  </select>
                </li>
              ))}
              {itemsWon.length === 0 && <li className="pp-empty"><p>No prizes won yet.</p></li>}
            </ul>
          </section>
        )}

        <section className="pp-panel" style={{ '--i': 2 }}>
          <div className="pp-panel-head">
            <h2>Advertisements <span className="pp-count">{ads.length}</span></h2>
          </div>
          <ul className="pp-list">
            {ads.map((a) => (
              <li key={a.id} className="pp-row">
                <div className="pp-row-main">
                  <span className="pp-row-title">{a.title}</span>
                  <span className="pp-tags"><span className="pp-tag pp-tag-price">${a.price}</span></span>
                </div>
                <a className="pp-mini pp-view" href={`/Blog/ProductTitle/${a.id}`} target="_blank" rel="noreferrer">View <i className="fas fa-arrow-right" /></a>
              </li>
            ))}
            {ads.length === 0 && <li className="pp-empty"><p>No advertisements yet.</p></li>}
          </ul>
        </section>
      </div>

      {drawer && drawer.type === 'add' && <ChannelDrawer categories={categories} channel={null} onClose={() => setDrawer(null)} onSaved={reloadChannels} />}
      {drawer && drawer.type === 'edit' && <ChannelDrawer categories={categories} channel={drawer.channel} onClose={() => setDrawer(null)} onSaved={reloadChannels} />}
      {drawer && drawer.type === 'profile' && <ProfileDrawer profile={profile} onClose={() => setDrawer(null)} />}

      {toast && (
        <div className="pp-toast" role="status">
          <i className="fas fa-check-circle" /> {toast}
        </div>
      )}
    </div>
  )
}
