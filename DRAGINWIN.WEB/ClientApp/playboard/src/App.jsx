import { useEffect, useState, useCallback } from 'react'
import './App.css'

const TRAY_SIZE = 5
// Nico's spec: ad thumbnails auto-cycle over time (page 12, "Random rotate
// within Entire Row"). Set to 0 to disable, per his "can test also set to
// zero (basically off)" note.
const ROTATE_INTERVAL_MS = 4000
// "KEEP PLAYING!" loss screen (Doc #2 pg 2): auto-counts down to the next
// round instead of requiring a manual click. No exact duration was given,
// this is a placeholder.
const KEEP_PLAYING_SECONDS = 5

// Nico's Advertisement spec: the designated website is shown two ways -
// "casio.com" (root domain, no www) in the detail box, and just "casio"
// (root domain minus its TLD, lowercased) as the branding name under each
// grid card.
function domainRoot(url) {
  if (!url) return ''
  try {
    const withScheme = /^https?:\/\//i.test(url) ? url : `https://${url}`
    return new URL(withScheme).hostname.replace(/^www\./i, '')
  } catch {
    return url
  }
}

function brandName(url) {
  return domainRoot(url).replace(/\.[a-z]+$/i, '').toLowerCase()
}

function openLoginModal() {
  if (typeof window.loginModalShow === 'function') {
    window.loginModalShow()
    return
  }
  const $ = window.jQuery
  if ($) {
    $('#loginModal').modal('show')
  }
}

export default function App() {
  const [board, setBoard] = useState([])
  const [pool, setPool] = useState([])
  const [loggedIn, setLoggedIn] = useState(false)
  const [loading, setLoading] = useState(true)
  const [picked, setPicked] = useState([]) // array of board indexes, length <= TRAY_SIZE
  const [detailCard, setDetailCard] = useState(null) // board item shown in the detail modal
  const [dragIndex, setDragIndex] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null) // { status: 'Win' | 'Loose' } | null
  const [keepPlayingSeconds, setKeepPlayingSeconds] = useState(null) // null = not showing

  const loadBoard = useCallback(() => {
    setLoading(true)
    fetch('/Home/GetPlayBoard')
      .then((r) => r.json())
      .then((data) => {
        setBoard(data.board || [])
        setPool(data.pool || [])
        setLoggedIn(!!data.loggedIn)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadBoard()
  }, [loadBoard])

  // Auto-cycle unpicked cards through the ad pool so the board doesn't sit
  // static - picked cards are frozen so a user's tray selection never
  // changes out from under them.
  useEffect(() => {
    if (!ROTATE_INTERVAL_MS || pool.length < 2) return undefined
    const id = setInterval(() => {
      setBoard((prev) =>
        prev.map((card) => {
          if (picked.includes(card.index)) return card
          const choices = pool.filter((p) => p.id !== card.id)
          if (choices.length === 0) return card
          const next = choices[Math.floor(Math.random() * choices.length)]
          return { ...next, index: card.index }
        })
      )
    }, ROTATE_INTERVAL_MS)
    return () => clearInterval(id)
  }, [pool, picked])

  function pickCard(index) {
    if (!loggedIn) {
      openLoginModal()
      return
    }
    if (picked.includes(index)) return
    if (picked.length >= TRAY_SIZE) return
    setPicked((p) => [...p, index])
  }

  function unpickCard(index) {
    setPicked((p) => p.filter((i) => i !== index))
  }

  function handleCardClick(index) {
    if (!loggedIn) {
      openLoginModal()
      return
    }
    setDetailCard(board[index])
  }

  function handleFeelingLucky() {
    if (detailCard == null) return
    pickCard(detailCard.index)
    setDetailCard(null)
  }

  function handleDragStart(index) {
    if (!loggedIn) return
    setDragIndex(index)
  }

  function handleTrayDrop(slot) {
    if (dragIndex == null) return
    pickCard(dragIndex)
    setDragIndex(null)
  }

  async function handleSubmit() {
    if (picked.length !== TRAY_SIZE || submitting) return
    setSubmitting(true)
    setResult(null)
    try {
      const advertisementIds = picked.map((i) => board[i].id)
      const res = await fetch('/Home/playinsert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ advertisementIds }),
      })
      if (res.status === 401 || res.redirected) {
        openLoginModal()
        setSubmitting(false)
        return
      }
      const data = await res.json()
      setResult(data)
      if (data.status !== 'Win') {
        setKeepPlayingSeconds(KEEP_PLAYING_SECONDS)
      }
    } catch {
      setResult({ status: 'Error' })
    } finally {
      setSubmitting(false)
    }
  }

  function playAgain() {
    setKeepPlayingSeconds(null)
    setPicked([])
    setResult(null)
    loadBoard()
  }

  // Auto-continue countdown for the loss screen - ticks once a second,
  // resets the tray early at "2" (Nico's note: "Reset the bottom boxes at
  // '2'"), and starts the next round itself at 0 instead of waiting on a click.
  useEffect(() => {
    if (keepPlayingSeconds === null) return undefined
    if (keepPlayingSeconds <= 0) {
      playAgain()
      return undefined
    }
    if (keepPlayingSeconds === 2) {
      setPicked([])
    }
    const id = setTimeout(() => setKeepPlayingSeconds((s) => (s == null ? s : s - 1)), 1000)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keepPlayingSeconds])

  if (loading) {
    return <div className="pb-loading">Loading prizes…</div>
  }

  if (board.length === 0) {
    return <p className="text-muted text-center w-100">No prizes available right now.</p>
  }

  return (
    <div className="pb-root">
      <div className="pb-grid">
        {board.map((card) => {
          const isPicked = picked.includes(card.index)
          return (
            <div className="pb-cell" key={card.index}>
              <div
                className={`pb-card${isPicked ? ' pb-card-picked' : ''}`}
                draggable={loggedIn}
                onDragStart={() => handleDragStart(card.index)}
                onClick={() => handleCardClick(card.index)}
              >
                <img src={card.imageUrl} alt={card.title} draggable={false} />
                {loggedIn && <i className="fas fa-info-circle pb-info-icon" onClick={(e) => { e.stopPropagation(); setDetailCard(card) }} />}
                {isPicked && <div className="pb-picked-badge">✓</div>}
              </div>
              {card.productLink ? (
                <a
                  className="pb-title"
                  href={card.productLink}
                  target="_blank"
                  rel="noreferrer"
                  title={card.title}
                  onClick={(e) => e.stopPropagation()}
                >
                  {brandName(card.productLink)}
                </a>
              ) : (
                <div className="pb-title" title={card.title}>{card.title}</div>
              )}
            </div>
          )
        })}
      </div>

      <div className="pb-tray-wrap">
        <div className="pb-tray">
          {Array.from({ length: TRAY_SIZE }).map((_, slot) => {
            const index = picked[slot]
            const card = index != null ? board[index] : null
            return (
              <div
                key={slot}
                className="pb-tray-slot"
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleTrayDrop(slot)}
              >
                {card ? (
                  <>
                    <img src={card.imageUrl} alt={card.title} />
                    <button className="pb-tray-remove" onClick={() => unpickCard(card.index)}>×</button>
                  </>
                ) : (
                  <span className="pb-tray-empty">Empty</span>
                )}
              </div>
            )
          })}
        </div>

        {loggedIn ? (
          <button
            className="pb-submit-btn"
            disabled={picked.length !== TRAY_SIZE || submitting}
            onClick={handleSubmit}
          >
            {submitting ? 'Submitting…' : `Submit (${picked.length}/${TRAY_SIZE})`}
          </button>
        ) : (
          <a href="#" className="pb-submit-btn pb-login-link" onClick={(e) => { e.preventDefault(); openLoginModal() }}>
            Login to Play
          </a>
        )}
      </div>

      {result && result.status === 'Win' && result.awarded && (
        <div className="pb-congrats-backdrop">
          <div className="pb-congrats">
            <h4>CONGRATULATIONS!</h4>
            <div className="pb-congrats-medal">
              <i className="fas fa-medal" />
              <span>Keep Playing!</span>
            </div>
            <a
              href={`/Blog/ProductTitle/${result.awarded.id}`}
              target="_blank"
              rel="noreferrer"
              className="pb-congrats-prize-link"
              title="View this product's info page"
            >
              <img src={result.awarded.imageUrl} alt={result.awarded.title} className="pb-congrats-prize-img" />
            </a>
            <p className="pb-congrats-prize-name">{result.awarded.title}</p>
            <div className="pb-congrats-actions">
              <a href="/Profile" target="_blank" rel="noreferrer" className="pb-congrats-btn pb-congrats-btn-claim">Claim Prize</a>
              <button type="button" className="pb-congrats-btn pb-congrats-btn-keep" onClick={playAgain}>Keep Playing!</button>
            </div>
            <p className="pb-congrats-note">*Product won stored until claimed by you.</p>
          </div>
        </div>
      )}

      {keepPlayingSeconds !== null && (
        <div className="pb-keep-playing-backdrop">
          <div className="pb-keep-playing">
            <h4>KEEP PLAYING!</h4>
            <p>No winners that time.</p>
            <p className="pb-keep-playing-label">Starting the next game in:</p>
            <div className="pb-keep-playing-ring" style={{ '--pct': keepPlayingSeconds / KEEP_PLAYING_SECONDS }}>
              <span>{keepPlayingSeconds}</span>
            </div>
          </div>
        </div>
      )}

      {detailCard && (
        <div className="pb-modal-backdrop" onClick={() => setDetailCard(null)}>
          <div className="pb-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pb-modal-header">
              <h5>{detailCard.title}</h5>
              <button className="pb-modal-close" onClick={() => setDetailCard(null)}>×</button>
            </div>
            <div className="pb-modal-body">
              <div className="pb-modal-media">
                <img src={detailCard.imageUrl} alt={detailCard.title} />
                {detailCard.productLink && (
                  <a href={detailCard.productLink} target="_blank" rel="noreferrer" className="pb-product-link">
                    {domainRoot(detailCard.productLink)}
                  </a>
                )}
              </div>
              <div className="pb-modal-video">
                {detailCard.videoEmbedUrl ? (
                  <iframe
                    src={detailCard.videoEmbedUrl}
                    title="Product video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : detailCard.videoLink ? (
                  <a href={detailCard.videoLink} target="_blank" rel="noreferrer">Watch Video</a>
                ) : null}
              </div>
            </div>
            <p className="pb-modal-info">
              {detailCard.productInfo}
              {detailCard.fullSpecification && (
                <>
                  {' '}
                  <a href={`/Blog/ProductTitle/${detailCard.id}`} target="_blank" rel="noreferrer" className="pb-full-specs-link">
                    Full Specs
                  </a>
                </>
              )}
            </p>
            <div className="pb-modal-actions">
              <button className="pb-btn-success" onClick={handleFeelingLucky}>Feeling Lucky</button>
              <button className="pb-btn-danger" onClick={() => setDetailCard(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
