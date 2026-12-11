import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Every page's styles, loaded once for the whole site (Vite bundles them into one file). The order is the cascade order.
import './index.css'
import './layer1/layer1.css'
import './playground/playground.css'
import './components/layer.css'
import './layer2/layer2.css'
import './layer3/layer3.css'
import './layer4/layer4.css'
import './start/start.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
