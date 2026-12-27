import { useMemo, useState } from 'react'
import Pager from './Pager.jsx'

const PAGE_SIZE = 12

function post(url, params) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  })
}
const postJson = (url, params) => post(url, params).then((r) => r.json())

function usePaged(rows) {
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const cur = Math.min(page, pages)
  return { rows: rows.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE), page: cur, pages, total: rows.length, size: PAGE_SIZE, setPage }
}

function IconBtn({ icon, title, onClick, href, tone = '', on = false }) {
  const cls = `ad-icon ${tone}${on ? ' on' : ''}`
  const ic = icon.includes(' ') ? icon : `fa ${icon}`
  return href ? (
    <a className={cls} href={href} target="_blank" rel="noreferrer" title={title} aria-label={title}><i className={ic} /></a>
  ) : (
    <button type="button" className={cls} title={title} aria-label={title} onClick={onClick}><i className={ic} /></button>
  )
}

function Channels({ videos, setVideos, adminUserIds }) {
  const [q, setQ] = useState('')
  const [help, setHelp] = useState(false)
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    const list = [...videos].sort((a, b) => a.adminRank - b.adminRank)
    return s ? list.filter((v) => (v.title || '').toLowerCase().includes(s) || (v.userName || '').toLowerCase().includes(s)) : list
  }, [videos, q])
  const pg = usePaged(filtered)
  const [orders, setOrders] = useState({})

  const remove = async (v) => {
    if (!confirm('Remove this channel from the site?')) return
    try {
      const ok = await postJson('/Admin/Dashboard/DeleteChannelsAdmin', { channelId: v.id })
      if (ok) setVideos((l) => l.filter((x) => x.id !== v.id)); else alert('Could not remove that channel.')
    } catch { alert('Could not remove that channel.') }
  }
  const togglePrivate = async (v) => {
    try {
      const ok = await postJson('/Admin/Dashboard/Privatechannelsforadmin', { channelId: v.id })
      if (ok) setVideos((l) => l.map((x) => (x.id === v.id ? { ...x, isPrivate: !x.isPrivate } : x))); else alert('Could not update that channel.')
    } catch { alert('Could not update that channel.') }
  }
  const makeDefault = async (v) => {
    try {
      const ok = await postJson('/Admin/Dashboard/Primarychannelsforadmin', { channelId: v.id })
      if (ok) location.reload(); else alert('Could not update that channel.')
    } catch { alert('Could not update that channel.') }
  }
  const saveOrder = async (v) => {
    const n = parseInt(orders[v.id], 10)
    if (isNaN(n) || n < 0) { alert('Enter a valid order number.'); return }
    try {
      const ok = await postJson('/Admin/Dashboard/UpdateAdminRankChannels', { channelId: v.id, order: n })
      if (ok) location.reload(); else alert('Could not update the order.')
    } catch { alert('Could not update the order.') }
  }

  return (
    <>
      <div className="ad-toolbar">
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); pg.setPage(1) }} placeholder="Search channel or user" />
        <button type="button" className="ad-link" onClick={() => setHelp((h) => !h)} aria-expanded={help}>
          <i className="fa fa-info-circle" /> How ordering works
        </button>
        <a className="ad-btn" href="/Profile/Videos">+ Add channel</a>
      </div>
      {help && (
        <p className="ad-help">
          <b>Order</b> sets what plays in the DragInWin player for everyone; the first 6 public channels are used.
          The star makes a channel the default (order 1). A logged-in user still sees their own main channel first.
        </p>
      )}
      <ul className="ad-list">
        {pg.rows.map((v) => {
          const isAdminRow = v.link === 'Admin'
          const preview = v.status === 1 ? v.link : isAdminRow ? null : `https://www.twitch.tv/${v.link}`
          const isDefault = !isAdminRow && v.adminRank === 1
          const changed = orders[v.id] !== undefined && String(orders[v.id]) !== String(v.adminRank)
          return (
            <li key={v.id} className="ad-row">
              <div className="ad-row-main">
                <span className="ad-row-title">{isDefault && <i className="fas fa-star ad-star" title="Default channel" />}{v.title || <span className="ad-muted">(untitled)</span>}</span>
                <span className="ad-tags">
                  <span className={`ad-tag ${v.status === 0 ? 'ad-tag-twitch' : 'ad-tag-youtube'}`}>{v.status === 0 ? 'Twitch' : 'YouTube'}</span>
                  <span className="ad-tag ad-tag-cat"><i className="fas fa-user" /> {v.userName}{!isAdminRow && adminUserIds.includes(v.userId) ? ' · Admin' : ''}</span>
                  {v.isPrivate && <span className="ad-tag ad-tag-private"><i className="fas fa-lock" /> Private</span>}
                </span>
              </div>
              {isAdminRow ? <span className="ad-order-fixed" title="Site player order">#{v.adminRank}</span> : (
                <span className="ad-order" title="Site player order: type a number, press the tick">
                  <span className="ad-order-hash">#</span>
                  <input type="number" value={orders[v.id] ?? v.adminRank} aria-label={`Order of ${v.title}`} onChange={(e) => setOrders((o) => ({ ...o, [v.id]: e.target.value }))} />
                  {changed && <button type="button" className="ad-icon ok" title="Save order" aria-label="Save order" onClick={() => saveOrder(v)}><i className="fas fa-check" /></button>}
                </span>
              )}
              <div className="ad-row-actions">
                {preview && <IconBtn icon="fa-eye" title="Preview" href={preview} />}
                {!isAdminRow && <>
                  <IconBtn icon={isDefault ? 'fas fa-star' : 'far fa-star'} on={isDefault} title={isDefault ? 'Default channel: plays first for everyone' : 'Make default (plays first for everyone)'} onClick={() => makeDefault(v)} />
                  <IconBtn icon={v.isPrivate ? 'fas fa-lock' : 'fas fa-lock-open'} on={v.isPrivate} title={v.isPrivate ? 'Private: click to make public' : 'Public: click to make private'} onClick={() => togglePrivate(v)} />
                  <IconBtn icon="fas fa-trash" title="Remove" tone="danger" onClick={() => remove(v)} />
                </>}
              </div>
            </li>
          )
        })}
        {pg.rows.length === 0 && <li className="ad-empty">No channels found.</li>}
      </ul>
      <Pager page={pg.page} pages={pg.pages} total={pg.total} size={pg.size} onPage={pg.setPage} />
    </>
  )
}

function Users({ users, setUsers }) {
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return s ? users.filter((u) => (u.userName || '').toLowerCase().includes(s) || (u.email || '').toLowerCase().includes(s)) : users
  }, [users, q])
  const pg = usePaged(filtered)

  const setRole = async (u) => {
    const role = u.role === 1 ? 0 : 1
    try {
      const r = await post('/Admin/Dashboard/SetUserRole', { userId: u.userId, role })
      if (r.ok) setUsers((l) => l.map((x) => (x.userId === u.userId ? { ...x, role } : x))); else alert('Could not change the role.')
    } catch { alert('Could not change the role.') }
  }

  return (
    <>
      <div className="ad-toolbar">
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); pg.setPage(1) }} placeholder="Search name or email" />
        <a className="ad-btn ad-btn-ghost" href="/Admin/Dashboard/ExportUsersCsv">Export CSV</a>
      </div>
      <div className="ad-scroll">
        <table className="ad-table">
          <thead><tr><th>User</th><th>Email</th><th>Joined</th><th>Role</th><th className="ad-right">Actions</th></tr></thead>
          <tbody>
            {pg.rows.map((u) => (
              <tr key={u.userId}>
                <td className="ad-strong">{u.userName}</td>
                <td>{u.email}</td>
                <td>{u.joined}</td>
                <td><span className={`ad-pill ${u.role === 1 ? 'on' : 'off'}`}>{u.role === 1 ? 'Admin' : 'User'}</span></td>
                <td className="ad-right">
                  <button type="button" className={`ad-btn ad-btn-sm ${u.role === 1 ? 'ad-btn-danger' : 'ad-btn-ghost'}`} onClick={() => setRole(u)}>
                    {u.role === 1 ? 'Revoke admin' : 'Make admin'}
                  </button>
                </td>
              </tr>
            ))}
            {pg.rows.length === 0 && <tr><td colSpan={5} className="ad-empty">No users found.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={pg.page} pages={pg.pages} total={pg.total} size={pg.size} onPage={pg.setPage} />
    </>
  )
}

function Ads({ ads, setAds }) {
  const pg = usePaged(ads)
  const remove = async (a) => {
    if (!confirm('Remove this advertisement?')) return
    try {
      const ok = await postJson('/Advertise/DeleteAdsAdmin', { id: a.id })
      if (ok) setAds((l) => l.filter((x) => x.id !== a.id)); else alert('Could not remove that advertisement.')
    } catch { alert('Could not remove that advertisement.') }
  }
  return (
    <>
      <div className="ad-toolbar">
        <span className="ad-spacer" />
        <a className="ad-btn" href="/Advertise" target="_blank" rel="noreferrer">+ New advertisement</a>
      </div>
      <div className="ad-scroll">
        <table className="ad-table">
          <thead><tr><th>Title</th><th>Product link</th><th className="ad-right">Actions</th></tr></thead>
          <tbody>
            {pg.rows.map((a) => (
              <tr key={a.id}>
                <td className="ad-strong">{a.title}</td>
                <td className="ad-clip"><a href={a.productLink} target="_blank" rel="noreferrer">{a.productLink}</a></td>
                <td className="ad-right ad-actions">
                  <IconBtn icon="fa-eye" title="Preview" href={a.productLink} />
                  <IconBtn icon="fa-trash" title="Remove" tone="danger" onClick={() => remove(a)} />
                </td>
              </tr>
            ))}
            {pg.rows.length === 0 && <tr><td colSpan={3} className="ad-empty">No advertisements yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={pg.page} pages={pg.pages} total={pg.total} size={pg.size} onPage={pg.setPage} />
    </>
  )
}

export default function App({ initial }) {
  const [tab, setTab] = useState('channels')
  const [videos, setVideos] = useState(initial.videos)
  const [users, setUsers] = useState(initial.users)
  const [ads, setAds] = useState(initial.ads)
  const s = initial.stats

  const tabs = [
    ['channels', 'Channels', videos.length],
    ['users', 'Users', users.length],
    ['ads', 'Ads', ads.length],
  ]
  return (
    <div className="ad-root">
      <div className="ad-head">
        <h1>Admin</h1>
        <div className="ad-stats">
          <span><b>{s.plays}</b> plays</span>
          <span className="g"><b>{s.wins}</b> wins</span>
          <span className="r"><b>{s.losses}</b> losses</span>
          <a href="/Admin/Dashboard/PlayHistory">History ›</a>
        </div>
      </div>
      <div className="ad-tabs" role="tablist">
        {tabs.map(([key, label, n]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
            {label} <span>{n}</span>
          </button>
        ))}
      </div>
      <div className="ad-card">
        {tab === 'channels' && <Channels videos={videos} setVideos={setVideos} adminUserIds={initial.adminUserIds} />}
        {tab === 'users' && <Users users={users} setUsers={setUsers} />}
        {tab === 'ads' && <Ads ads={ads} setAds={setAds} />}
      </div>
    </div>
  )
}
