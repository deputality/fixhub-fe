import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { FavoritesProvider } from './context/FavoritesContext'
import { ToastProvider } from './context/ToastContext'
import App from './App'
import './tokens.css'
import './index.css'
import './responsive.css'
import './responsive-panels.css'
import './cabinet-polish.css'
import './admin-theme.css'
import './theme.css'
import './human.css'
import './cabinet-blue.css'
import { initTheme } from './utils/theme'
import { initHumanFx } from './utils/humanFx'

initTheme()
initHumanFx()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <CartProvider>
            <FavoritesProvider>
              <App />
            </FavoritesProvider>
          </CartProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)