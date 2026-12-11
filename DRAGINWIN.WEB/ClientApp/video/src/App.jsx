import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './App.css'

const FLOAT_HEADER = 28
const MIN_W = 150
const MIN_H = 110

const PHONE = '(max-width: 575px)'

// Nico: "Lower right has better/more versatile function overall" - back
// to bottom-right default (still fully user-draggable afterward); an
// earlier change moved this to top-right, which the client asked to
// revert.
const FLOAT_BOTTOM_GAP = 12

function initialFloatBox() {
  const phone = window.matchMedia(PHONE).matches
  const w = phone ? 150 : 360
  const h = Math.round((w * 9) / 16) + FLOAT_HEADER
  return {
    x: Math.max(8, window.innerWidth - w - 12),
    y: Math.max(8, window.innerHeight - h - FLOAT_BOTTOM_GAP),
    w,
    h,
  }
}

function embedUrl(s) {
  if (s.status === 0) {
    return `https://player.twitch.tv/?channel=${encodeURIComponent(s.link)}&parent=${window.location.hostname}&autoplay=1&muted=1`
  }
  // links like .../embed/live_stream?channel=UC... or .../videoseries?list=... already have a "?"
  return `${s.link}${s.link.includes('?') ? '&' : '?'}rel=0&autoplay=1&mute=1`
}

function channelTitle(s, i) {
  return s.userName ? `${s.userName}'s channel` : `Channel ${i + 1}`
}

const FRAME_ALLOW = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'

export default function App({ slidesUrl }) {
  const [slides, setSlides] = useState([])
  const [index, setIndex] = useState(0)
  // A profile whose main (default) channel is no longer live says so instead of playing a recording;
  // picking any channel (dots, arrows, the page's list) starts that one.
  const [offline, setOffline] = useState(false)
  // 'inline' = in the page at the live spot; 'float' = in-page window
  // (draggable/resizable); 'pip' = OS-level always-on-top window.
  const [mode, setMode] = useState('inline')
  const [box, setBox] = useState(initialFloatBox)
  const [interacting, setInteracting] = useState(false)
  const [pipWindow, setPipWindow] = useState(null)
  const pipRef = useRef(null)
  const modeRef = useRef(mode)
  modeRef.current = mode
  const autoPopped = useRef(false)
  // Nico: "<> arrows disappear after a couple seconds of hover/rest,
  // reappear on hover" - channel dots (below the video) are unaffected,
  // only these on-video arrows. The iframe swallows mousemove once the
  // cursor is over it (cross-origin, no bubbling), so this can't do a
  // true "still moving vs resting" distinction - entering the frame
  // shows the arrows and starts the hide timer; any movement that does
  // reach us (over the frame's own padding/the buttons themselves)
  // resets it, and leaving the frame hides them immediately.
  const [chanArrowsVisible, setChanArrowsVisible] = useState(false)
  // channel scroller: the n/total button opens a scrollable list of every channel
  const [listOpen, setListOpen] = useState(false)
  const switchRowRef = useRef(null)
  const activeItemRef = useRef(null)
  const chanHideTimer = useRef(null)

  // Nico's checklist: "confirm player resizes correctly when screen is
  // minimized" - box.x/y/w/h were never re-clamped after the window itself
  // resized, so shrinking the browser window (or rotating/resizing a
  // mobile/tablet one) could leave the floating player positioned
  // hundreds of px off the now-smaller viewport, invisible and
  // unreachable (confirmed: dragging it to the right edge at a wide
  // viewport, then shrinking the window, left it entirely off-screen).
  useEffect(() => {
    function clampToViewport() {
      setBox((b) => {
        const w = Math.min(b.w, window.innerWidth - 16)
        const h = Math.min(b.h, window.innerHeight - 16)
        const x = Math.min(Math.max(8, b.x), window.innerWidth - w - 8)
        const y = Math.min(Math.max(8, b.y), window.innerHeight - h - 8)
        if (x === b.x && y === b.y && w === b.w && h === b.h) return b
        return { x, y, w, h }
      })
    }
    window.addEventListener('resize', clampToViewport)
    return () => window.removeEventListener('resize', clampToViewport)
  }, [])

  // Phones: the page is two swipe screens (video/chat, then the game).
  // When the video screen scrolls mostly out of view, pop the player out
  // to a floating window so it keeps playing over the game, and put it
  // back at its live spot when swiping back. It's the same iframe either
  // way (see the float comment below), so the stream never restarts.
  useEffect(() => {
    const root = document.querySelector('.play-row')
    const target = document.querySelector('.streamView')
    if (!root || !target) return undefined
    const mq = window.matchMedia(PHONE)
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!mq.matches) return
        if (entry.intersectionRatio < 0.5) {
          if (modeRef.current === 'inline') {
            autoPopped.current = true
            setBox(initialFloatBox())
            setMode('float')
          }
        } else if (autoPopped.current) {
          autoPopped.current = false
          if (modeRef.current === 'float') {
            setMode('inline')
            showChanArrows()
          }
        }
      },
      { root, threshold: [0.5] }
    )
    io.observe(target)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    fetch(slidesUrl || '/Home/GetVideoSlides')
      .then((r) => r.json())
      .then((data) => {
        setSlides(data.slides || [])
        setOffline(!!data.offline)
      })
      .catch(() => {})
  }, [slidesUrl])

  function goTo(i) {
    setOffline(false)
    setIndex(i)
  }

  // Lets the page around the player (a profile's channel list) pick a channel, and tells it which
  // one is playing: window events, so the two separate apps need no shared code.
  useEffect(() => {
    const onSelect = (e) => goTo(Number(e.detail && e.detail.index) || 0)
    window.addEventListener('draginwin:select-channel', onSelect)
    return () => window.removeEventListener('draginwin:select-channel', onSelect)
  }, [])

  useEffect(() => {
    if (slides.length === 0) return
    const i = offline ? -1 : ((index % slides.length) + slides.length) % slides.length
    window.dispatchEvent(new CustomEvent('draginwin:channel-changed', { detail: { index: i } }))
  }, [index, slides.length, offline])

  useEffect(() => {
    const closePopup = () => pipRef.current?.close()
    // Document PiP closes with its opener by itself, a plain popup does not -
    // it would otherwise stay open playing a stream nobody controls.
    window.addEventListener('pagehide', closePopup)
    return () => {
      window.removeEventListener('pagehide', closePopup)
      closePopup()
    }
  }, [])

  useEffect(() => () => clearTimeout(chanHideTimer.current), [])

  // Peek: show the arrows for a moment when there is something to switch to
  // (first load) and every time the channel changes, on every device, so
  // they are noticed before auto-hiding.
  useEffect(() => {
    if (slides.length > 1) showChanArrows()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slides.length, index])

  function showChanArrows() {
    setChanArrowsVisible(true)
    clearTimeout(chanHideTimer.current)
    chanHideTimer.current = setTimeout(() => setChanArrowsVisible(false), 2500)
  }

  function hideChanArrowsNow() {
    clearTimeout(chanHideTimer.current)
    setChanArrowsVisible(false)
  }

  useEffect(() => {
    if (!listOpen) return
    const a = activeItemRef.current
    if (a && a.offsetParent) {
      const ul = a.closest('ul')
      ul.scrollTop = a.offsetTop - ul.clientHeight / 2 + a.offsetHeight / 2
    }
    const onDoc = (e) => { if (switchRowRef.current && !switchRowRef.current.contains(e.target)) setListOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setListOpen(false) }
    document.addEventListener('click', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('click', onDoc); document.removeEventListener('keydown', onKey) }
  }, [listOpen])

  if (slides.length === 0) return null

  const safeIndex = ((index % slides.length) + slides.length) % slides.length
  // Many channels: only a window of dots around the playing one (plus an n/total count), so the row
  // never overflows and pushes Next Channel out of view.
  const MAX_DOTS = 9
  const dotStart = slides.length <= MAX_DOTS ? 0 : Math.min(Math.max(safeIndex - Math.floor(MAX_DOTS / 2), 0), slides.length - MAX_DOTS)
  const dotEnd = Math.min(dotStart + MAX_DOTS, slides.length)
  const dotWindow = slides.slice(dotStart, dotEnd).map((s, k) => ({ s, i: dotStart + k }))
  const slide = slides[safeIndex]

  // Shared by the real Picture-in-Picture window and the plain popup
  // window: render the player into it, and flip back to the inline player
  // when it is closed (X on the window, or "Return" on the page).
  function adoptWindow(w) {
    w.document.title = 'DragInWin Video - DragInWin.com'
    w.document.body.style.cssText = 'margin:0;background:#000;overflow:hidden'
    const onGone = () => {
      if (pipRef.current !== w) return
      pipRef.current = null
      setPipWindow(null)
      setMode('inline')
    }
    w.addEventListener('pagehide', onGone)
    // A popup does not always fire pagehide when the user closes it; poll as a backstop.
    const poll = setInterval(() => {
      if (w.closed) {
        clearInterval(poll)
        onGone()
      }
    }, 500)
    pipRef.current = w
    setPipWindow(w)
    setMode('pip')
  }

  // Desktop browsers without Document Picture-in-Picture (Firefox, Safari,
  // or any page served over plain http such as the IP address - the API is
  // https/localhost only). A separate small window is the closest a web page
  // can get: it stays up while the user works in other tabs and can be
  // moved beside other apps (it is not always-on-top - only real PiP is).
  // Not on phones/tablets: there a popup would open as a whole new tab.
  function openPopupWindow() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return false
    const w = window.open('', 'diw-video-popup', 'popup=yes,width=480,height=300')
    if (!w) return false // blocked - use the in-page window instead
    adoptWindow(w)
    return true
  }

  async function popOut() {
    autoPopped.current = false
    // Document Picture-in-Picture (Chrome/Edge) is the only web API that
    // floats above other applications. The stream can't be carried into a
    // different window without a reload, but a live stream just resumes at
    // the live edge.
    if ('documentPictureInPicture' in window) {
      try {
        const w = await window.documentPictureInPicture.requestWindow({ width: 480, height: 300 })
        adoptWindow(w)
        return
      } catch {
        // denied or unsupported - fall through to the popup / in-page window
      }
    } else if (openPopupWindow()) {
      return
    }
    setBox(initialFloatBox())
    setMode('float')
  }

  function returnToLive() {
    autoPopped.current = false
    pipRef.current?.close()
    setMode('inline')
    showChanArrows()
  }

  // Pointer capture keeps drag/resize tracking even when the cursor moves
  // over the iframe (which would otherwise swallow the events).
  function track(e, onMove) {
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    setInteracting(true)
    const up = () => {
      setInteracting(false)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', up)
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', up)
  }

  function startDrag(e) {
    if (e.target.closest('button')) return
    const offX = e.clientX - box.x
    const offY = e.clientY - box.y
    track(e, (ev) =>
      setBox((b) => ({
        ...b,
        x: Math.min(Math.max(0, ev.clientX - offX), window.innerWidth - b.w),
        y: Math.min(Math.max(0, ev.clientY - offY), window.innerHeight - b.h),
      }))
    )
  }

  // Nico: "make larger/smaller... hovers over the edges" reference video
  // showed a real desktop window's full 8-zone resize (4 corners + 4
  // edges) - this only had 2 corners (bottom-right, top-left). One
  // generic handler for all 8 directions instead of one function per
  // corner: 'n'/'s' move the top/bottom edge (height), 'e'/'w' move the
  // right/left edge (width), a two-letter dir combines both for a corner.
  // Whichever edges DON'T move keep their position; whichever DO are
  // clamped to [MIN_W/MIN_H, the opposite edge's fixed position].
  function startResizeDir(e, dir) {
    const { clientX: sx, clientY: sy } = e
    const { x: sx0, y: sy0, w: sw, h: sh } = box
    const hasN = dir.includes('n')
    const hasS = dir.includes('s')
    const hasE = dir.includes('e')
    const hasW = dir.includes('w')
    track(e, (ev) => {
      const dx = ev.clientX - sx
      const dy = ev.clientY - sy
      let newW = sw
      let newX = sx0
      if (hasE) {
        newW = Math.min(Math.max(MIN_W, sw + dx), window.innerWidth - sx0)
      } else if (hasW) {
        newW = Math.min(Math.max(MIN_W, sw - dx), sx0 + sw)
        newX = Math.max(0, sx0 + sw - newW)
      }
      let newH = sh
      let newY = sy0
      if (hasS) {
        newH = Math.min(Math.max(MIN_H, sh + dy), window.innerHeight - sy0)
      } else if (hasN) {
        newH = Math.min(Math.max(MIN_H, sh - dy), sy0 + sh)
        newY = Math.max(0, sy0 + sh - newH)
      }
      setBox({ x: newX, y: newY, w: newW, h: newH })
    })
  }

  const src = embedUrl(slide)
  const floating = mode === 'float'

  return (
    <>
      <div className="slideshow-container">
        {offline ? (
          <div className="player-offline" role="status">
            <i className="fas fa-broadcast-tower" aria-hidden="true" />
            <p className="player-offline-title">Nothing is live in this channel right now</p>
            <p className="player-offline-sub">Check back later{slides.length > 0 ? ', or watch a recorded video.' : '.'}</p>
            {slides.length > 0 && (
              <button type="button" className="player-offline-btn" onClick={() => goTo(0)}>
                <i className="fas fa-play" aria-hidden="true" /> Watch a recording
              </button>
            )}
          </div>
        ) : (
        <div className="mySlides" style={{ display: 'block' }}>
          <div className="embed-responsive embed-responsive-16by9" style={{ borderRadius: 10 }}>
            {mode !== 'inline' && (
              <div className="pop-out-placeholder">
                {/* Client: "Pop-Up" (not "pop-out"), branded with DragInWin -
                    every bit of on-page text helps for SEO/branding. */}
                <span>Playing in Pop-Up</span>
                <button className="pop-out-return-btn" onClick={returnToLive}>
                  Return
                </button>
              </div>
            )}
            {/* Same element in the same tree position in inline and float
                modes - only its CSS changes - so the iframe is never
                re-parented and the stream keeps playing without a restart. */}
            {mode !== 'pip' && (
              <div
                className={`player-frame${floating ? ' player-floating' : ''}${interacting ? ' player-interacting' : ''}`}
                style={floating ? { left: box.x, top: box.y, width: box.w, height: box.h } : undefined}
                onMouseEnter={showChanArrows}
                onMouseMove={showChanArrows}
                onMouseLeave={hideChanArrowsNow}
              >
                {floating && (
                  <div className="float-header" onPointerDown={startDrag}>
                    <span>Now playing</span>
                    <button onClick={returnToLive} title="Return to page">&times;</button>
                  </div>
                )}
                <iframe
                  key={safeIndex}
                  className="player-iframe"
                  src={src}
                  frameBorder="0"
                  allow={FRAME_ALLOW}
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
                {floating && (
                  <>
                    <div className="float-resize-edge float-resize-n" onPointerDown={(e) => startResizeDir(e, 'n')} />
                    <div className="float-resize-edge float-resize-s" onPointerDown={(e) => startResizeDir(e, 's')} />
                    <div className="float-resize-edge float-resize-e" onPointerDown={(e) => startResizeDir(e, 'e')} />
                    <div className="float-resize-edge float-resize-w" onPointerDown={(e) => startResizeDir(e, 'w')} />
                    <div className="float-resize-corner float-resize-nw" onPointerDown={(e) => startResizeDir(e, 'nw')} title="Drag to resize" />
                    <div className="float-resize-corner float-resize-ne" onPointerDown={(e) => startResizeDir(e, 'ne')} title="Drag to resize" />
                    <div className="float-resize-corner float-resize-sw" onPointerDown={(e) => startResizeDir(e, 'sw')} title="Drag to resize" />
                    <div className="float-resize-corner float-resize-se" onPointerDown={(e) => startResizeDir(e, 'se')} title="Drag to resize" />
                  </>
                )}
                {/* Double placement (Nico): the same prev/next control also
                    lives ON the player itself, not just in the row below -
                    small round, hidden until hovered so it doesn't sit on
                    top of the stream at all times; auto-hides again after
                    a couple seconds of hover/rest (see showChanArrows). */}
                {!floating && slides.length > 1 && (
                  <>
                    <div className="chan-hotspot chan-hotspot-prev" onPointerEnter={showChanArrows} onPointerMove={showChanArrows} onPointerDown={showChanArrows} />
                    <div className="chan-hotspot chan-hotspot-next" onPointerEnter={showChanArrows} onPointerMove={showChanArrows} onPointerDown={showChanArrows} />
                    <button className={`chan-overlay-btn chan-overlay-prev${chanArrowsVisible ? ' chan-overlay-visible' : ''}`} onClick={() => goTo(safeIndex - 1)} onPointerEnter={showChanArrows} onPointerDown={showChanArrows} title="Previous channel">
                      <i className="fas fa-chevron-left" aria-hidden="true" />
                    </button>
                    <button className={`chan-overlay-btn chan-overlay-next${chanArrowsVisible ? ' chan-overlay-visible' : ''}`} onClick={() => goTo(safeIndex + 1)} onPointerEnter={showChanArrows} onPointerDown={showChanArrows} title="Next channel">
                      <i className="fas fa-chevron-right" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            )}
            {mode === 'pip' && pipWindow &&
              createPortal(
                <iframe
                  key={safeIndex}
                  src={src}
                  frameBorder="0"
                  allow={FRAME_ALLOW}
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  style={{ width: '100%', height: '100vh', border: 0, display: 'block' }}
                />,
                pipWindow.document.body
              )}
          </div>
          <button className="pop-out-btn" title="Pop-Up video — DragInWin.com" onClick={popOut} hidden={mode !== 'inline'}>
            <i className="fas fa-external-link-alt" aria-hidden="true" />
          </button>
        </div>
        )}
      </div>
      {/* Nico: one row between the video and the chat with everything that
          used to be two separate rows (social icons + channel switcher).
          Dots default small (for space) - hovering one pops a small bubble
          with that channel's name instead of a full always-on label, and
          "jump" straight to any channel instead of only stepping one at a
          time with prev/next. */}
      <div className="channel-switch-row" ref={switchRowRef}>
        {slides.length > 1 && (
          <button
            type="button"
            className="channel-prevnext-btn channel-prevnext-left"
            onClick={() => goTo(safeIndex - 1)}
          >
            <i className="fas fa-chevron-left" aria-hidden="true" />
            <span className="channel-prevnext-label">Prev Channel</span>
          </button>
        )}
        {/* title of the channel that is playing */}
        <div className="channel-now" title={channelTitle(slide, safeIndex)}>
          <span className="channel-now-title">{channelTitle(slide, safeIndex)}</span>
        </div>
        {slides.length > 1 && (
          // Nico: client's reference layout (old mockup) - Prev Channel
          // grouped with the social icons on the left, dots in the
          // middle, Next Channel on the far right. Back to the row below
          // the video, not overlaid on it.
          <div className="channel-dots">
            {dotWindow.map(({ s, i }) => {
              // Nico: the channel-name bubble must stay contained within
              // the video area, never extend over the Game Board - it was
              // always centered on its dot (left:50%/translateX(-50%)),
              // which overflows past the video's right edge for dots near
              // the end of the row (the dots sit flush right via
              // justify-content:flex-end). The last 2 dots get a
              // right-edge-anchored bubble instead, growing leftward into
              // the video instead of rightward out of it.
              const nearRightEdge = i >= dotEnd - 2
              return (
                <button
                  key={i}
                  type="button"
                  className={`channel-dot${i === safeIndex && !offline ? ' channel-dot-active' : ''}`}
                  onClick={() => goTo(i)}
                >
                  <span className={`channel-dot-bubble${nearRightEdge ? ' channel-dot-bubble-right' : ''}`}>
                    {s.userName ? `${s.userName}'s channel` : `Channel ${i + 1}`}
                  </span>
                </button>
              )
            })}
            <button
              type="button"
              className={`channel-count${listOpen ? ' channel-count-open' : ''}`}
              aria-haspopup="listbox"
              aria-expanded={listOpen}
              title="Find a channel"
              onClick={() => setListOpen((o) => !o)}
            >
              {safeIndex + 1}/{slides.length} <i className="fas fa-chevron-down" aria-hidden="true" />
            </button>
          </div>
        )}
        {slides.length > 1 && (
          <button
            type="button"
            className="channel-prevnext-btn channel-prevnext-right"
            onClick={() => goTo(safeIndex + 1)}
          >
            <span className="channel-prevnext-label">Next Channel</span>
            <i className="fas fa-chevron-right" aria-hidden="true" />
          </button>
        )}
        {listOpen && (
          <ul className="channel-list" role="listbox" aria-label="Channels">
            {slides.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  role="option"
                  aria-selected={i === safeIndex}
                  ref={i === safeIndex ? activeItemRef : null}
                  className={`channel-list-item${i === safeIndex ? ' channel-list-item-active' : ''}`}
                  onClick={() => { goTo(i); setListOpen(false) }}
                >
                  <span className="channel-list-num">{i + 1}</span>
                  <span className="channel-list-name">{channelTitle(s, i)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
