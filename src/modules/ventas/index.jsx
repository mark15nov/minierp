import { useState } from 'react'
import { Kanban, Star, MessageSquare, BarChart3, ClipboardList } from 'lucide-react'
import Tabs from '../../components/Tabs'
import PageHeader from '../../components/PageHeader'
import Pipeline from './Pipeline'
import CalificacionLeads from './CalificacionLeads'
import SeguimientoOportunidades from './SeguimientoOportunidades'
import ConversionEtapa from './ConversionEtapa'
import JuntaVentas from './JuntaVentas'

const tabs = [
  { id: 'pipeline', label: 'Pipeline', icon: Kanban, desc: 'Tablero de oportunidades', color: 'from-blue-500 to-blue-600' },
  { id: 'leads', label: 'Calificación', icon: Star, desc: 'Score automático de leads', color: 'from-amber-500 to-amber-600' },
  { id: 'seguimiento', label: 'Seguimiento', icon: MessageSquare, desc: 'Historial de interacciones', color: 'from-purple-500 to-purple-600' },
  { id: 'conversion', label: 'Conversión', icon: BarChart3, desc: 'Embudo y cuellos de botella', color: 'from-emerald-500 to-emerald-600' },
  { id: 'junta', label: 'Junta Semanal', icon: ClipboardList, desc: 'Resumen para reuniones', color: 'from-cyan-500 to-cyan-600' },
]

export default function VentasPage() {
  const [tab, setTab] = useState('pipeline')
  return (
    <div>
      <PageHeader title="Ventas" subtitle="Selecciona una herramienta para comenzar" />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      <div className="animate-fade-in" key={tab}>
        {tab === 'pipeline' && <Pipeline />}
        {tab === 'leads' && <CalificacionLeads />}
        {tab === 'seguimiento' && <SeguimientoOportunidades />}
        {tab === 'conversion' && <ConversionEtapa />}
        {tab === 'junta' && <JuntaVentas />}
      </div>
    </div>
  )
}
