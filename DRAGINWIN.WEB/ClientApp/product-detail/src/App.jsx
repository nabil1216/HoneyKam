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

export default function App({ product }) {
  const [toast, setToast] = useState(null)
  const videoRef = useRef(null)
  const store = safeUrl(product.productLink)
  const video = safeUrl(product.videoLink)
  const embed = safeUrl(product.videoEmbedUrl)
  const specs = parseSpecs(product.fullSpecification)

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 1800)
    return () => clearTimeout(id)
  }, [toast])

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {
      // clipboard blocked: the toast below still confirms the intent
    }
    setToast('Link copied')
  }

  function watchVideo(e) {
    if (!embed) return
    e.preventDefault()
    videoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return (
    <article className="pd-root">
      <a className="pd-back" href="/">
        <Icon name="arrow-left" /> Back to the game
      </a>

      <section className="pd-hero">
        <div className="pd-photo">
          <img src={product.imageUrl || FALLBACK_IMG} alt={product.title} />
        </div>

        <div className="pd-main">
          <p className="pd-eyebrow">Product details</p>
          <h1 className="pd-title">{product.title}</h1>

          {store && (
            <a className="pd-chip" href={store} target="_blank" rel="noopener noreferrer" title={store}>
              {domainOf(store)} <Icon name="external-link-alt" />
            </a>
          )}

          {product.productInfo && <p className="pd-info">{product.productInfo}</p>}

          <div className="pd-actions">
            {store && (
              <a className="pd-btn pd-btn-primary" href={store} target="_blank" rel="noopener noreferrer">
                <Icon name="shopping-bag" /> View in store
              </a>
            )}
            {video && (
              <a className="pd-btn pd-btn-ghost" href={video} target="_blank" rel="noopener noreferrer" onClick={watchVideo}>
                <Icon name="play-circle" /> Watch video
              </a>
            )}
            <button type="button" className="pd-btn pd-btn-ghost" onClick={share}>
              <Icon name="share-alt" /> Share
            </button>
          </div>
        </div>
      </section>

      {embed && (
        <section className="pd-section" ref={videoRef}>
          <h2 className="pd-h2">Video</h2>
          <div className="pd-video">
            <iframe
              src={embed}
              title={`${product.title} video`}
              loading="lazy"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </section>
      )}

      {specs.rows.length > 0 && (
        <section className="pd-section">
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
        </section>
      )}

      <section className="pd-cta">
        <div>
          <h2 className="pd-cta-title">Want to win it?</h2>
          <p className="pd-cta-text">Pick it on the DragInWin board - five picks, one chance every round.</p>
        </div>
        <a className="pd-btn pd-btn-primary" href="/">
          <Icon name="gamepad" /> Play now
        </a>
      </section>

      {toast && (
        <div className="pd-toast" role="status">
          <Icon name="check-circle" /> {toast}
        </div>
      )}
    </article>
  )
}
