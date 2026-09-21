import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

const rootEl = document.getElementById('change-picture-root')

if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App currentImage={rootEl.dataset.currentImage} />
    </StrictMode>,
  )
}
