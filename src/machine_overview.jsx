import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import MachineOverview from './pages/MachineOverview.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MachineOverview />
  </StrictMode>,
)