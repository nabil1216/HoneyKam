import { useEffect, useRef, useState } from 'react'

const MIN_CHARS = 2
const DEBOUNCE_MS = 220

// Rows in display order, so arrow keys / Enter can walk one flat list.
function flatten(data) {
  const rows = []
  ;(data.products || []).forEach((p) => rows.push({ kind: 'product', key: `p${p.url}`, url: p.url, title: p.title, img: p.imageUrl }))
  ;(data.channels || []).forEach((c) => rows.push({ kind: 'channel', key: `c${c.url}`, url: c.url, title: c.title, sub: c.category || `@${c.owner}` }))
  ;(data.people || []).forEach((u) => rows.push({ kind: 'person', key: `u${u.url}`, url: u.url, title: u.userName }))
  return rows
}

const GROUPS = [
  { kind: 'product', label: 'Products' },
  { kind: 'channel', label: 'Channels' },
  { kind: 'person', label: 'People' },
]

export default function App() {
  const [text, setText] = useState('')
  const [rows, setRows] = useState(null) // null = panel closed
  const [sel, setSel] = useState(-1)
  const [open, setOpen] = useState(false) // phones: box open over the header row
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const seq = useRef(0)
  const timer = useRef(null)

  function closePanel() {
    seq.current++
    setRows(null)
    setSel(-1)
  }
  function collapse() {
    closePanel()
    setOpen(false)
  }

  function run(value) {
    const q = value.trim()
    if (q.length < MIN_CHARS) {
      closePanel()
      return
    }
    const my = ++seq.current
    fetch(`/Home/Search?q=${encodeURIComponent(q)}`, { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d) => {
        if (my === seq.current) {
          setRows(flatten(d))
          setSel(-1)
        }
      })
      .catch(() => {})
  }

  function onChange(e) {
    const v = e.target.value
    setText(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => run(v), DEBOUNCE_MS)
  }

  function onKeyDown(e) {
    const n = rows ? rows.length : 0
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!n) return
      e.preventDefault()
      setSel((cur) => (e.key === 'ArrowDown' ? (cur + 1) % n : cur <= 0 ? n - 1 : cur - 1))
    } else if (e.key === 'Enter') {
      const target = rows && (sel >= 0 ? rows[sel] : rows[0])
      if (target) {
        e.preventDefault()
        window.location.href = target.url
      }
    } else if (e.key === 'Escape') {
      if (text) setText('')
      else e.currentTarget.blur()
      collapse()
    }
  }

  // keep the arrow-selected row in view
  useEffect(() => {
    if (sel < 0 || !rootRef.current) return
    const el = rootRef.current.querySelectorAll('.hk-search-item')[sel]
    if (el) el.scrollIntoView({ block: 'nearest' })
  }, [sel])

  // outside click closes; taps on the cross-origin video iframe never reach the page,
  // but they do blur the window
  useEffect(() => {
    const onDoc = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) collapse()
    }
    const onBlur = () => {
      if (document.activeElement && document.activeElement.tagName === 'IFRAME') collapse()
    }
    document.addEventListener('click', onDoc)
    window.addEventListener('blur', onBlur)
    return () => {
      document.removeEventListener('click', onDoc)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  const cls = ['hk-search', text ? 'has-text' : '', rows ? 'has-results' : '', open ? 'open' : ''].filter(Boolean).join(' ')

  return (
    <div className={cls} ref={rootRef} role="search">
      <button
        type="button"
        className="hk-search-toggle"
        aria-label="Search"
        onClick={() => {
          setOpen(true)
          // the input is display:none until open, so focus after the re-render
          setTimeout(() => inputRef.current && inputRef.current.focus(), 0)
        }}
      >
        <i className="fas fa-search" aria-hidden="true" />
      </button>
      <div className="hk-search-box">
        <i className="fas fa-search" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          className="hk-search-input"
          placeholder="Search"
          autoComplete="off"
          maxLength={60}
          aria-label="Search"
          value={text}
          onChange={onChange}
          onKeyDown={onKeyDown}
          onFocus={() => text.trim().length >= MIN_CHARS && run(text)}
        />
        <button
          type="button"
          className="hk-search-clear"
          aria-label="Clear search"
          onClick={() => {
            setText('')
            closePanel()
            inputRef.current && inputRef.current.focus()
          }}
        >
          &times;
        </button>
      </div>
      <div className="hk-search-panel">
        {rows && rows.length === 0 && <div className="hk-search-empty">Nothing found</div>}
        {rows &&
          GROUPS.map((g) => {
            const list = rows.filter((r) => r.kind === g.kind)
            if (!list.length) return null
            return (
              <div key={g.kind}>
                <div className="hk-search-group">{g.label}</div>
                {list.map((r) => (
                  <a key={r.key} href={r.url} className={`hk-search-item${rows.indexOf(r) === sel ? ' sel' : ''}`}>
                    {r.kind === 'product' ? (
                      <img src={r.img} alt="" />
                    ) : (
                      <span className="ic">
                        <i className={r.kind === 'channel' ? 'fas fa-tv' : 'fas fa-user'} aria-hidden="true" />
                      </span>
                    )}
                    <span className="t">{r.title}</span>
                    {r.sub && <span className="s">{r.sub}</span>}
                  </a>
                ))}
              </div>
            )
          })}
      </div>
    </div>
  )
}
