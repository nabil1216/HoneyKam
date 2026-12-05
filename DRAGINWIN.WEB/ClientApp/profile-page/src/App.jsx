import { memo, useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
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
  if (r.phase === 'ok') {
    return (
      <p className="pp-hint pp-hint-ok">
        <i className="fas fa-check-circle" /> {r.detected} - looks good.
        {r.canBeMain === false && <span className="pp-hint-note"> It can be added, but only a live stream can be your main channel.</span>}
      </p>
    )
  }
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
      if (!res.ok) {
        // the server says why (e.g. "That's a recorded video. Only live streams can be added.")
        let why = ''
        try {
          why = (await res.json()).message || ''
        } catch {
          // no readable reason: the generic message below
        }
        throw new Error(why)
      }
      await onSaved(editing ? 'Channel updated!' : 'Channel added!')
    } catch (err) {
      setError(err && err.message ? err.message : editing ? 'Could not save the channel. Try again.' : 'Could not add the channel. Try again.')
      setSaving(false)
    }
  }

  return (
    <Drawer title={editing ? 'Edit channel' : 'Add channel'} subtitle="Paste a YouTube or Twitch link, or the embed code. Your main channel must be a live stream; your other channels can be recordings." onClose={onClose}>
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

// ---- invite: the owner's private link + QR code -------------------------------------------------
// Whoever opens the link (or scans the code) can view the profile; to chat they register or sign in.
function InviteDrawer({ profile, onClose }) {
  const base = `${window.location.origin}/Profile/${profile.userName}`
  // Nico's spec: display/share text capitalizes D, I, W in "DragInWin.com".
  const link = (profile.inviteCode ? `${base}?invite=${profile.inviteCode}` : base).replace(/draginwin\.com/i, 'DragInWin.com')
  const [qr, setQr] = useState(null)
  const [copied, setCopied] = useState(false)
  const message = `Join me on DragInWin: open my profile and chat with me. ${link}`

  useEffect(() => {
    let cancelled = false
    QRCode.toDataURL(link, { width: 640, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1C1421', light: '#ffffff' } })
      .then((url) => {
        if (!cancelled) setQr(url)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [link])

  async function copy() {
    let ok = false
    try {
      await navigator.clipboard.writeText(link)
      ok = true
    } catch {
      // no async clipboard (plain http, blocked, old browser): select the field and use the legacy copy
      const input = document.getElementById('pp-invite-link')
      if (input) {
        input.focus()
        input.select()
        input.setSelectionRange(0, link.length)
        try {
          ok = document.execCommand('copy')
        } catch {
          ok = false
        }
      }
    }
    setCopied(ok)
    if (ok) setTimeout(() => setCopied(false), 1800)
  }

  function download() {
    if (!qr) return
    const a = document.createElement('a')
    a.href = qr
    a.download = `draginwin-invite-${profile.userName}.png`
    a.click()
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: 'DragInWin invitation', text: 'Join me on DragInWin', url: link })
    } catch {
      // cancelled, or not supported: nothing to do
    }
  }

  return (
    <Drawer title="Invite people" subtitle="Anyone who opens this link or scans the code can view your profile. To chat with you they register or sign in." onClose={onClose}>
      <div className="pp-form">
        <div className="pp-form-body pp-invite">
          <div className="pp-qr">
            {qr ? <img src={qr} alt="QR code for your invite link" /> : <i className="fas fa-circle-notch fa-spin" />}
          </div>
          <button type="button" className="pp-btn pp-btn-ghost pp-block" onClick={download} disabled={!qr}><i className="fas fa-download" /> Download QR code</button>

          <label className="pp-label" htmlFor="pp-invite-link">Invite link</label>
          <div className="pp-copy-row">
            <input id="pp-invite-link" className="pp-input" value={link} readOnly onFocus={(e) => e.target.select()} />
            <button type="button" className={`pp-btn pp-btn-primary${copied ? ' pp-copied' : ''}`} onClick={copy}>
              <i className={copied ? 'fas fa-check' : 'fas fa-copy'} /> {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <span className="pp-label">Send it</span>
          <div className="pp-send-row">
            <a className="pp-btn pp-btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer"><i className="fab fa-whatsapp" /> WhatsApp</a>
            <a className="pp-btn pp-btn-ghost" href={`mailto:?subject=${encodeURIComponent('Join me on DragInWin')}&body=${encodeURIComponent(message)}`}><i className="fas fa-envelope" /> Email</a>
            {typeof navigator !== 'undefined' && navigator.share && (
              <button type="button" className="pp-btn pp-btn-ghost" onClick={nativeShare}><i className="fas fa-share-alt" /> More…</button>
            )}
          </div>
          <p className="pp-hint pp-hint-wait">Keep this link to the people you want to invite: anyone who has it can open your profile.</p>
        </div>
      </div>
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

// ---- public profile: same player + chat as the home page, pointed at this person ----
// The home page's video player (ClientApp/video) and chat (ClientApp/chat) mount into these two
// divs (their scripts run after this one). The player is told whose channels to play with
// data-slides-url, the chat which room with data-room. They never re-render from here.
const PlayerSlot = memo(function PlayerSlot({ slidesUrl }) {
  return <div id="video-root" data-slides-url={slidesUrl} />
})
const ChatSlot = memo(function ChatSlot({ room }) {
  return <div id="chat-root" data-room={room} />
})

function PublicStage({ profile, channels, catName }) {
  // -1: nothing is playing (the main channel isn't live, so the player shows that instead)
  const [activeIdx, setActiveIdx] = useState(profile.offline ? -1 : 0)
  const barter = profile.barter || []

  // the player says which channel is playing (its own dots / arrows / auto-advance included)
  useEffect(() => {
    const onChanged = (e) => setActiveIdx(e.detail.index)
    window.addEventListener('draginwin:channel-changed', onChanged)
    return () => window.removeEventListener('draginwin:channel-changed', onChanged)
  }, [])

  const play = (i) => window.dispatchEvent(new CustomEvent('draginwin:select-channel', { detail: { index: i } }))

  return (
    <div className="pp-stage">
      <div className="pp-stage-main streamView">
        {channels.length > 0 ? (
          <PlayerSlot slidesUrl={`/Profile/Slides?username=${encodeURIComponent(profile.userName)}`} />
        ) : (
          <div className="pp-player-empty"><i className="fas fa-tv" /><p>{profile.userName} has no channels yet.</p></div>
        )}
        <div className="container-fluid pp-chat-wrap">
          <ChatSlot room={profile.roomUserId} />
        </div>
      </div>

      <div className="pp-stage-side">
        <section className="pp-panel" style={{ '--i': 0 }}>
          <div className="pp-panel-head"><h2>Channels <span className="pp-count">{channels.length}</span></h2></div>
          <ul className="pp-list">
            {channels.map((c, i) => (
              <li key={c.id}>
                <button type="button" className={`pp-pick${i === activeIdx ? ' pp-pick-on' : ''}`} onClick={() => play(i)} aria-pressed={i === activeIdx}>
                  <span className="pp-pick-icon">{i === activeIdx ? <i className="fas fa-volume-up" /> : <i className="fas fa-play" />}</span>
                  <span className="pp-row-main">
                    <span className="pp-row-title">{c.primaryStatus === 1 && !c.ended && <i className="fas fa-star pp-star" title="Main channel" />}{c.title}</span>
                    <span className="pp-tags">
                      <span className="pp-tag pp-tag-cat">{catName(c.categoryId)}</span>
                      <span className={`pp-tag ${c.status === 0 ? 'pp-tag-twitch' : 'pp-tag-youtube'}`}>{c.status === 0 ? 'Twitch' : 'YouTube'}</span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {channels.length === 0 && <li className="pp-empty"><p>No channels yet.</p></li>}
          </ul>
        </section>

        <section className="pp-panel" style={{ '--i': 1 }}>
          <div className="pp-panel-head"><h2>Barter <span className="pp-count">{barter.length}</span></h2></div>
          <ul className="pp-list">
            {barter.map((b) => (
              <li key={b.id} className="pp-row">
                {b.imageUrl ? <img className="pp-thumb" src={b.imageUrl} alt="" /> : <span className="pp-thumb pp-thumb-none"><i className="fas fa-gift" /></span>}
                <div className="pp-row-main">
                  <span className="pp-row-title">{b.title}</span>
                  <span className="pp-tags">
                    {b.price && <span className="pp-tag pp-tag-price">${b.price}</span>}
                    <span className="pp-tag pp-tag-barter">For barter</span>
                  </span>
                </div>
                {b.adId && (
                  <a className="pp-mini pp-view" href={`/Blog/ProductTitle/${b.adId}`} target="_blank" rel="noreferrer">View <i className="fas fa-arrow-right" /></a>
                )}
              </li>
            ))}
            {barter.length === 0 && <li className="pp-empty"><p>Nothing up for barter right now.</p></li>}
          </ul>
        </section>
      </div>
    </div>
  )
}

function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null
  return (
    <div className="pp-pager">
      <button type="button" className="pp-icon" disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page"><i className="fas fa-chevron-left" /></button>
      <span>Page {page + 1} of {pages}</span>
      <button type="button" className="pp-icon" disabled={page >= pages - 1} onClick={() => onPage(page + 1)} aria-label="Next page"><i className="fas fa-chevron-right" /></button>
    </div>
  )
}

const ADS_PER_PAGE = 10

// Advertisements list: newest first (the server sends them that way), searchable, 10 per page
function AdsPanel({ ads }) {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const term = q.trim().toLowerCase()
  const shown = term ? ads.filter((a) => (a.title || '').toLowerCase().includes(term)) : ads
  const pages = Math.max(1, Math.ceil(shown.length / ADS_PER_PAGE))
  const cur = Math.min(page, pages - 1)
  const rows = shown.slice(cur * ADS_PER_PAGE, (cur + 1) * ADS_PER_PAGE)

  return (
    <section className="pp-panel" style={{ '--i': 2 }}>
      <div className="pp-panel-head">
        <h2>Advertisements <span className="pp-count">{ads.length}</span></h2>
      </div>
      {ads.length > 0 && (
        <div className="pp-search">
          <i className="fas fa-search" />
          <input type="search" value={q} placeholder="Search advertisements" aria-label="Search advertisements"
            onChange={(e) => { setQ(e.target.value); setPage(0) }} />
        </div>
      )}
      <ul className="pp-list">
        {rows.map((a) => (
          <li key={a.id} className="pp-row">
            <span className="pp-ad-thumb">
              {a.imageUrl ? <img src={a.imageUrl} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} /> : <i className="fas fa-image" />}
            </span>
            <div className="pp-row-main">
              <span className="pp-row-title">{a.title}</span>
              <span className="pp-tags"><span className="pp-tag pp-tag-price">${a.price}</span></span>
            </div>
            {a.clicks != null && (
              <span className="pp-clicks" title="Times visitors opened this ad">
                <i className="fas fa-mouse-pointer" /> <b>{a.clicks}</b> {a.clicks === 1 ? 'click' : 'clicks'}
              </span>
            )}
            <a className="pp-mini pp-view" href={`/Blog/ProductTitle/${a.id}`} target="_blank" rel="noreferrer">View <i className="fas fa-arrow-right" /></a>
          </li>
        ))}
        {ads.length === 0 && <li className="pp-empty"><p>No advertisements yet.</p></li>}
        {ads.length > 0 && shown.length === 0 && <li className="pp-empty"><p>No advertisements match "{q}".</p></li>}
      </ul>
      <Pager page={cur} pages={pages} onPage={setPage} />
    </section>
  )
}

export default function App({ profile }) {
  const { isOwn, categories } = profile
  // the owner manages by default; "Public view" shows them what a visitor sees (see ProfileController)
  const manage = isOwn && profile.mode !== 'public'
  const [channels, setChannels] = useState(profile.channels || [])
  const [drawer, setDrawer] = useState(null) // null | { type: 'add' } | { type: 'edit', channel } | { type: 'profile' }
  const [confirmId, setConfirmId] = useState(null)
  const [toast, setToast] = useState(null)
  const [toastBad, setToastBad] = useState(false)
  const notify = (text, bad = false) => {
    setToastBad(bad)
    setToast(text)
  }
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
    const res = await postForm(url, data)
    if (!res.ok) {
      // e.g. "That's a recorded video. Only a live stream can be your main channel."
      let why = 'Something went wrong. Try again.'
      try {
        why = (await res.json()).message || why
      } catch {
        // keep the generic message
      }
      notify(why, true)
      return
    }
    await reloadChannels(message)
  }

  async function removeChannel(id) {
    setConfirmId(null)
    await postForm('/Profile/DeleteChannels', { channelId: id })
    setChannels((list) => list.filter((c) => c.id !== id))
    notify('Channel deleted!')
  }

  async function changeGift(playId, status) {
    setGifts((g) => ({ ...g, [playId]: status }))
    await postForm('/Profile/UpdateGiftStatus', { playId, status })
    notify('Saved!')
  }

  const itemsWon = profile.itemsWon || []
  const [chQ, setChQ] = useState('')
  const [chPage, setChPage] = useState(0)
  const chTerm = chQ.trim().toLowerCase()
  const chShown = chTerm ? channels.filter((c) => (c.title || '').toLowerCase().includes(chTerm)) : channels
  const chPages = Math.max(1, Math.ceil(chShown.length / ADS_PER_PAGE))
  const chCur = Math.min(chPage, chPages - 1)
  const chRows = chShown.slice(chCur * ADS_PER_PAGE, (chCur + 1) * ADS_PER_PAGE)
  const [wonPage, setWonPage] = useState(0)
  const wonPages = Math.max(1, Math.ceil(itemsWon.length / ADS_PER_PAGE))
  const wonCur = Math.min(wonPage, wonPages - 1)
  const wonRows = itemsWon.slice(wonCur * ADS_PER_PAGE, (wonCur + 1) * ADS_PER_PAGE)
  const ads = profile.ads || []

  return (
    <div className={`pp-root${manage ? ' pp-own' : ''}`}>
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
        {isOwn && (
          <nav className="pp-tabs" aria-label="Profile view">
            <a className={`pp-tab${manage ? ' pp-tab-on' : ''}`} href="/Profile" aria-current={manage ? 'page' : undefined}><i className="fas fa-sliders-h" /> Manage</a>
            <a className={`pp-tab${!manage ? ' pp-tab-on' : ''}`} href="/Profile?view=public" aria-current={!manage ? 'page' : undefined}><i className="fas fa-eye" /> Public view</a>
          </nav>
        )}
        <div className="pp-head-actions">
          {manage && <PictureSlot currentImage={profile.avatarUrl} />}
          {isOwn && <button type="button" className="pp-btn pp-btn-ghost" onClick={() => setDrawer({ type: 'invite' })} title="Invite people with a link or QR code"><i className="fas fa-user-plus" /> Invite</button>}
          {manage && (
            <>
              <button type="button" className="pp-btn pp-btn-ghost" onClick={() => setDrawer({ type: 'profile' })}><i className="fas fa-user-edit" /> Edit profile</button>
              <button type="button" className="pp-btn pp-btn-primary pp-pulse" onClick={() => setDrawer({ type: 'add' })}><i className="fas fa-plus" /> Add channel</button>
            </>
          )}
        </div>
      </header>

      {!manage && <PublicStage profile={profile} channels={channels} catName={catName} />}

      {manage && (
      <div className="pp-panels">
        <section className="pp-panel" style={{ '--i': 0 }}>
          <div className="pp-panel-head">
            <h2>Channels <span className="pp-count">{channels.length}</span></h2>
          </div>
          {channels.length > 0 && (
            <div className="pp-search">
              <i className="fas fa-search" />
              <input type="search" value={chQ} placeholder="Search channels" aria-label="Search channels"
                onChange={(e) => { setChQ(e.target.value); setChPage(0) }} />
            </div>
          )}
          <ul className="pp-list">
            {chRows.map((c) => { const i = channels.indexOf(c); return (
              <li key={c.id} className="pp-row">
                <div className="pp-row-main">
                  <span className="pp-row-title">
                    {c.primaryStatus === 1 && !c.ended && <i className="fas fa-star pp-star" title="Main channel" />}
                    {c.title}
                  </span>
                  <span className="pp-tags">
                    <span className="pp-tag pp-tag-cat">{catName(c.categoryId)}</span>
                    <span className={`pp-tag ${c.status === 0 ? 'pp-tag-twitch' : 'pp-tag-youtube'}`}>{c.status === 0 ? 'Twitch' : 'YouTube'}</span>
                    {c.privacyStatus === 1 && <span className="pp-tag pp-tag-private"><i className="fas fa-lock" /> Private</span>}
                    {c.ended && <span className="pp-tag pp-tag-ended" title="Your main channel is no longer live, so it isn't the default any more. Pick a live channel as your main.">Main ended</span>}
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
                        className={`pp-icon${c.primaryStatus === 1 && !c.ended ? ' pp-icon-on' : ''}`}
                        title={c.primaryStatus === 1 && !c.ended ? 'Your main channel: plays first on the player' : 'Make this your main channel (it has to be a live stream)'}
                        aria-label={c.primaryStatus === 1 && !c.ended ? `${c.title} is your main channel` : `Make ${c.title} your main channel`}
                        aria-pressed={c.primaryStatus === 1 && !c.ended}
                        disabled={c.primaryStatus === 1 && !c.ended}
                        onClick={() => channelAction('/Profile/Primarychannels', { channelId: c.id }, 'Main channel updated!')}
                      >
                        <i className={c.primaryStatus === 1 && !c.ended ? 'fas fa-star' : 'far fa-star'} />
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
            )})}
            {channels.length > 0 && chShown.length === 0 && <li className="pp-empty"><p>No channels match "{chQ}".</p></li>}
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
          <Pager page={chCur} pages={chPages} onPage={setChPage} />
        </section>

        {isOwn && (
          <section className="pp-panel" style={{ '--i': 1 }}>
            <div className="pp-panel-head">
              <h2>Items won <span className="pp-count">{itemsWon.length}</span></h2>
            </div>
            <ul className="pp-list">
              {wonRows.map((w) => (
                <li key={w.playId} className="pp-row">
                  <span className="pp-ad-thumb">
                    {w.imageUrl ? <img src={w.imageUrl} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} /> : <i className="fas fa-gift" />}
                  </span>
                  <div className="pp-row-main">
                    <span className="pp-row-title">
                      {w.title
                        ? (w.adId ? <a className="pp-won-link" href={`/Blog/ProductTitle/${w.adId}`} target="_blank" rel="noreferrer">{w.title}</a> : w.title)
                        : <em className="pp-muted">Prize{w.prizeAmount ? ` $${w.prizeAmount}` : ''} (product no longer available)</em>}
                    </span>
                    <span className="pp-tags">
                      {(w.price || w.prizeAmount) && <span className="pp-tag pp-tag-price">${w.price || w.prizeAmount}</span>}
                      {w.won && <span className="pp-tag pp-tag-cat">Won {w.won}</span>}
                    </span>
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
            <Pager page={wonCur} pages={wonPages} onPage={setWonPage} />
          </section>
        )}

        <AdsPanel ads={ads} />
      </div>
      )}

      {drawer && drawer.type === 'add' && <ChannelDrawer categories={categories} channel={null} onClose={() => setDrawer(null)} onSaved={reloadChannels} />}
      {drawer && drawer.type === 'edit' && <ChannelDrawer categories={categories} channel={drawer.channel} onClose={() => setDrawer(null)} onSaved={reloadChannels} />}
      {drawer && drawer.type === 'invite' && <InviteDrawer profile={profile} onClose={() => setDrawer(null)} />}
      {drawer && drawer.type === 'profile' && <ProfileDrawer profile={profile} onClose={() => setDrawer(null)} />}

      {toast && (
        <div className={`pp-toast${toastBad ? ' pp-toast-bad' : ''}`} role="status">
          <i className={toastBad ? 'fas fa-exclamation-circle' : 'fas fa-check-circle'} /> {toast}
        </div>
      )}
    </div>
  )
}
