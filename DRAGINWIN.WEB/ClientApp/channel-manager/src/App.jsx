import { useEffect, useState } from 'react'
import './App.css'

const TYPES = [
  { value: 0, label: 'Twitch' },
  { value: 1, label: 'YouTube' },
]

function typeLabel(status) {
  return status === 0 ? 'Twitch' : 'YouTube'
}

function postForm(url, data) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data).toString(),
  })
}

export default function App({ username }) {
  const [channels, setChannels] = useState([])
  const [loading, setLoading] = useState(true)
  const [addTitle, setAddTitle] = useState('')
  const [addLink, setAddLink] = useState('')
  const [addType, setAddType] = useState(0)
  const [adding, setAdding] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editLink, setEditLink] = useState('')
  const [editType, setEditType] = useState(0)

  const [orderDrafts, setOrderDrafts] = useState({})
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
  }, [])

  async function handleAdd(e) {
    e.preventDefault()
    if (!addTitle.trim() || !addLink.trim() || adding) return
    setAdding(true)
    await postForm('/Profile/Submitchannels', { title: addTitle, name: addLink, status: addType })
    setAddTitle('')
    setAddLink('')
    setAddType(0)
    setAdding(false)
    loadChannels()
    showToast('Added Channel!')
  }

  function startEdit(c) {
    setEditingId(c.id)
    setEditTitle(c.title || '')
    setEditLink(c.link || '')
    setEditType(c.status)
  }

  function cancelEdit() {
    setEditingId(null)
  }

  async function handleSaveEdit(channelId) {
    await postForm('/Profile/Updatechannels', { channelId, title: editTitle, name: editLink, status: editType })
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

  async function handleReorder(channelId) {
    const order = orderDrafts[channelId]
    if (order == null || order === '') return
    await postForm('/Profile/UpdateRankChannels', { channelId, order })
    loadChannels()
    showToast('Order Updated!')
  }

  async function togglePrimary(channelId) {
    await postForm('/Profile/Primarychannels', { channelId })
    loadChannels()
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
        <button type="button" className="cm-share-btn" onClick={handleShare}>Share</button>
      </div>

      <form className="cm-add-form" onSubmit={handleAdd}>
        <select value={addType} onChange={(e) => setAddType(Number(e.target.value))}>
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="only embedded link, like https://www.**.com/embed/xxxxxxx (or paste a normal YouTube/Twitch link)"
          value={addLink}
          onChange={(e) => setAddLink(e.target.value)}
        />
        <input
          type="text"
          placeholder="Title"
          value={addTitle}
          onChange={(e) => setAddTitle(e.target.value)}
        />
        <button type="submit" disabled={adding}>Add</button>
      </form>

      {loading ? (
        <p className="cm-loading">Loading channels…</p>
      ) : (
        <div className="cm-table-wrap">
          <table className="cm-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Link</th>
                <th>Name</th>
                <th>Primary</th>
                <th>Private</th>
              </tr>
            </thead>
            <tbody>
              {channels.map((c) => (
                <tr key={c.id}>
                  {editingId === c.id ? (
                    <>
                      <td colSpan={5}>
                        <div className="cm-edit-row">
                          <select value={editType} onChange={(e) => setEditType(Number(e.target.value))}>
                            {TYPES.map((t) => (
                              <option key={t.value} value={t.value}>{t.label}</option>
                            ))}
                          </select>
                          <input type="text" value={editLink} onChange={(e) => setEditLink(e.target.value)} />
                          <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                          <button type="button" onClick={() => handleSaveEdit(c.id)}>Save</button>
                          <button type="button" onClick={cancelEdit}>Cancel</button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="cm-actions">
                        <i className="fas fa-pen" title="Edit" onClick={() => startEdit(c)} />
                        <i className="fas fa-trash" title="Remove" onClick={() => setRemoveConfirmId(c.id)} />
                        <input
                          type="number"
                          className="cm-order-input"
                          title="Reset order"
                          placeholder={c.rank}
                          value={orderDrafts[c.id] ?? ''}
                          onChange={(e) => setOrderDrafts((d) => ({ ...d, [c.id]: e.target.value }))}
                          onBlur={() => handleReorder(c.id)}
                          onKeyDown={(e) => { if (e.key === 'Enter') handleReorder(c.id) }}
                        />
                      </td>
                      <td className="cm-link-cell" title={c.link}>{typeLabel(c.status)}: {c.link}</td>
                      <td>{c.title}</td>
                      <td className="cm-center">
                        <input type="checkbox" checked={c.primaryStatus === 1} onChange={() => togglePrimary(c.id)} />
                      </td>
                      <td className="cm-center">
                        <input type="checkbox" checked={c.privacyStatus === 1} onChange={() => togglePrivate(c.id)} />
                      </td>
                    </>
                  )}
                </tr>
              ))}
              {channels.length === 0 && (
                <tr>
                  <td colSpan={5} className="cm-empty">No channels yet - add one above.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
