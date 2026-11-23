import { useEffect, useRef, useState } from 'react'
import './App.css'

// Client: "the product page looks ugly". It used to be one plain card of raw text
// ("Product Link: https://...", "Video Link: https://...", "Full Specification: ...").
// Now a proper product page: photo + title + store chip + short description + clear
// buttons, the video embedded, the specifications as a tidy list, and a way back into
// the game. Data comes from the Razor view (see Views/Blog/ProductTitle.cshtml).

const FALLBACK_IMG = '/img/logo/diw-card-back.jpg'

// Links come from whatever an advertiser typed, so only ever link http(s) addresses.
function safeUrl(url) {
  if (!url) return null
  try {
    const u = new URL(url, window.location.origin)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}

function domainOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

// Specs are free text. One line per spec; a line like "Display: 15.3-inch" becomes a
// row with a label and a value, plain lines stay as plain text (bullets, or one paragraph).
function parseSpecs(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*]\s+/, '').trim())
    .filter(Boolean)
  const rows = lines.map((line) => {
    const m = line.match(/^([^:]{2,40}?)\s*:\s+(.+)$/)
    return m ? { label: m[1], value: m[2] } : { text: line }
  })
  const labelled = rows.filter((r) => r.label).length
  return { rows, asTable: labelled >= 2 && labelled >= rows.length / 2 }
}

function Icon({ name }) {
  return <i className={`fas fa-${name}`} aria-hidden="true" />
}

// Client: "make the page interactive, like the home page". Sections rise into view as you
// scroll to them (a CSS transition; without IntersectionObserver they just show).
function Reveal({ as: Tag = 'section', className = '', delay = 0, innerRef, children, ...rest }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const el = ref.current
    if (!el || seen) return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold: 0.12 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen])

  return (
    <Tag
      ref={(node) => {
        ref.current = node
        if (innerRef) innerRef.current = node
      }}
      className={`${className} pd-reveal${seen ? ' pd-in' : ''}`}
      style={{ '--d': `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

export default function App({ product }) {
  const [toast, setToast] = useState(null)
  const [copied, setCopied] = useState(false)
  const [moreInfo, setMoreInfo] = useState(false)
  const videoRef = useRef(null)
  const photoRef = useRef(null)
  const store = safeUrl(product.productLink)
  const video = safeUrl(product.videoLink)
  const embed = safeUrl(product.videoEmbedUrl)
  const uploaded = product.videoFileUrl || null
  const fullSpecs = safeUrl(product.fullSpecsLink)
  const specs = parseSpecs(product.fullSpecification)
  const longInfo = (product.productInfo || '').length > 150

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 1800)
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => {
    if (!copied) return undefined
    const id = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(id)
  }, [copied])

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {
      // clipboard blocked: the confirmation below still shows the intent
    }
    setCopied(true)
    setToast('Link copied')
  }

  // the photo card leans towards the mouse and a soft light follows it (mouse only -
  // touch gets a press instead, and reduced-motion users get neither)
  function tilt(e) {
    if (e.pointerType !== 'mouse') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = photoRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--rx', `${((0.5 - y) * 9).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((x - 0.5) * 11).toFixed(2)}deg`)
    el.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`)
  }

  function untilt() {
    const el = photoRef.current
    if (!el) return
    el.style.removeProperty('--rx')
    el.style.removeProperty('--ry')
  }

  function watchVideo(e) {
    if (!embed && !uploaded) return
    e.preventDefault()
    videoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  // Client: "no unnecessary space waste, everything on one page, avoid scrolling". The page is
  // two columns that fill the screen height: photo + call to action on the left; title, store,
  // description, buttons, the video (sized to the room that is left) and specs on the right.
  // A long spec list scrolls inside its own box, never the page.
  return (
    <article className={`pd-root${embed || uploaded ? '' : ' pd-novideo'}`}>
      <div className="pd-top">
        <a className="pd-back" href="/">
          <Icon name="arrow-left" /> Back to the game
        </a>
      </div>

      <div className="pd-left">
        <div className="pd-photo-wrap">
          <div className="pd-photo" ref={photoRef} onPointerMove={tilt} onPointerLeave={untilt}>
            <img src={product.imageUrl || FALLBACK_IMG} alt={product.title} />
          </div>
        </div>

        <Reveal className="pd-cta" delay={120}>
          <div className="pd-cta-copy">
            <h2 className="pd-cta-title">Want to win it?</h2>
            <p className="pd-cta-text">Pick it on the DragInWin board.</p>
          </div>
          <a className="pd-btn pd-btn-primary pd-btn-pulse" href="/">
            <Icon name="gamepad" /> Play now
          </a>
        </Reveal>
      </div>

      <div className="pd-right">
        <div className="pd-main">
          <h1 className="pd-title">{product.title}</h1>

          <div className="pd-meta">
            {store && (
              <a className="pd-chip" href={store} target="_blank" rel="noopener noreferrer" title={store}>
                {domainOf(store)} <Icon name="external-link-alt" />
              </a>
            )}
          </div>

          {product.productInfo && (
            <div className="pd-infowrap">
              <p className={`pd-info${moreInfo ? ' pd-info-open' : ''}`}>{product.productInfo}</p>
              {longInfo && (
                <button type="button" className="pd-more" onClick={() => setMoreInfo((v) => !v)} aria-expanded={moreInfo}>
                  {moreInfo ? 'Show less' : 'Read more'} <Icon name={moreInfo ? 'chevron-up' : 'chevron-down'} />
                </button>
              )}
            </div>
          )}

          <div className="pd-actions">
            {store && (
              <a className="pd-btn pd-btn-primary" href={store} target="_blank" rel="noopener noreferrer">
                <Icon name="shopping-bag" /> View in store
              </a>
            )}
            {fullSpecs && (
              <a className="pd-btn pd-btn-ghost" href={fullSpecs} target="_blank" rel="noopener noreferrer" style={{ color: '#0645ad', textDecoration: 'underline' }}>
                Full Specs
              </a>
            )}
            {(video || uploaded) && (
              <a className="pd-btn pd-btn-ghost" href={video || '#'} target="_blank" rel="noopener noreferrer" onClick={watchVideo}>
                <Icon name="play-circle" /> Watch video
              </a>
            )}
            <button type="button" className={`pd-btn pd-btn-ghost pd-btn-share${copied ? ' pd-btn-done' : ''}`} onClick={share} aria-label="Share this page" title="Copy the link to this page">
              <Icon name={copied ? 'check' : 'share-alt'} /> <span className="pd-btn-label">{copied ? 'Copied' : 'Share'}</span>
            </button>
          </div>
        </div>

        {uploaded && !embed && (
          <Reveal className="pd-videoslot" innerRef={videoRef} delay={60}>
            <div className="pd-video">
              <video src={uploaded} controls preload="metadata" style={{ width: '100%', height: '100%', background: '#000' }} />
            </div>
          </Reveal>
        )}

        {embed && (
          <Reveal className="pd-videoslot" innerRef={videoRef} delay={60}>
            <div className="pd-video">
              <iframe
                src={embed}
                title={`${product.title} video`}
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </Reveal>
        )}

        {specs.rows.length > 0 && (
          <Reveal className="pd-specsbox" delay={100}>
            <h2 className="pd-h2">Specifications</h2>
            <div className="pd-specs">
              {specs.asTable ? (
                <dl className="pd-spec-table">
                  {specs.rows.map((r, i) =>
                    r.label ? (
                      <div className="pd-spec-row" key={i}>
                        <dt>{r.label}</dt>
                        <dd>{r.value}</dd>
                      </div>
                    ) : (
                      <div className="pd-spec-row pd-spec-note" key={i}>
                        <dd>{r.text}</dd>
                      </div>
                    ),
                  )}
                </dl>
              ) : specs.rows.length === 1 ? (
                <p className="pd-spec-text">{specs.rows[0].text || `${specs.rows[0].label}: ${specs.rows[0].value}`}</p>
              ) : (
                <ul className="pd-spec-list">
                  {specs.rows.map((r, i) => (
                    <li key={i}>{r.text || `${r.label}: ${r.value}`}</li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>
        )}
      </div>

      {toast && (
        <div className="pd-toast" role="status">
          <Icon name="check-circle" /> {toast}
        </div>
      )}
    </article>
  )
}
