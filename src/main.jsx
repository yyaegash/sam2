import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import FormulaireSante from './components/FormulaireSante.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FormulaireSante />
  </StrictMode>,
)
