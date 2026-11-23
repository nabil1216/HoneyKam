import { useEffect, useState } from 'react'
import './App.css'

function typeLabel(status) {
  return status === 0 ? 'Twitch' : 'YouTube'
}

// Category chips: one tag per channel, picked from the admin-managed list.
function CategoryChips({ categories, value, onChange, idPrefix }) {
  return (
    <div className="cm-chips" role="radiogroup" aria-label="Category">
      {categories.map((cat) => (
        <button
          key={cat.id}
          id={`${idPrefix}-${cat.id}`}
          type="button"
          role="radio"
          aria-checked={value === cat.id}
          className={`cm-chip${value === cat.id ? ' cm-chip-on' : ''}`}
          onClick={() => onChange(cat.id)}
        >
          {cat.name}
        </button>
      ))}
    </div>
  )
}

function postForm(url, data) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data).toString(),
  })
}

// Client: "channel entry page is confusing... make the embedded things easier."
// People paste whatever they have (a normal link, a share link, a Twitch name, or the
// whole <iframe> embed code); the server (ChannelLinkParser, via /Profile/ResolveChannel)
// works out YouTube vs Twitch and what to store, so there is no type dropdown and no
// "embedded link" riddle. This hook asks it after a short pause in typing.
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

function Status({ r }) {
  if (r.phase === 'checking') return <p className="cm-status cm-status-wait"><i className="fas fa-circle-notch fa-spin" /> Checking…</p>
  if (r.phase === 'ok') return <p className="cm-status cm-status-ok"><i className="fas fa-check-circle" /> {r.detected} - looks good.</p>
  if (r.phase === 'bad') return <p className="cm-status cm-status-bad"><i className="fas fa-exclamation-circle" /> {r.message}</p>
  return null
}

export default function App({ username }) {
  const [channels, setChannels] = useState([])
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState([])

  const [addInput, setAddInput] = useState('')
  const [addTitle, setAddTitle] = useState('')
  const [titleTouched, setTitleTouched] = useState(false)
  const [addCategory, setAddCategory] = useState(null)
  const [adding, setAdding] = useState(false)
  const resolved = useResolve(addInput)

  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editLink, setEditLink] = useState('')
  const [editCategory, setEditCategory] = useState(null)
  const editResolved = useResolve(editingId != null ? editLink : '')

  const [removeConfirmId, setRemoveConfirmId] = useState(null)
  const [toast, setToast] = useState(null)

  function showToast(text) {
    setToast(text)
  }

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 1800)
    return () => clearTimeout(id)
  }, [toast])

  // fill the title with the video's own name until the person types their own
  useEffect(() => {
    if (resolved.phase === 'ok' && !titleTouched) setAddTitle(resolved.suggestedTitle || '')
    if (resolved.phase === 'idle' && !titleTouched) setAddTitle('')
  }, [resolved, titleTouched])

  function loadChannels() {
    setLoading(true)
    fetch('/Profile/GetAllChannels')
      .then((r) => r.json())
      .then((data) => {
        setChannels(data || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    loadChannels()
    fetch('/Profile/GetChannelCategories')
      .then((r) => r.json())
      .then((data) => setCategories(data || []))
      .catch(() => {})
  }, [])

  function categoryName(id) {
    const found = categories.find((cat) => cat.id === id)
    if (found) return found.name
    const other = categories.find((cat) => cat.name === 'Other')
    return other ? other.name : 'Other'
  }

  // channels filed before categories existed (CategoryId 0) show as "Other" in the picker too
  function categoryForEdit(id) {
    if (categories.some((cat) => cat.id === id)) return id
    const other = categories.find((cat) => cat.name === 'Other')
    return other ? other.id : null
  }

  const canAdd = resolved.phase === 'ok' && addTitle.trim().length > 0 && addCategory != null && !adding

  async function handleAdd(e) {
    e.preventDefault()
    if (!canAdd) return
    setAdding(true)
    await postForm('/Profile/Submitchannels', { title: addTitle.trim(), name: addInput.trim(), status: resolved.status, categoryId: addCategory })
    setAddInput('')
    setAddCategory(null)
    setAddTitle('')
    setTitleTouched(false)
    setAdding(false)
    loadChannels()
    showToast('Added Channel!')
  }

  function startEdit(c) {
    setEditingId(c.id)
    setEditTitle(c.title || '')
    setEditLink(c.status === 0 ? `https://www.twitch.tv/${c.link}` : c.link || '')
    setEditCategory(categoryForEdit(c.categoryId))
  }

  function cancelEdit() {
    setEditingId(null)
  }

  const canSave = editResolved.phase === 'ok' && editTitle.trim().length > 0 && editCategory != null

  async function handleSaveEdit(channelId) {
    if (!canSave) return
    await postForm('/Profile/Updatechannels', { channelId, title: editTitle.trim(), name: editLink.trim(), status: editResolved.status, categoryId: editCategory })
    setEditingId(null)
    loadChannels()
    showToast('Channel Updated!')
  }

  async function confirmRemove() {
    const channelId = removeConfirmId
    setRemoveConfirmId(null)
    await postForm('/Profile/DeleteChannels', { channelId })
    loadChannels()
    showToast('Deleted Channel!')
  }

  // Client: "primary and serial number is confusing" - positions are now plain
  // 1, 2, 3 with Up/Down buttons (no typing a 0-based number), and "Primary" is
  // the clearly labelled Main channel, one at a time.
  async function moveChannel(channelId, direction) {
    await postForm('/Profile/MoveChannel', { channelId, direction })
    loadChannels()
  }

  async function makeMain(channelId) {
    const res = await postForm('/Profile/Primarychannels', { channelId })
    if (!res.ok) {
      // only a live stream can be the main channel
      let why = 'Could not change your main channel.'
      try {
        why = (await res.json()).message || why
      } catch {
        // keep the generic message
      }
      showToast(why)
      return
    }
    loadChannels()
    showToast('Main channel updated!')
  }

  async function togglePrivate(channelId) {
    await postForm('/Profile/Privacychannels', { channelId })
    loadChannels()
  }

  async function handleShare() {
    const url = `${window.location.origin}/Profile/${username}`
    // Nico's spec: display/share text capitalizes D, I, W in "DragInWin.com".
    const displayUrl = url.replace(/draginwin\.com/i, 'DragInWin.com')
    try {
      await navigator.clipboard.writeText(displayUrl)
    } catch {
      // clipboard API unavailable/denied - the toast below still confirms intent
    }
    showToast('Copied Link.')
  }

  return (
    <div className="cm-root">
      <div className="cm-header-row">
        <h5>Channel Link</h5>
        <button type="button" className="cm-share-btn" onClick={handleShare} title="Copy the link to your channel page">Share</button>
      </div>

      <form className="cm-add" onSubmit={handleAdd}>
        <label className="cm-add-label" htmlFor="cm-add-input">Add a channel</label>
        <p className="cm-add-help">Paste a YouTube or Twitch link, or the embed code. Your main channel must be a live stream; the others can be recordings.</p>
        <input
          id="cm-add-input"
          className={`cm-add-input${resolved.phase === 'bad' ? ' cm-add-input-bad' : ''}${resolved.phase === 'ok' ? ' cm-add-input-ok' : ''}`}
          type="text"
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste your link here"
          value={addInput}
          onChange={(e) => setAddInput(e.target.value)}
        />
        <Status r={resolved} />
        {resolved.phase === 'idle' && (
          <ul className="cm-examples">
            <li>youtube.com/watch?v=…</li>
            <li>youtu.be/…</li>
            <li>twitch.tv/name</li>
            <li>&lt;iframe …&gt; embed code</li>
          </ul>
        )}

        {resolved.phase === 'ok' && (
          <div className="cm-preview-row">
            <div className="cm-preview">
              <iframe
                key={resolved.link}
                src={previewSrc(resolved)}
                title="Preview"
                allow="encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="cm-preview-side">
              <label className="cm-add-label" htmlFor="cm-add-title">Title</label>
              <input
                id="cm-add-title"
                className="cm-add-title"
                type="text"
                placeholder="Name shown for this channel"
                value={addTitle}
                onChange={(e) => {
                  setAddTitle(e.target.value)
                  setTitleTouched(true)
                }}
              />
              <span className="cm-add-label" id="cm-add-cat-label">Category</span>
              <CategoryChips categories={categories} value={addCategory} onChange={setAddCategory} idPrefix="cm-add-cat" />
              <button type="submit" className="cm-add-btn" disabled={!canAdd}>Add channel</button>
            </div>
          </div>
        )}
      </form>

      {loading ? (
        <p className="cm-loading">Loading channels…</p>
      ) : (
        <div className="cm-table-wrap">
          <table className="cm-table">
            <thead>
              <tr>
                <th title="The order your channels appear in on your channel page. Use the arrows to move one.">Position</th>
                <th>Channel</th>
                <th title="Your main channel plays first on the DragInWin video player when you are signed in. You can have one.">Main channel</th>
                <th title="Tick to hide this channel from other people">Private</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {channels.map((c, i) => (
                <tr key={c.id} className={c.primaryStatus === 1 ? 'cm-row-main' : ''}>
                  {editingId === c.id ? (
                    <td colSpan={5}>
                      <div className="cm-edit-row">
                        <input
                          type="text"
                          className="cm-edit-link"
                          value={editLink}
                          onChange={(e) => setEditLink(e.target.value)}
                          placeholder="YouTube or Twitch link, or embed code"
                        />
                        <input
                          type="text"
                          className="cm-edit-title"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Title"
                        />
                        <CategoryChips categories={categories} value={editCategory} onChange={setEditCategory} idPrefix={`cm-edit-cat-${c.id}`} />
                        <button type="button" className="cm-btn-save" disabled={!canSave} onClick={() => handleSaveEdit(c.id)}>Save</button>
                        <button type="button" className="cm-btn-cancel" onClick={cancelEdit}>Cancel</button>
                      </div>
                      <Status r={editResolved} />
                    </td>
                  ) : (
                    <>
                      <td className="cm-position">
                        <span className="cm-position-num" aria-label={`Position ${i + 1}`}>{i + 1}</span>
                        <span className="cm-move">
                          <button type="button" title="Move up" aria-label={`Move ${c.title} up`} disabled={i === 0} onClick={() => moveChannel(c.id, 'up')}><i className="fas fa-chevron-up" /></button>
                          <button type="button" title="Move down" aria-label={`Move ${c.title} down`} disabled={i === channels.length - 1} onClick={() => moveChannel(c.id, 'down')}><i className="fas fa-chevron-down" /></button>
                        </span>
                      </td>
                      <td className="cm-channel-cell">
                        <span className={`cm-badge cm-badge-${c.status === 0 ? 'twitch' : 'youtube'}`}>{typeLabel(c.status)}</span>
                        <span className="cm-badge cm-badge-cat">{categoryName(c.categoryId)}</span>
                        <span className="cm-channel-title">{c.title}</span>
                        <span className="cm-channel-link" title={c.link}>{c.link}</span>
                      </td>
                      <td className="cm-center">
                        {c.primaryStatus === 1 ? (
                          <span className="cm-main-badge" title="This is your main channel - it plays first on the player when you are signed in"><i className="fas fa-star" /> Main</span>
                        ) : (
                          <button type="button" className="cm-make-main" title="Play this one first on the player" aria-label={`Make ${c.title} your main channel`} onClick={() => makeMain(c.id)}><i className="far fa-star" /> Make main</button>
                        )}
                      </td>
                      <td className="cm-center">
                        <input type="checkbox" aria-label={`Private: ${c.title}`} checked={c.privacyStatus === 1} onChange={() => togglePrivate(c.id)} />
                      </td>
                      <td className="cm-actions">
                        <button type="button" className="cm-act cm-act-edit" onClick={() => startEdit(c)}><i className="fas fa-pen" /> Edit</button>
                        <button type="button" className="cm-act cm-act-del" onClick={() => setRemoveConfirmId(c.id)}><i className="fas fa-trash" /> Delete</button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
              {channels.length === 0 && (
                <tr>
                  <td colSpan={5} className="cm-empty">No channels yet - paste your first link above.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && channels.length > 0 && (
        <ul className="cm-legend">
          <li><i className="fas fa-star" /> <b>Main channel</b> plays first on the DragInWin player when you are signed in. You can have one.</li>
          <li><b>Position</b> is the order your channels show on your channel page - use the arrows to move one.</li>
          <li><b>Private</b> hides a channel from other people.</li>
        </ul>
      )}

      {removeConfirmId != null && (
        <div className="cm-modal-backdrop" onClick={() => setRemoveConfirmId(null)}>
          <div className="cm-modal" onClick={(e) => e.stopPropagation()}>
            <i className="fas fa-exclamation-circle cm-modal-icon" />
            <p>Confirm removal</p>
            <div className="cm-modal-actions">
              <button type="button" className="cm-btn-delete" onClick={confirmRemove}>Delete</button>
              <button type="button" className="cm-btn-keep" onClick={() => setRemoveConfirmId(null)}>Keep</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="cm-toast">
          <i className="fas fa-check-circle" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
