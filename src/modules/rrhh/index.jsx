import { useState, useMemo } from 'react'
import { Plus, Trash2, Users, UserCheck, Star, DollarSign, Briefcase, AlertTriangle, BarChart3, UserPlus } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt, avgBy, sumBy } from '../../utils/helpers'
import Tabs from '../../components/Tabs'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'
import StatCard from '../../components/StatCard'

const puestosStore = createStore('rrhh_puestos')
const kpisStore = createStore('rrhh_kpis')
const evalStore = createStore('rrhh_evaluaciones')
const reclutamientoStore = createStore('rrhh_reclutamiento')
const costosStore = createStore('rrhh_costos')

const tabs = [
  { id: 'puestos', label: 'Puestos', icon: Briefcase, desc: 'Roles y responsabilidades', color: 'from-blue-500 to-blue-600' },
  { id: 'kpis', label: 'KPIs por Rol', icon: BarChart3, desc: 'Indicadores y metas', color: 'from-purple-500 to-purple-600' },
  { id: 'evaluaciones', label: 'Evaluaciones', icon: Star, desc: 'Desempeño mensual', color: 'from-amber-500 to-amber-600' },
  { id: 'reclutamiento', label: 'Reclutamiento', icon: UserPlus, desc: 'Pipeline de candidatos', color: 'from-emerald-500 to-emerald-600' },
  { id: 'costos', label: 'Costo Empleado', icon: DollarSign, desc: 'Nómina y prestaciones', color: 'from-red-500 to-red-600' },
]

// === PUESTOS ===
function Puestos() {
  const { items, create, update, remove } = useStore(puestosStore)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ titulo: '', area: '', responsabilidades: '', funciones: '', reportaA: '' })
  const [editId, setEditId] = useState(null)

  const handleSubmit = () => { if (!form.titulo) return; editId ? update(editId, form) : create(form); setForm({ titulo: '', area: '', responsabilidades: '', funciones: '', reportaA: '' }); setEditId(null); setShowModal(false) }

  return (
    <div>
      <div className="flex items-center justify-end mb-4">
        <button onClick={() => { setEditId(null); setShowModal(true) }} className="btn-primary"><Plus size={16} /> Nuevo puesto</button>
      </div>
      {items.length === 0 ? <EmptyState icon={Briefcase} title="Sin puestos" description="Define los puestos de tu empresa" actionLabel="Crear" onAction={() => setShowModal(true)} /> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {items.map(p => (
            <div key={p.id} className="card p-5 cursor-pointer card-hover" onClick={() => { setForm(p); setEditId(p.id); setShowModal(true) }}>
              <div className="flex items-start justify-between">
                <div><h3 className="text-sm font-bold text-ink-800">{p.titulo}</h3><div className="flex gap-2 mt-1">{p.area && <span className="badge-blue">{p.area}</span>}{p.reportaA && <span className="text-xs text-ink-400">Reporta a: {p.reportaA}</span>}</div></div>
                <button onClick={e => { e.stopPropagation(); remove(p.id) }} className="p-2 rounded-xl text-ink-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={14} /></button>
              </div>
              {p.responsabilidades && <p className="text-xs text-ink-600 mt-2"><strong>Responsabilidades:</strong> {p.responsabilidades}</p>}
              {p.funciones && <p className="text-xs text-ink-500 mt-1"><strong>Funciones:</strong> {p.funciones}</p>}
            </div>
          ))}
        </div>
      )}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={editId ? 'Editar Puesto' : 'Nuevo Puesto'} size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-semibold text-ink-700 mb-2">Título</label><input value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Área</label><input value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} className="input-field" /></div></div>
          <div><label className="block text-sm font-semibold text-ink-700 mb-2">Reporta a</label><input value={form.reportaA} onChange={e => setForm({ ...form, reportaA: e.target.value })} className="input-field" /></div>
          <div><label className="block text-sm font-semibold text-ink-700 mb-2">Responsabilidades</label><textarea value={form.responsabilidades} onChange={e => setForm({ ...form, responsabilidades: e.target.value })} className="input-field min-h-[60px]" /></div>
          <div><label className="block text-sm font-semibold text-ink-700 mb-2">Funciones</label><textarea value={form.funciones} onChange={e => setForm({ ...form, funciones: e.target.value })} className="input-field min-h-[60px]" /></div>
          <button onClick={handleSubmit} className="btn-primary w-full">{editId ? 'Guardar' : 'Crear'}</button>
        </div>
      </Modal>
    </div>
  )
}

// === KPIs POR ROL ===
function KPIsRol() {
  const { items, create, update, remove } = useStore(kpisStore)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ rol: '', indicador: '', meta: '', actual: '', unidad: '' })
  const [editId, setEditId] = useState(null)

  const handleSubmit = () => { if (!form.rol || !form.indicador) return; const data = { ...form, meta: Number(form.meta), actual: Number(form.actual) }; editId ? update(editId, data) : create(data); setForm({ rol: '', indicador: '', meta: '', actual: '', unidad: '' }); setEditId(null); setShowModal(false) }

  const bajoRendimiento = items.filter(i => i.meta > 0 && i.actual < i.meta * 0.7)

  return (
    <div>
      {bajoRendimiento.length > 0 && <div className="alert-critical p-4 mb-4 rounded-xl flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0"><AlertTriangle size={16} className="text-red-600" /></div><p className="text-sm font-semibold text-red-800">{bajoRendimiento.length} KPI(s) con bajo rendimiento (&lt;70% de meta)</p></div>}
      <div className="flex items-center justify-end mb-4"><button onClick={() => { setEditId(null); setShowModal(true) }} className="btn-primary"><Plus size={16} /> Agregar KPI</button></div>
      {items.length === 0 ? <EmptyState icon={Star} title="Sin KPIs" description="Define indicadores y metas por rol" actionLabel="Agregar" onAction={() => setShowModal(true)} /> : (
        <div className="card overflow-hidden"><table className="w-full"><thead><tr><th className="table-header">Rol</th><th className="table-header">Indicador</th><th className="table-header text-right">Meta</th><th className="table-header text-right">Actual</th><th className="table-header">Cumplimiento</th><th className="table-header w-12"></th></tr></thead><tbody>
          {items.map(i => { const pct = i.meta > 0 ? i.actual / i.meta : 0; return (
            <tr key={i.id} className="hover:bg-surface-50/50 transition-colors cursor-pointer" onClick={() => { setForm({ ...i, meta: String(i.meta), actual: String(i.actual) }); setEditId(i.id); setShowModal(true) }}>
              <td className="table-cell font-medium text-ink-800">{i.rol}</td><td className="table-cell text-ink-600">{i.indicador}</td>
              <td className="table-cell text-right font-mono tabular-nums">{i.meta} {i.unidad}</td><td className="table-cell text-right font-mono tabular-nums font-bold text-ink-800">{i.actual} {i.unidad}</td>
              <td className="table-cell"><div className="flex items-center gap-2"><div className="w-20 h-2 bg-surface-200 rounded-full"><div className="progress-bar h-full rounded-full transition-all" style={{ width: `${Math.min(pct * 100, 100)}%`, backgroundColor: pct >= 0.9 ? '#71b248' : pct >= 0.7 ? '#f59e0b' : '#ef4444' }} /></div><span className="text-xs font-extrabold tabular-nums">{fmt.percent(pct)}</span></div></td>
              <td className="table-cell"><button onClick={e => { e.stopPropagation(); remove(i.id) }} className="p-2 rounded-xl text-ink-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={14} /></button></td>
            </tr>
          )})}
        </tbody></table></div>
      )}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="KPI por Rol" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-semibold text-ink-700 mb-2">Rol</label><input value={form.rol} onChange={e => setForm({ ...form, rol: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Indicador</label><input value={form.indicador} onChange={e => setForm({ ...form, indicador: e.target.value })} className="input-field" /></div></div>
          <div className="grid grid-cols-3 gap-4"><div><label className="block text-sm font-semibold text-ink-700 mb-2">Meta</label><input type="number" value={form.meta} onChange={e => setForm({ ...form, meta: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Actual</label><input type="number" value={form.actual} onChange={e => setForm({ ...form, actual: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Unidad</label><input value={form.unidad} onChange={e => setForm({ ...form, unidad: e.target.value })} className="input-field" placeholder="%, $, #" /></div></div>
          <button onClick={handleSubmit} className="btn-primary w-full">{editId ? 'Guardar' : 'Agregar'}</button>
        </div>
      </Modal>
    </div>
  )
}

// === EVALUACIÓN MENSUAL ===
function EvaluacionMensual() {
  const { items, create, remove } = useStore(evalStore)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ empleado: '', periodo: '', calificacion: '3', fortalezas: '', mejoras: '', plan: '' })

  const handleSubmit = () => { if (!form.empleado) return; create({ ...form, calificacion: Number(form.calificacion) }); setForm({ empleado: '', periodo: '', calificacion: '3', fortalezas: '', mejoras: '', plan: '' }); setShowModal(false) }

  return (
    <div>
      <div className="flex items-center justify-end mb-4"><button onClick={() => setShowModal(true)} className="btn-primary"><Plus size={16} /> Nueva evaluación</button></div>
      {items.length === 0 ? <EmptyState icon={UserCheck} title="Sin evaluaciones" description="Registra evaluaciones mensuales de desempeño" actionLabel="Evaluar" onAction={() => setShowModal(true)} /> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{items.map(e => (
          <div key={e.id} className="card p-5"><div className="flex items-start justify-between"><div><h3 className="text-sm font-bold text-ink-800">{e.empleado}</h3>{e.periodo && <span className="badge-gray">{e.periodo}</span>}</div><div className="flex items-center gap-1">{[1,2,3,4,5].map(s => <Star key={s} size={14} className={s <= e.calificacion ? 'text-amber-400 fill-amber-400' : 'text-ink-200'} />)}<button onClick={() => remove(e.id)} className="p-2 rounded-xl ml-2 text-ink-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={14} /></button></div></div>
            {e.fortalezas && <p className="text-xs text-ink-600 mt-2"><strong className="text-emerald-600">Fortalezas:</strong> {e.fortalezas}</p>}
            {e.mejoras && <p className="text-xs text-ink-600 mt-1"><strong className="text-amber-600">Áreas de mejora:</strong> {e.mejoras}</p>}
            {e.plan && <p className="text-xs text-ink-600 mt-1"><strong className="text-blue-600">Plan:</strong> {e.plan}</p>}
          </div>
        ))}</div>
      )}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="Evaluación Mensual" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-semibold text-ink-700 mb-2">Empleado</label><input value={form.empleado} onChange={e => setForm({ ...form, empleado: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Periodo</label><input value={form.periodo} onChange={e => setForm({ ...form, periodo: e.target.value })} className="input-field" placeholder="Ej: Marzo 2025" /></div></div>
          <div><label className="block text-sm font-semibold text-ink-700 mb-2">Calificación (1-5)</label><input type="range" min="1" max="5" value={form.calificacion} onChange={e => setForm({ ...form, calificacion: e.target.value })} className="w-full accent-profit-400" /><span className="text-sm font-bold">{form.calificacion}/5</span></div>
          <div><label className="block text-sm font-semibold text-ink-700 mb-2">Fortalezas</label><textarea value={form.fortalezas} onChange={e => setForm({ ...form, fortalezas: e.target.value })} className="input-field min-h-[50px]" /></div>
          <div><label className="block text-sm font-semibold text-ink-700 mb-2">Áreas de mejora</label><textarea value={form.mejoras} onChange={e => setForm({ ...form, mejoras: e.target.value })} className="input-field min-h-[50px]" /></div>
          <div><label className="block text-sm font-semibold text-ink-700 mb-2">Plan de acción</label><textarea value={form.plan} onChange={e => setForm({ ...form, plan: e.target.value })} className="input-field min-h-[50px]" /></div>
          <button onClick={handleSubmit} className="btn-primary w-full">Guardar evaluación</button>
        </div>
      </Modal>
    </div>
  )
}

// === RECLUTAMIENTO ===
function Reclutamiento() {
  const { items, create, update, remove } = useStore(reclutamientoStore)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ nombre: '', puesto: '', etapa: 'Aplicó', score: '', notas: '' })
  const [editId, setEditId] = useState(null)
  const ETAPAS_REC = ['Aplicó', 'Entrevista', 'Prueba técnica', 'Oferta', 'Contratado', 'Rechazado']

  const handleSubmit = () => { if (!form.nombre) return; const data = { ...form, score: Number(form.score) }; editId ? update(editId, data) : create(data); setForm({ nombre: '', puesto: '', etapa: 'Aplicó', score: '', notas: '' }); setEditId(null); setShowModal(false) }

  const byEtapa = ETAPAS_REC.map(e => ({ etapa: e, items: items.filter(i => i.etapa === e) }))

  return (
    <div>
      <div className="flex items-center justify-end mb-4"><button onClick={() => { setEditId(null); setShowModal(true) }} className="btn-primary"><Plus size={16} /> Nuevo candidato</button></div>
      {items.length === 0 ? <EmptyState icon={Users} title="Sin candidatos" description="Agrega candidatos para gestionar tu pipeline de reclutamiento" actionLabel="Agregar" onAction={() => setShowModal(true)} /> : (
        <div className="space-y-4">{byEtapa.filter(e => e.items.length > 0).map(({ etapa, items: etapaItems }) => (
          <div key={etapa}><h3 className="text-xs font-bold text-ink-600 uppercase tracking-wider mb-2">{etapa} <span className="text-ink-400">({etapaItems.length})</span></h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">{etapaItems.sort((a,b) => (b.score||0) - (a.score||0)).map(c => (
              <div key={c.id} className="card p-4 cursor-pointer card-hover" onClick={() => { setForm({ ...c, score: String(c.score || '') }); setEditId(c.id); setShowModal(true) }}>
                <div className="flex items-center justify-between"><span className="text-sm font-semibold text-ink-800">{c.nombre}</span>{c.score > 0 && <span className={`text-xs font-bold px-2 py-0.5 rounded-full ring-1 ${c.score >= 80 ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : c.score >= 50 ? 'bg-amber-50 text-amber-700 ring-amber-200' : 'bg-red-50 text-red-700 ring-red-200'}`}>{c.score}pts</span>}</div>
                {c.puesto && <p className="text-xs text-ink-500 mt-0.5">{c.puesto}</p>}
                <div className="flex gap-1 mt-2">{ETAPAS_REC.filter(e => e !== etapa).slice(0, 3).map(e => <button key={e} onClick={ev => { ev.stopPropagation(); update(c.id, { etapa: e }) }} className="text-[9px] px-1.5 py-0.5 rounded bg-surface-100 text-ink-500 hover:bg-profit-50 hover:text-profit-600">→ {e.slice(0,6)}</button>)}</div>
              </div>
            ))}</div>
          </div>
        ))}</div>
      )}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={editId ? 'Editar Candidato' : 'Nuevo Candidato'} size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-semibold text-ink-700 mb-2">Nombre</label><input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Puesto</label><input value={form.puesto} onChange={e => setForm({ ...form, puesto: e.target.value })} className="input-field" /></div></div>
          <div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-semibold text-ink-700 mb-2">Etapa</label><select value={form.etapa} onChange={e => setForm({ ...form, etapa: e.target.value })} className="select-field">{ETAPAS_REC.map(e => <option key={e} value={e}>{e}</option>)}</select></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Score (0-100)</label><input type="number" min="0" max="100" value={form.score} onChange={e => setForm({ ...form, score: e.target.value })} className="input-field" /></div></div>
          <div><label className="block text-sm font-semibold text-ink-700 mb-2">Notas</label><textarea value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} className="input-field min-h-[60px]" /></div>
          <div className="flex gap-3"><button onClick={handleSubmit} className="btn-primary flex-1">{editId ? 'Guardar' : 'Agregar'}</button>{editId && <button onClick={() => { remove(editId); setShowModal(false) }} className="btn-danger">Eliminar</button>}</div>
        </div>
      </Modal>
    </div>
  )
}

// === COSTO POR EMPLEADO ===
function CostoEmpleado() {
  const { items, create, remove } = useStore(costosStore)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ nombre: '', sueldo: '', prestaciones: '', costosIndirectos: '' })

  const handleSubmit = () => { if (!form.nombre) return; create({ ...form, sueldo: Number(form.sueldo), prestaciones: Number(form.prestaciones), costosIndirectos: Number(form.costosIndirectos) }); setForm({ nombre: '', sueldo: '', prestaciones: '', costosIndirectos: '' }) }

  const enriched = items.map(i => ({ ...i, total: (i.sueldo || 0) + (i.prestaciones || 0) + (i.costosIndirectos || 0) }))
  const totalNomina = sumBy(enriched, 'total')
  const promedio = enriched.length > 0 ? totalNomina / enriched.length : 0
  const sobrecosto = enriched.filter(e => e.total > promedio * 1.5)

  return (
    <div>
      {sobrecosto.length > 0 && <div className="alert-warning p-4 mb-4 rounded-xl flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0"><AlertTriangle size={16} className="text-amber-600" /></div><p className="text-sm font-semibold text-amber-800">Sobrecosto detectado en {sobrecosto.length} empleado(s) (&gt;50% arriba del promedio)</p></div>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Total Nómina" value={fmt.currency(totalNomina)} icon={DollarSign} color="red" />
        <StatCard label="Costo Promedio" value={fmt.currency(promedio)} icon={Users} color="blue" />
        <StatCard label="Empleados" value={enriched.length} icon={Users} color="profit" />
      </div>
      <div className="flex items-center justify-end mb-4"><button onClick={() => setShowModal(true)} className="btn-primary"><Plus size={16} /> Agregar empleado</button></div>
      {enriched.length === 0 ? <EmptyState icon={DollarSign} title="Sin datos" description="Agrega empleados para calcular el costo real por persona" actionLabel="Agregar" onAction={() => setShowModal(true)} /> : (
        <div className="card overflow-hidden"><table className="w-full"><thead><tr><th className="table-header">Empleado</th><th className="table-header text-right">Sueldo</th><th className="table-header text-right">Prestaciones</th><th className="table-header text-right">Indirectos</th><th className="table-header text-right">Costo Total</th><th className="table-header w-12"></th></tr></thead><tbody>
          {enriched.map(e => (
            <tr key={e.id} className="hover:bg-surface-50/50 transition-colors"><td className="table-cell font-medium text-ink-800">{e.nombre}</td><td className="table-cell text-right font-mono tabular-nums">{fmt.currency(e.sueldo)}</td><td className="table-cell text-right font-mono tabular-nums">{fmt.currency(e.prestaciones)}</td><td className="table-cell text-right font-mono tabular-nums">{fmt.currency(e.costosIndirectos)}</td><td className={`table-cell text-right font-mono tabular-nums font-bold ${e.total > promedio * 1.5 ? 'text-red-600' : 'text-ink-800'}`}>{fmt.currency(e.total)}</td><td className="table-cell"><button onClick={() => remove(e.id)} className="p-2 rounded-xl text-ink-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={14} /></button></td></tr>
          ))}
          <tr className="bg-surface-50 font-bold"><td className="table-cell">Total</td><td className="table-cell text-right font-mono tabular-nums">{fmt.currency(sumBy(items, 'sueldo'))}</td><td className="table-cell text-right font-mono tabular-nums">{fmt.currency(sumBy(items, 'prestaciones'))}</td><td className="table-cell text-right font-mono tabular-nums">{fmt.currency(sumBy(items, 'costosIndirectos'))}</td><td className="table-cell text-right font-mono tabular-nums">{fmt.currency(totalNomina)}</td><td></td></tr>
        </tbody></table></div>
      )}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="Agregar Empleado" size="md">
        <div className="space-y-4">
          <div><label className="block text-sm font-semibold text-ink-700 mb-2">Nombre</label><input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="input-field" /></div>
          <div className="grid grid-cols-3 gap-4"><div><label className="block text-sm font-semibold text-ink-700 mb-2">Sueldo mensual</label><input type="number" value={form.sueldo} onChange={e => setForm({ ...form, sueldo: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Prestaciones</label><input type="number" value={form.prestaciones} onChange={e => setForm({ ...form, prestaciones: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Costos indirectos</label><input type="number" value={form.costosIndirectos} onChange={e => setForm({ ...form, costosIndirectos: e.target.value })} className="input-field" /></div></div>
          <button onClick={handleSubmit} className="btn-primary w-full">Agregar</button>
        </div>
      </Modal>
    </div>
  )
}

// === MAIN PAGE ===
export default function RRHHPage() {
  const [tab, setTab] = useState('puestos')
  return (
    <div>
      <PageHeader title="Recursos Humanos" subtitle="Selecciona una herramienta para comenzar" />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      <div className="animate-fade-in" key={tab}>
        {tab === 'puestos' && <Puestos />}
        {tab === 'kpis' && <KPIsRol />}
        {tab === 'evaluaciones' && <EvaluacionMensual />}
        {tab === 'reclutamiento' && <Reclutamiento />}
        {tab === 'costos' && <CostoEmpleado />}
      </div>
    </div>
  )
}
