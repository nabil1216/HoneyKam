// Numbered pager: « ‹ 1 … 4 5 [6] 7 8 … 20 › » plus "x–y of n".
function windowed(page, pages) {
  const out = []
  const add = (n) => out.push(n)
  const lo = Math.max(1, page - 2)
  const hi = Math.min(pages, page + 2)
  if (lo > 1) { add(1); if (lo > 2) add('…l') }
  for (let i = lo; i <= hi; i++) add(i)
  if (hi < pages) { if (hi < pages - 1) add('…r'); add(pages) }
  return out
}

export default function Pager({ page, pages, total, size, onPage }) {
  if (total === 0) return null
  const from = (page - 1) * size + 1
  const to = Math.min(total, page * size)
  return (
    <div className="ad-pager">
      <span className="ad-pager-info">{from}–{to} of {total}</span>
      {pages > 1 && (
        <nav aria-label="Pages">
          <button type="button" disabled={page <= 1} onClick={() => onPage(1)} aria-label="First page">«</button>
          <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">‹</button>
          {windowed(page, pages).map((n) =>
            typeof n === 'string' ? <span key={n} className="ad-pager-gap">…</span> : (
              <button key={n} type="button" className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{n}</button>
            ))}
          <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">›</button>
          <button type="button" disabled={page >= pages} onClick={() => onPage(pages)} aria-label="Last page">»</button>
        </nav>
      )}
    </div>
  )
}
