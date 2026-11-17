import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './templates' // registers site templates before anything renders
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
