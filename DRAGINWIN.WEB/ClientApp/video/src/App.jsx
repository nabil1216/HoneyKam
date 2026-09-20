import { useEffect, useState } from 'react'
import './App.css'

export default function App() {
  const [slides, setSlides] = useState([])
  const [index, setIndex] = useState(0)
  const [poppedOut, setPoppedOut] = useState(false)

  useEffect(() => {
    fetch('/Home/GetVideoSlides')
      .then((r) => r.json())
      .then((data) => setSlides(data.slides || []))
      .catch(() => {})
  }, [])

  if (slides.length === 0) return null

  const safeIndex = ((index % slides.length) + slides.length) % slides.length
  const slide = slides[safeIndex]

  function embedUrl(s) {
    if (s.status === 0) {
      return `https://player.twitch.tv/?channel=${encodeURIComponent(s.link)}&parent=${window.location.hostname}&autoplay=1&muted=1`
    }
    return `${s.link}?rel=0&autoplay=1&mute=1`
  }

  // Key by slide identity, not poppedOut, so the iframe doesn't reload
  // (and restart the stream) when moving between the inline slot and the
  // floating pop-out - it's the same <iframe>, just re-parented by React.
  const player = (
    <div className="embed-responsive embed-responsive-16by9" style={{ borderRadius: 10 }}>
      <iframe
        key={safeIndex}
        className="embed-responsive-item"
        src={embedUrl(slide)}
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  )

  return (
    <>
      <div className="slideshow-container">
        <div className="mySlides" style={{ display: 'block' }}>
          {poppedOut ? (
            <div className="pop-out-placeholder">
              <span>Playing in pop-out</span>
              <button className="pop-out-return-btn" onClick={() => setPoppedOut(false)}>
                Return here
              </button>
            </div>
          ) : (
            player
          )}
          <button
            className="pop-out-btn"
            title="Pop out video"
            onClick={() => setPoppedOut(true)}
            hidden={poppedOut}
          >
            <i className="fas fa-external-link-alt" aria-hidden="true" />
          </button>
        </div>
        {slides.length > 1 && (
          <>
            <a className="prev" onClick={() => setIndex(safeIndex - 1)}>&#10094;</a>
            <a className="next" onClick={() => setIndex(safeIndex + 1)}>&#10095;</a>
          </>
        )}
      </div>
      <div className="pr-20" style={{ textAlign: 'right' }}>
        {slides.map((_, i) => (
          <span
            key={i}
            className={`dot${i === safeIndex ? ' active' : ''}`}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
      {poppedOut && (
        <div className="pop-out-float">
          <div className="pop-out-float-header">
            <span>Now playing</span>
            <button onClick={() => setPoppedOut(false)} title="Close pop-out">&times;</button>
          </div>
          {player}
        </div>
      )}
    </>
  )
}
