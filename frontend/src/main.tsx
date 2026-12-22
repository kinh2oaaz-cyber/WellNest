// Global CSS first: it declares the cascade-layer order Astryx + Tailwind need.
import './index.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Theme } from '@astryxdesign/core/theme'
import App from './App.tsx'
import './astryx-themes' // loads the base theme stylesheet (Matcha)
import { wellnestTheme } from './wellnest-theme'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={wellnestTheme}>
      <App />
    </Theme>
  </StrictMode>
)
