// StrictMode helps catch common React bugs during development by running extra checks.
import { StrictMode } from 'react'
// createRoot connects React to a real HTML element in the browser page.
import { createRoot } from 'react-dom/client'
// Load global base styles (fonts, box-sizing, body reset) before any components render.
import './index.css'
// Import the top-level App component that sets up authentication and page routing.
import App from './App.jsx'

// Find the <div id="root"> element from index.html and render our React app inside it.
createRoot(document.getElementById('root')).render(
  // Note: In development only, StrictMode intentionally runs some hooks/effects twice
  // to help expose side-effect bugs early. It has no effect in production builds.
  <StrictMode>
    <App />
  </StrictMode>,
)
