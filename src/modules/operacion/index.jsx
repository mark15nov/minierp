import { useState } from 'react'
import { LayoutGrid, GitBranch, ClipboardCheck, Clock, Bug } from 'lucide-react'
import Tabs from '../../components/Tabs'
import PageHeader from '../../components/PageHeader'
import TableroKanban from './TableroKanban'
import ProcesosClave from './ProcesosClave'
import Checklists from './Checklists'
import MetricasTiempos from './MetricasTiempos'
import MetricasErrores from './MetricasErrores'

const tabs = [
  { id: 'kanban', label: 'Tablero Kanban', icon: LayoutGrid, desc: 'Tareas por columnas', color: 'from-blue-500 to-blue-600' },
  { id: 'procesos', label: 'Procesos Clave', icon: GitBranch, desc: 'Documentación de pasos', color: 'from-purple-500 to-purple-600' },
  { id: 'checklists', label: 'Checklists', icon: ClipboardCheck, desc: 'Validación de cumplimiento', color: 'from-emerald-500 to-emerald-600' },
  { id: 'tiempos', label: 'Tiempos', icon: Clock, desc: 'Duración vs meta', color: 'from-amber-500 to-amber-600' },
  { id: 'errores', label: 'Errores', icon: Bug, desc: 'Incidencias y retrabajos', color: 'from-red-500 to-red-600' },
]

export default function OperacionPage() {
  const [tab, setTab] = useState('kanban')
  return (
    <div>
      <PageHeader title="Operación" subtitle="Selecciona una herramienta para comenzar" />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      <div className="animate-fade-in" key={tab}>
        {tab === 'kanban' && <TableroKanban />}
        {tab === 'procesos' && <ProcesosClave />}
        {tab === 'checklists' && <Checklists />}
        {tab === 'tiempos' && <MetricasTiempos />}
        {tab === 'errores' && <MetricasErrores />}
      </div>
    </div>
  )
}
