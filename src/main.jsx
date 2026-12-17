// Entry point: mounts <App> into index.html and pulls in the global styles.

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import './motion.css'
import { initMotion } from './lib/funPrefs'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import EggStage from './components/EggStage.jsx'

initMotion()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
      <EggStage />
    </ErrorBoundary>
  </StrictMode>,
)
