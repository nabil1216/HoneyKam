import { useEffect, useState } from 'react'
import './App.css'

export default function App() {
  const [slides, setSlides] = useState([])
  const [index, setIndex] = useState(0)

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

  return (
    <>
      <div className="slideshow-container">
        <div className="mySlides" style={{ display: 'block' }}>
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
    </>
  )
}
