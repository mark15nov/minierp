import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Onboarding from './components/Onboarding'
import Dashboard from './pages/Dashboard'
import FinancieroPage from './modules/financiero'
import VentasPage from './modules/ventas'
import OperacionPage from './modules/operacion'
import RRHHPage from './modules/rrhh'
import DireccionPage from './modules/direccion'
import InteligenciaPage from './modules/inteligencia'

export default function App() {
  return (
    <>
      <Onboarding />
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/financiero" element={<FinancieroPage />} />
          <Route path="/ventas" element={<VentasPage />} />
          <Route path="/operacion" element={<OperacionPage />} />
          <Route path="/rrhh" element={<RRHHPage />} />
          <Route path="/direccion" element={<DireccionPage />} />
          <Route path="/inteligencia" element={<InteligenciaPage />} />
        </Routes>
      </Layout>
    </>
  )
}
