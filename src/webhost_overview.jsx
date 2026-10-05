import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import WebhostOverview from './pages/WebhostOverview.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <WebhostOverview />
  </StrictMode>,
)