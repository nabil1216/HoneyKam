import { useEffect, useRef, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import './App.css'

const ROWS = 5
const COLS = 5
// Nico: "5 columns, with 5 rows filled with prizes, and one item from each
// column is placed in the bottom 6th box in bottom row" - exactly one per
// column, slot-machine style (was row-based; corrected per this spec).
// Each tray slot sits directly below its own column (same 5 column tracks,
// see .pb-grid's own comment in App.css), so picking down a column lands
// in the slot right under it - a straight drag down, not a jump across
// slots. TRAY_SIZE kept as the column count for the tray/submit logic
// below, which only cares about "how many slots" either way.
const TRAY_SIZE = COLS

function rowOf(index) {
  return Math.floor(index / COLS)
}

function colOf(index) {
  return index % COLS
}
// Touch devices have no hover and unreliable double-tap, so a single tap
// picks there; mouse users double-click. Evaluated once - a device doesn't
// switch pointer type mid-session.
const IS_TOUCH = typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches
// Touch drag: HTML5 drag-and-drop (what the website uses) does not work with a
// thumb on most phones, so touch gets its own drag - press and hold a card to
// pick it up, slide it onto the bottom row, let go. A short tap still picks the
// card, and a swipe that starts on a card still scrolls the page (the phone
// layout is two swipe screens), because the card is only "lifted" after the
// finger has rested on it for this long without moving.
const LONG_PRESS_MS = 230
const MOVE_SLOP = 6 // px of finger travel before it counts as a swipe, not a hold
// "KEEP PLAYING!" loss screen: auto-counts down to the next round.
// Was briefly simplified to a plain 5-4-3-2-1 count per an earlier
// instruction, then reverted back to this READY/3/2/1 sequence - the
// client's "DIW Game Play Test View" reference video (the authoritative
// spec for this review cycle) shows READY/3/2/1, confirmed over the
// plain count.
const KEEP_PLAYING_STEPS = ['READY', 3, 2, 1]

// Win screens: a burst of confetti pieces falling behind the message. Pure
// CSS animation; position/delay/colour come from the index so there is no
// randomness (stable across re-renders, same every time).
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  delay: ((i * 7) % 12) / 10,
  dur: 2.4 + ((i * 5) % 9) / 10,
  hue: ['#FFC000', '#fff', '#2EACFF', '#FF6B9A'][i % 4],
  rot: (i * 53) % 360,
}))

function Confetti() {
  return (
    <div className="pb-confetti" aria-hidden="true">
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          style={{ left: `${c.left}%`, background: c.hue, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, '--rot': `${c.rot}deg` }}
        />
      ))}
    </div>
  )
}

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

// Always explicit about which tab - without one, the modal stays on
// whichever tab was left active by an unrelated previous open, which
// isn't predictable. Calls that aren't Enter/Join buttons themselves
// (pick/detail/RequiresLogin prompts) are "please log in to continue",
// so Enter is the right default there.
function openLoginModal(tab = 'enter') {
  if (typeof window.loginModalShow === 'function') {
    window.loginModalShow(tab)
    return
  }
  const $ = window.jQuery
  if ($) {
    $('#loginModal').modal('show')
  }
}

export default function App() {
  const [board, setBoard] = useState([])
  const [loggedIn, setLoggedIn] = useState(false)
  const [loading, setLoading] = useState(true)
  // picked[col] = the board index chosen from that column, or null -
  // exactly one slot per column, not a free-form list of up to 5 picks.
  const [picked, setPicked] = useState(Array(COLS).fill(null))
  const [detailCard, setDetailCard] = useState(null) // board item shown in the detail modal
  const [dragIndex, setDragIndex] = useState(null)
  // Thumb drag in progress: { index, x, y, overSlot } (null when not dragging)
  const [touchDrag, setTouchDrag] = useState(null)
  const pressRef = useRef(null)
  const suppressClickRef = useRef(false)
  const pickRef = useRef(null)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null) // { status: 'Win' | 'Loose' } | null
  const [keepPlayingStep, setKeepPlayingStep] = useState(null) // index into KEEP_PLAYING_STEPS, or null = not showing
  // Anonymous winner's brief "You Won!" teaser before the login prompt -
  // see handleSubmit's RequiresLogin branch.
  const [showingWinTeaser, setShowingWinTeaser] = useState(false)
  // Cards deal face-down (DragInWin logo) and flip to reveal the product,
  // like a memory-card game - false while loading/just-loaded, flips to
  // true a moment later so the face-down state is actually visible.
  const [revealed, setRevealed] = useState(false)
  // Nico: hovering any product should shade its whole column light grey,
  // not just the one card - touch has no hover, so this stays unset there.
  const [hoveredCol, setHoveredCol] = useState(null)

  const loadBoard = useCallback(() => {
    setLoading(true)
    setRevealed(false)
    fetch('/Home/GetPlayBoard')
      .then((r) => r.json())
      .then((data) => {
        setBoard(data.board || [])
        setLoggedIn(!!data.loggedIn)
        setTimeout(() => setRevealed(true), 500)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadBoard()
  }, [loadBoard])

  function pickCard(index) {
    // Nico: anyone can play without an account - login is only required
    // if a submitted turn actually wins (see handleSubmit).
    const col = colOf(index)
    setPicked((p) => {
      const next = [...p]
      next[col] = index
      return next
    })
  }

  pickRef.current = pickCard

  function cancelPress() {
    if (pressRef.current) {
      clearTimeout(pressRef.current.timer)
      pressRef.current = null
    }
  }

  const slotAt = (x, y) => {
    const el = document.elementFromPoint(x, y)
    const slot = el && el.closest('.pb-tray-slot')
    return slot ? Number(slot.dataset.slot) : null
  }

  function beginTouchDrag(card, x, y) {
    pressRef.current = null
    suppressClickRef.current = true
    if (navigator.vibrate) navigator.vibrate(12)
    setTouchDrag({ index: card.index, x, y, overSlot: slotAt(x, y) })

    // Once lifted, the finger must not also scroll the page (non-passive so
    // preventDefault is honoured - touchmove listeners on window are passive by default).
    const block = (e) => e.preventDefault()
    const move = (e) => {
      setTouchDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY, overSlot: slotAt(e.clientX, e.clientY) } : d))
    }
    const end = (e) => {
      window.removeEventListener('touchmove', block)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      if (e.type === 'pointerup' && slotAt(e.clientX, e.clientY) != null) pickRef.current(card.index)
      setTouchDrag(null)
      // the browser may still fire a click for this gesture - ignore it
      setTimeout(() => { suppressClickRef.current = false }, 350)
    }
    window.addEventListener('touchmove', block, { passive: false })
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  function onCardPointerDown(e, card) {
    if (e.pointerType !== 'touch') return
    cancelPress()
    const { clientX: x, clientY: y } = e
    pressRef.current = { x, y, timer: setTimeout(() => beginTouchDrag(card, x, y), LONG_PRESS_MS) }
  }

  function onCardPointerMove(e) {
    const p = pressRef.current
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_SLOP) cancelPress() // a swipe, not a hold
  }

  function unpickCol(col) {
    setPicked((p) => {
      const next = [...p]
      next[col] = null
      return next
    })
  }

  function openDetail(card) {
    setDetailCard(card)
    // a visitor looking at an ad counts as a click for the advertiser (the server skips the advertiser themself
    // and counts each visitor once per ad)
    fetch('/Home/AdClick', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: card.id }),
    }).catch(() => {})
  }

  function handleFeelingLucky() {
    if (detailCard == null) return
    pickCard(detailCard.index)
    setDetailCard(null)
  }

  function handleDragStart(index) {
    setDragIndex(index)
  }

  function handleTrayDrop() {
    // Any tray slot accepts the drop - the dragged card always lands in
    // ITS OWN column's slot (not whichever slot it was physically dropped
    // on), since a column is where a pick actually belongs - and visually
    // that's directly below where the card started anyway.
    if (dragIndex == null) return
    pickCard(dragIndex)
    setDragIndex(null)
  }

  // Auto-submits the instant the 5th row is filled - no Submit button.
  useEffect(() => {
    if (picked.every((p) => p != null) && !submitting && result == null && keepPlayingStep == null && !showingWinTeaser) {
      handleSubmit()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked])

  async function handleSubmit() {
    if (picked.some((p) => p == null) || submitting) return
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
      // This turn is a winner, but the player isn't logged in yet - the
      // turn was deliberately NOT consumed server-side (see playinsert),
      // so after logging in the same picks can just be resubmitted and
      // this time actually recorded and claimed under their account.
      // Client's game-play spec: the login prompt must come AFTER the game
      // plays out, not interrupt it - a brief "You Won!" teaser (no prize
      // detail yet, since they're not logged in to claim it) plays first,
      // then the login modal opens on its own.
      if (data.status === 'RequiresLogin') {
        setSubmitting(false)
        setShowingWinTeaser(true)
        setTimeout(() => {
          setShowingWinTeaser(false)
          openLoginModal()
          // Client: "when anyone wins, if we close the prize popup the game board didn't
          // refresh". For a guest, this login box IS the prize pop-up: closing it (x,
          // Escape, or clicking outside) used to leave the board stuck on the finished
          // round with all 5 picks still in the bottom row. Closing it now starts a
          // fresh round, like Keep Playing. (Logging in reloads the page anyway.)
          const $ = window.jQuery
          if ($) {
            $('#loginModal')
              .off('hidden.bs.modal.pbwin')
              .one('hidden.bs.modal.pbwin', () => playAgain())
          }
        }, 2000)
        return
      }
      setResult(data)
      if (data.status !== 'Win') {
        setKeepPlayingStep(0)
      }
    } catch {
      setResult({ status: 'Error' })
    } finally {
      setSubmitting(false)
    }
  }

  function playAgain() {
    setKeepPlayingStep(null)
    setPicked(Array(COLS).fill(null))
    setResult(null)
    loadBoard()
  }

  // Auto-continue countdown for the loss screen - ticks once a second
  // through KEEP_PLAYING_STEPS (READY, 3, 2, 1), resets the tray early
  // when it reaches "2" (client's game-play doc, step 6: "bottom boxes
  // cleared at (countdown) 2... Repeat, Start step #1 after 1"), and
  // starts the next round itself after "1" instead of waiting on a click.
  useEffect(() => {
    if (keepPlayingStep === null) return undefined
    if (keepPlayingStep >= KEEP_PLAYING_STEPS.length) {
      playAgain()
      return undefined
    }
    if (KEEP_PLAYING_STEPS[keepPlayingStep] === 2) {
      setPicked(Array(COLS).fill(null))
    }
    const id = setTimeout(() => setKeepPlayingStep((s) => (s == null ? s : s + 1)), 1000)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keepPlayingStep])

  // Escape closes the prize pop-up (and the no-winner one) exactly like their buttons do:
  // fresh round, board reloaded. (Hooks must stay above the early returns below.)
  const prizeOpen = !!(result && result.status === 'Win' && result.awarded)
  useEffect(() => {
    if (!prizeOpen && keepPlayingStep === null) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') playAgain()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prizeOpen, keepPlayingStep])

  if (loading) {
    return <div className="pb-loading">Loading prizes…</div>
  }

  if (board.length === 0) {
    return <p className="text-muted text-center w-100">No prizes available right now.</p>
  }

  return (
    <div className="pb-root">
      {/* Nico's goal-view spec: "5 columns of each 6 individual boxes... a
          border buffer for the final 6th box to connect the bottom row of 5
          columns" - the submission row is the SAME 5-column grid's 6th row,
          not a separate styled widget floating below it. Board cards (rows
          1-5) and tray slots (row 6) are both direct grid children so they
          share the exact same 5 column tracks. */}
      <div className="pb-grid">
        {board.map((card) => {
          const isPicked = picked.includes(card.index)
          // Diagonal deal-out cascade (row + column both add delay) instead
          // of every card flipping in lockstep.
          const row = rowOf(card.index)
          const col = card.index % COLS
          const flipDelay = row * 70 + col * 30
          return (
            <div
              className={`pb-cell${hoveredCol === col ? ' pb-cell-col-hover' : ''}${row === 0 ? ' pb-cell-row-first' : ''}${row === ROWS - 1 ? ' pb-cell-row-last' : ''}`}
              key={card.index}
              onMouseEnter={IS_TOUCH ? undefined : () => setHoveredCol(col)}
              onMouseLeave={IS_TOUCH ? undefined : () => setHoveredCol((c) => (c === col ? null : c))}
            >
              <div className={`pb-card-flip${revealed ? ' pb-card-revealed' : ''}`} style={{ '--flip-delay': `${flipDelay}ms` }}>
                <div className="pb-card-face pb-card-back-face">
                  <img src="/img/logo/diw-card-back.jpg" alt="" className="pb-card-back-logo" />
                </div>
                <div
                  className={`pb-card-face pb-card-front-face pb-card${isPicked ? ' pb-card-picked' : ''}${touchDrag && touchDrag.index === card.index ? ' pb-card-lifted' : ''}`}
                  draggable={!IS_TOUCH}
                  onDragStart={() => handleDragStart(card.index)}
                  onPointerDown={IS_TOUCH ? (e) => onCardPointerDown(e, card) : undefined}
                  onPointerMove={IS_TOUCH ? onCardPointerMove : undefined}
                  onPointerUp={IS_TOUCH ? cancelPress : undefined}
                  onPointerCancel={IS_TOUCH ? cancelPress : undefined}
                  onClick={IS_TOUCH ? () => { if (!suppressClickRef.current) pickCard(card.index) } : undefined}
                  onDoubleClick={IS_TOUCH ? undefined : () => pickCard(card.index)}
                >
                  <img src={card.imageUrl} alt={card.title} draggable={false} />
                  {/* Client's game-flow spec: "3 dot button on top right of
                      any pic" opens the detail modal - not an info-circle. */}
                  <div className="pb-info-zone" onClick={(e) => { e.stopPropagation(); openDetail(card) }} onDoubleClick={(e) => e.stopPropagation()}>
                    <i className="fas fa-ellipsis-v pb-info-icon" />
                  </div>
                  {isPicked && <div className="pb-picked-badge">✓</div>}
                </div>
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

        {Array.from({ length: TRAY_SIZE }).map((_, slot) => {
          const index = picked[slot]
          const card = index != null ? board[index] : null
          return (
            <div
              key={`tray-${slot}`}
              className={`pb-tray-slot${touchDrag && touchDrag.overSlot === slot ? ' pb-tray-slot-over' : ''}`}
              data-slot={slot}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleTrayDrop}
            >
              {card ? (
                <>
                  <img src={card.imageUrl} alt={card.title} />
                  <button className="pb-tray-remove" onClick={() => unpickCol(slot)}>×</button>
                </>
              ) : (
                <span className="pb-tray-empty">Empty</span>
              )}
            </div>
          )
        })}
      </div>


      {touchDrag && board[touchDrag.index] &&
        createPortal(
          <div className="pb-touch-ghost" style={{ left: touchDrag.x, top: touchDrag.y }} aria-hidden="true">
            <img src={board[touchDrag.index].imageUrl} alt="" />
          </div>,
          document.body
        )}

      {showingWinTeaser && (
        <div className="pb-result-backdrop pb-result-win" role="dialog" aria-live="assertive" data-state="teaser">
          <Confetti />
          <div className="pb-result">
            <div className="pb-result-badge"><i className="fas fa-trophy" /></div>
            <h4 className="pb-result-title">YOU WON!</h4>
            <p className="pb-result-sub">Log in to see your prize</p>
          </div>
        </div>
      )}

      {result && result.status === 'Win' && result.awarded && (
        <div
          className="pb-result-backdrop pb-result-win"
          role="dialog"
          aria-live="assertive"
          data-state="win"
          onClick={(e) => { if (e.target === e.currentTarget) playAgain() }}
        >
          <Confetti />
          {/* Client: the prize pop-up could not be closed at all (only Keep Playing), and
              closing it must refresh the board - the x, Escape and a click outside all do
              what Keep Playing does. */}
          <button type="button" className="pb-result-close" onClick={playAgain} title="Close" aria-label="Close">×</button>
          <div className="pb-result">
            <div className="pb-result-badge"><i className="fas fa-medal" /></div>
            <p className="pb-result-eyebrow">YOU WON</p>
            <h4 className="pb-result-title">CONGRATULATIONS!</h4>
            <a
              href={`/Blog/ProductTitle/${result.awarded.id}`}
              target="_blank"
              rel="noreferrer"
              className="pb-result-prize"
              title="View this product's info page"
            >
              <img src={result.awarded.imageUrl} alt={result.awarded.title} className="pb-result-prize-img" />
            </a>
            <p className="pb-result-prize-name">{result.awarded.title}</p>
            <div className="pb-result-actions">
              <a href="/Profile" target="_blank" rel="noreferrer" className="pb-result-btn pb-result-btn-gold">Claim Prize</a>
              <button type="button" className="pb-result-btn pb-result-btn-blue" onClick={playAgain}>Keep Playing!!!!!!</button>
            </div>
            <p className="pb-result-note">*Product won stored until claimed by you.</p>
          </div>
        </div>
      )}

      {keepPlayingStep !== null && (
        <div className="pb-result-backdrop pb-result-lose" role="dialog" aria-live="polite" data-state="lose">
          {/* Nico: "reset when 'x'ed out of grey screen" - manual close
              alongside the automatic countdown-based reset, not instead
              of it. Same reset (playAgain) either way. */}
          <button type="button" className="pb-result-close" onClick={playAgain} title="Close">×</button>
          <div className="pb-result">
            {/* Nico: "I don't see the countdown, im not logged in... the
                game should play, countdown 321, and winner/not winner/
                Enter/Join" - guests get the same READY/3/2/1 ring as
                logged-in players, with Enter/Join alongside it. */}
            {!loggedIn && <img src="/img/logo/logo-text.png" alt="DragInWin" className="pb-result-logo" />}
            <p className="pb-result-eyebrow">ROUND OVER</p>
            <h4 className="pb-result-title">KEEP PLAYING!!!!!!</h4>
            <p className="pb-result-sub">No winners that time.</p>
            <p className="pb-result-label">Restarting the game in:</p>
            <div
              className="pb-result-ring"
              style={{ '--pct': (keepPlayingStep + 1) / KEEP_PLAYING_STEPS.length }}
            >
              {/* key = step, so the number re-mounts and its pop-in plays on every tick */}
              <span key={keepPlayingStep} className={`pb-result-num${KEEP_PLAYING_STEPS[keepPlayingStep] === 'READY' ? ' pb-result-num-ready' : ''}`}>
                {KEEP_PLAYING_STEPS[keepPlayingStep]}
              </span>
            </div>
            <div className="pb-result-actions">
              <button type="button" className="pb-result-btn pb-result-btn-ghost" onClick={playAgain}>Play now</button>
              {!loggedIn && (
                <>
                  <button type="button" className="pb-result-btn pb-result-btn-blue" onClick={() => openLoginModal('enter')}>Enter</button>
                  <button type="button" className="pb-result-btn pb-result-btn-gold" onClick={() => openLoginModal('join')}>Join</button>
                </>
              )}
            </div>
            {!loggedIn && (
              <a href="/Account/Instructions" target="_blank" rel="noreferrer" className="pb-result-more">Click here to learn more</a>
            )}
          </div>
        </div>
      )}

      {detailCard && (
        <div className="pb-modal-backdrop" onClick={() => setDetailCard(null)}>
          <div className="pb-modal" role="dialog" aria-modal="true" aria-label={detailCard.title} onClick={(e) => e.stopPropagation()}>
            <div className="pb-modal-header">
              <h5>{detailCard.title}</h5>
              <button className="pb-modal-close" onClick={() => setDetailCard(null)} aria-label="Close" title="Close">×</button>
            </div>
            {/* Client: "product details UI needs to be beautified, YouTube video and image look
                not good" - the product photo and the video are now two matching cards of the
                same height (video at its true 16:9), and a product with no video gets the
                photo at full width instead of a half-empty box. */}
            <div className={`pb-modal-body${detailCard.videoEmbedUrl || detailCard.videoLink ? '' : ' pb-modal-body-novideo'}`}>
              <div className="pb-modal-media">
                <div className="pb-modal-photo">
                  <img src={detailCard.imageUrl} alt={detailCard.title} />
                </div>
                {detailCard.productLink && (
                  <a href={detailCard.productLink} target="_blank" rel="noreferrer" className="pb-product-link">
                    {domainRoot(detailCard.productLink)} <i className="fas fa-external-link-alt" aria-hidden="true" />
                  </a>
                )}
              </div>
              {(detailCard.videoEmbedUrl || detailCard.videoLink) && (
                <div className="pb-modal-video">
                  {detailCard.videoEmbedUrl ? (
                    <iframe
                      src={detailCard.videoEmbedUrl}
                      title="Product video"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <a href={detailCard.videoLink} target="_blank" rel="noreferrer" className="pb-video-link">
                      <i className="fas fa-play-circle" aria-hidden="true" /> Watch Video
                    </a>
                  )}
                </div>
              )}
            </div>
            <p className="pb-modal-info">
              {detailCard.productInfo}
              {detailCard.fullSpecification && (
                <>
                  {' '}
                  <a href={`/Blog/ProductTitle/${detailCard.id}`} target="_blank" rel="noreferrer" className="pb-full-specs-link">
                    Full Specs <i className="fas fa-arrow-right" aria-hidden="true" />
                  </a>
                </>
              )}
            </p>
            <div className="pb-modal-actions">
              <button className="pb-btn-danger" onClick={() => setDetailCard(null)}><i className="fas fa-times" aria-hidden="true" /> Close</button>
              <button className="pb-btn-success" onClick={handleFeelingLucky}><i className="fas fa-check" aria-hidden="true" /> Select</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
