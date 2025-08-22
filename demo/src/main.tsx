import React, { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

if (!(import.meta as any).env?.VITE_GEMINI_API_KEY) {
  console.warn('[site-assistant] VITE_GEMINI_API_KEY missing in import.meta.env. Check demo/.env and restart dev server.')
}

const rootEl = document.getElementById('root')
if (!rootEl) {
  console.error('[site-assistant] #root element not found')
} else {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  )
}


