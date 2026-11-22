import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

const rootEl = document.getElementById('product-detail-root')

if (rootEl) {
  let product = null
  try {
    product = JSON.parse(rootEl.dataset.product)
  } catch {
    // bad data: leave the server-rendered fallback inside the root as it is
  }
  if (product) {
    createRoot(rootEl).render(
      <StrictMode>
        <App product={product} />
      </StrictMode>,
    )
  }
}
