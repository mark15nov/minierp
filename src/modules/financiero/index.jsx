import { useState } from 'react'
import { Wallet, FileText, Package, Target, Shield } from 'lucide-react'
import Tabs from '../../components/Tabs'
import PageHeader from '../../components/PageHeader'
import FlujoCaja from './FlujoCaja'
import EstadoResultados from './EstadoResultados'
import MargenProducto from './MargenProducto'
import PuntoEquilibrio from './PuntoEquilibrio'
import Rentabilidad from './Rentabilidad'

const tabs = [
  { id: 'flujo', label: 'Flujo de Caja', icon: Wallet, desc: 'Cobros, pagos y saldo', color: 'from-emerald-500 to-emerald-600' },
  { id: 'resultados', label: 'Estado de Resultados', icon: FileText, desc: 'Ingresos vs costos vs gastos', color: 'from-blue-500 to-blue-600' },
  { id: 'margen', label: 'Margen por Producto', icon: Package, desc: 'Precio, costo y utilidad', color: 'from-purple-500 to-purple-600' },
  { id: 'equilibrio', label: 'Punto de Equilibrio', icon: Target, desc: 'Ventas mínimas necesarias', color: 'from-amber-500 to-amber-600' },
  { id: 'rentabilidad', label: 'Rentabilidad', icon: Shield, desc: 'Alertas de riesgo financiero', color: 'from-red-500 to-red-600' },
]

export default function FinancieroPage() {
  const [tab, setTab] = useState('flujo')

  return (
    <div>
      <PageHeader
        title="Control Financiero"
        subtitle="Selecciona una herramienta para comenzar"
      />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      <div className="animate-fade-in" key={tab}>
        {tab === 'flujo' && <FlujoCaja />}
        {tab === 'resultados' && <EstadoResultados />}
        {tab === 'margen' && <MargenProducto />}
        {tab === 'equilibrio' && <PuntoEquilibrio />}
        {tab === 'rentabilidad' && <Rentabilidad />}
      </div>
    </div>
  )
}
