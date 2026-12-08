import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Development aid: lets automated checks read and drive the demo state from the console.
if (import.meta.env.DEV) void import('./store').then((m) => { (window as unknown as { __store: unknown }).__store = m.useStore })
