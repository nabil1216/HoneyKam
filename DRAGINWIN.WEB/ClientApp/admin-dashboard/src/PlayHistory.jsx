import { useMemo, useState } from 'react'
import Pager from './Pager.jsx'

const PAGE_SIZE = 15
const FILTERS = [['all', 'All'], ['Win', 'Wins'], ['Loose', 'Losses']]

function fmt(iso) {
  const t = new Date(iso)
  return isNaN(t) ? iso : t.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
}

export default function PlayHistory({ initial }) {
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const rows = initial.plays

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return rows.filter((p) => (filter === 'all' || p.status === filter) && (!s || (p.user || '').toLowerCase().includes(s)))
  }, [rows, filter, q])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const cur = Math.min(page, pages)
  const shown = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE)
  const wins = rows.filter((p) => p.status === 'Win').length

  return (
    <div className="ad-root">
      <div className="ad-head">
        <h1>Play history</h1>
        <div className="ad-stats">
          <span><b>{rows.length}</b> rounds</span>
          <span className="g"><b>{wins}</b> wins</span>
          <span className="r"><b>{rows.length - wins}</b> losses</span>
          <a href="/Admin/Dashboard/Dashboard">‹ Dashboard</a>
        </div>
      </div>
      <div className="ad-tabs" role="tablist">
        {FILTERS.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={filter === key} className={filter === key ? 'on' : ''} onClick={() => { setFilter(key); setPage(1) }}>{label}</button>
        ))}
      </div>
      <div className="ad-card">
        <div className="ad-toolbar">
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Search user" />
        </div>
        <div className="ad-scroll">
          <table className="ad-table">
            <thead><tr><th>User</th><th>Date</th><th>Result</th></tr></thead>
            <tbody>
              {shown.map((p, i) => (
                <tr key={i}>
                  <td className="ad-strong">{p.user}</td>
                  <td>{fmt(p.date)}</td>
                  <td><span className={`ad-pill ${p.status === 'Win' ? 'on' : 'off'}`}>{p.status === 'Win' ? 'Win' : 'Loss'}</span></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={3} className="ad-empty">No rounds found.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={cur} pages={pages} total={filtered.length} size={PAGE_SIZE} onPage={setPage} />
      </div>
    </div>
  )
}
