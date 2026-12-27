import React from 'react'
import ReactDOM from 'react-dom/client'
import { FloatingMascot } from './components/FloatingMascot'
import './styles/mascot.css'

ReactDOM.createRoot(document.getElementById('mascot-root')!).render(
  <React.StrictMode>
    <FloatingMascot />
  </React.StrictMode>
)
