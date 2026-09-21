import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'

// Nico's notes flagged two real bugs in the old version: the countdown could
// show negative numbers or stop short of zero, and clicking "Stay" left the
// old countdown still running in the background, so the warning popped back
// up a few seconds later and forced a page refresh. Both are fixed here by
// keeping exactly one interval alive at a time and fully clearing it (plus
// the idle timer) on every Stay/Logout/unmount.
const IDLE_TIMEOUT_MS = window.__SESSION_IDLE_MS || 5 * 60 * 1000 // 5 min idle before warning - placeholder, no number was given
const WARNING_SECONDS = window.__SESSION_WARNING_SECONDS || 60

const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart']

export default function App() {
  const [showWarning, setShowWarning] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(WARNING_SECONDS)

  const idleTimerRef = useRef(null)
  const countdownIntervalRef = useRef(null)

  const clearCountdown = useCallback(() => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }
  }, [])

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current)
      idleTimerRef.current = null
    }
  }, [])

  const doLogout = useCallback(() => {
    clearCountdown()
    clearIdleTimer()
    window.location.href = '/Account/Logout'
  }, [clearCountdown, clearIdleTimer])

  const startWarning = useCallback(() => {
    clearCountdown()
    setSecondsLeft(WARNING_SECONDS)
    setShowWarning(true)
    countdownIntervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        const next = prev - 1
        if (next <= 0) {
          clearCountdown()
          doLogout()
          return 0
        }
        return next
      })
    }, 1000)
  }, [clearCountdown, doLogout])

  const resetIdleTimer = useCallback(() => {
    clearIdleTimer()
    idleTimerRef.current = setTimeout(startWarning, IDLE_TIMEOUT_MS)
  }, [clearIdleTimer, startWarning])

  function handleStay() {
    clearCountdown()
    setShowWarning(false)
    resetIdleTimer()
  }

  function handleLogout() {
    doLogout()
  }

  // showWarning as a ref, not a dependency: the countdown interval's
  // lifecycle is owned entirely by startWarning/handleStay/doLogout, so this
  // effect must run exactly once. Re-running it on every showWarning change
  // would fire its cleanup the instant the warning appears and kill the
  // interval that startWarning just started, freezing the countdown.
  const showWarningRef = useRef(false)
  useEffect(() => {
    showWarningRef.current = showWarning
  }, [showWarning])

  useEffect(() => {
    resetIdleTimer()

    // Ordinary page activity only matters while the warning isn't showing -
    // once it's up, only Stay/Logout resolve it (matches the mockup).
    function onActivity() {
      if (!showWarningRef.current) {
        resetIdleTimer()
      }
    }

    ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, onActivity, { passive: true }))

    return () => {
      ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, onActivity))
      clearIdleTimer()
      clearCountdown()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!showWarning) return null

  return (
    <div className="st-backdrop">
      <div className="st-modal">
        <h5>Are you still there?</h5>
        <p>You have been inactive - logging off in {secondsLeft} seconds.</p>
        <div className="st-actions">
          <button type="button" className="st-btn st-btn-logout" onClick={handleLogout}>Logout</button>
          <button type="button" className="st-btn st-btn-stay" onClick={handleStay}>Stay</button>
        </div>
      </div>
    </div>
  )
}
