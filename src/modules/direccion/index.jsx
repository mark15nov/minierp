import { useState, useMemo } from 'react'
import { Plus, Trash2, Target, BarChart3, CheckCircle2, AlertTriangle, Compass, Edit3, XCircle, Activity, FileText } from 'lucide-react'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt, sumBy, calcSemaforo } from '../../utils/helpers'
import Tabs from '../../components/Tabs'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'
import StatCard from '../../components/StatCard'

const okrStore = createStore('direccion_okrs')
const kpiDirStore = createStore('direccion_kpis')

const tabs = [
  { id: 'dashboard', label: 'Dashboard KPIs', icon: BarChart3, desc: 'Indicadores clave', color: 'from-cyan-500 to-cyan-600' },
  { id: 'okrs', label: 'OKRs', icon: Target, desc: 'Objetivos trimestrales', color: 'from-purple-500 to-purple-600' },
  { id: 'semaforo', label: 'Semáforo', icon: Activity, desc: 'Verde, amarillo y rojo', color: 'from-emerald-500 to-emerald-600' },
  { id: 'objetivos', label: 'Seguimiento', icon: Compass, desc: 'Avance de objetivos', color: 'from-blue-500 to-blue-600' },
  { id: 'resumen', label: 'Resumen Ejecutivo', icon: FileText, desc: 'Reporte para reuniones', color: 'from-amber-500 to-amber-600' },
]

// === DASHBOARD KPIs ===
function DashboardKPIs() {
  const { items, create, update, remove } = useStore(kpiDirStore)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ nombre: '', valor: '', meta: '', unidad: '', area: '' })
  const [editId, setEditId] = useState(null)
  const handleSubmit = () => { if (!form.nombre) return; const data = { ...form, valor: Number(form.valor), meta: Number(form.meta) }; editId ? update(editId, data) : create(data); setForm({ nombre: '', valor: '', meta: '', unidad: '', area: '' }); setEditId(null); setShowModal(false) }

  return (
    <div>
      <div className="flex items-center justify-end mb-4"><button onClick={() => { setEditId(null); setShowModal(true) }} className="btn-primary"><Plus size={16} /> Agregar KPI</button></div>
      {items.length === 0 ? <EmptyState icon={BarChart3} title="Sin KPIs de dirección" description="Define los indicadores clave que monitoreas como director" actionLabel="Agregar" onAction={() => setShowModal(true)} /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map(kpi => {
            const sem = calcSemaforo(kpi.valor, kpi.meta)
            return (
              <div key={kpi.id} className="card p-5 cursor-pointer card-hover" onClick={() => { setForm({ ...kpi, valor: String(kpi.valor), meta: String(kpi.meta) }); setEditId(kpi.id); setShowModal(true) }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-ink-500 uppercase">{kpi.area || 'General'}</span>
                  <div className={`semaforo-${sem}`} />
                </div>
                <div className="text-lg font-extrabold text-ink-900 tabular-nums">{kpi.valor} {kpi.unidad}</div>
                <div className="text-sm text-ink-700 font-medium mt-0.5">{kpi.nombre}</div>
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex-1 h-2 bg-surface-200 rounded-full"><div className="h-full rounded-full transition-all" style={{ width: `${Math.min((kpi.valor / (kpi.meta || 1)) * 100, 100)}%`, backgroundColor: sem === 'verde' ? '#71b248' : sem === 'amarillo' ? '#f59e0b' : '#ef4444' }} /></div>
                  <span className="text-xs text-ink-400 tabular-nums">Meta: {kpi.meta} {kpi.unidad}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="KPI de Dirección" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-semibold text-ink-700 mb-2">Nombre</label><input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Área</label><input value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} className="input-field" placeholder="Finanzas, Ventas..." /></div></div>
          <div className="grid grid-cols-3 gap-4"><div><label className="block text-sm font-semibold text-ink-700 mb-2">Valor actual</label><input type="number" value={form.valor} onChange={e => setForm({ ...form, valor: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Meta</label><input type="number" value={form.meta} onChange={e => setForm({ ...form, meta: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Unidad</label><input value={form.unidad} onChange={e => setForm({ ...form, unidad: e.target.value })} className="input-field" placeholder="$, %, #" /></div></div>
          <button onClick={handleSubmit} className="btn-primary w-full">{editId ? 'Guardar' : 'Agregar'}</button>
        </div>
      </Modal>
    </div>
  )
}

// === OKRs TRIMESTRALES ===
function OKRs() {
  const { items, create, update, remove } = useStore(okrStore)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ objetivo: '', trimestre: '', resultadosClave: [{ kr: '', avance: 0 }] })
  const [editId, setEditId] = useState(null)

  const handleSubmit = () => { if (!form.objetivo) return; editId ? update(editId, form) : create(form); setForm({ objetivo: '', trimestre: '', resultadosClave: [{ kr: '', avance: 0 }] }); setEditId(null); setShowModal(false) }

  const updateAvance = (okrId, krIdx, avance) => {
    const okr = items.find(i => i.id === okrId)
    if (!okr) return
    const krs = [...okr.resultadosClave]; krs[krIdx] = { ...krs[krIdx], avance: Number(avance) }
    update(okrId, { resultadosClave: krs })
  }

  return (
    <div>
      <div className="flex items-center justify-end mb-4"><button onClick={() => { setEditId(null); setShowModal(true) }} className="btn-primary"><Plus size={16} /> Nuevo OKR</button></div>
      {items.length === 0 ? <EmptyState icon={Target} title="Sin OKRs" description="Define objetivos y resultados clave para el trimestre" actionLabel="Crear OKR" onAction={() => setShowModal(true)} /> : (
        <div className="space-y-4">{items.map(okr => {
          const avgAvance = okr.resultadosClave?.length > 0 ? okr.resultadosClave.reduce((s, kr) => s + (kr.avance || 0), 0) / okr.resultadosClave.length : 0
          return (
            <div key={okr.id} className="card p-5">
              <div className="flex items-start justify-between mb-3">
                <div><h3 className="text-sm font-bold text-ink-800">{okr.objetivo}</h3>{okr.trimestre && <span className="badge-blue mt-1">{okr.trimestre}</span>}</div>
                <div className="flex items-center gap-2"><span className={`text-lg font-extrabold tabular-nums ${avgAvance >= 70 ? 'text-emerald-600' : avgAvance >= 40 ? 'text-amber-600' : 'text-red-600'}`}>{avgAvance.toFixed(0)}%</span><button onClick={() => { setForm(okr); setEditId(okr.id); setShowModal(true) }} className="p-1 text-ink-300 hover:text-ink-600"><Edit3 size={14} /></button><button onClick={() => remove(okr.id)} className="p-2 rounded-xl text-ink-300 hover:text-red-500 transition-all"><Trash2 size={14} /></button></div>
              </div>
              <div className="space-y-2">{okr.resultadosClave?.map((kr, idx) => (
                <div key={idx} className="flex items-center gap-3"><span className="text-xs text-ink-600 flex-1">KR{idx + 1}: {kr.kr}</span><input type="range" min="0" max="100" value={kr.avance || 0} onChange={e => updateAvance(okr.id, idx, e.target.value)} className="w-24 accent-profit-400" /><span className="text-xs font-mono font-bold w-10 text-right tabular-nums">{kr.avance || 0}%</span></div>
              ))}</div>
            </div>
          )
        })}</div>
      )}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="OKR" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-semibold text-ink-700 mb-2">Objetivo</label><input value={form.objetivo} onChange={e => setForm({ ...form, objetivo: e.target.value })} className="input-field" /></div><div><label className="block text-sm font-semibold text-ink-700 mb-2">Trimestre</label><input value={form.trimestre} onChange={e => setForm({ ...form, trimestre: e.target.value })} className="input-field" placeholder="Q1 2025" /></div></div>
          <div><label className="block text-sm font-semibold text-ink-700 mb-2">Resultados Clave</label><div className="space-y-2">{form.resultadosClave?.map((kr, idx) => (
            <div key={idx} className="flex gap-2"><input value={kr.kr} onChange={e => { const krs = [...form.resultadosClave]; krs[idx] = { ...krs[idx], kr: e.target.value }; setForm({ ...form, resultadosClave: krs }) }} className="input-field" placeholder={`KR ${idx + 1}`} />{form.resultadosClave.length > 1 && <button onClick={() => setForm({ ...form, resultadosClave: form.resultadosClave.filter((_, i) => i !== idx) })} className="p-2 rounded-xl text-ink-300 hover:text-red-500 transition-all"><Trash2 size={14} /></button>}</div>
          ))}<button onClick={() => setForm({ ...form, resultadosClave: [...(form.resultadosClave || []), { kr: '', avance: 0 }] })} className="btn-ghost text-xs"><Plus size={14} /> Agregar KR</button></div></div>
          <button onClick={handleSubmit} className="btn-primary w-full">{editId ? 'Guardar' : 'Crear'}</button>
        </div>
      </Modal>
    </div>
  )
}

// === SEMÁFORO ===
function Semaforo() {
  const kpis = kpiDirStore.getAll()
  if (kpis.length === 0) return <EmptyState icon={BarChart3} title="Sin KPIs" description="Agrega KPIs en la pestaña Dashboard para ver el semáforo" />
  const verdes = kpis.filter(k => calcSemaforo(k.valor, k.meta) === 'verde')
  const amarillos = kpis.filter(k => calcSemaforo(k.valor, k.meta) === 'amarillo')
  const rojos = kpis.filter(k => calcSemaforo(k.valor, k.meta) === 'rojo')

  const renderGroup = (title, items, color, bgColor) => items.length > 0 && (
    <div><h3 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color }}>{title} ({items.length})</h3><div className="space-y-1">{items.map(k => (
      <div key={k.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-50/50 transition-colors" style={{ backgroundColor: bgColor }}><div className={`semaforo-${calcSemaforo(k.valor, k.meta)}`} /><span className="text-sm font-medium text-ink-800 flex-1">{k.nombre}</span><span className="text-sm font-mono tabular-nums">{k.valor}/{k.meta} {k.unidad}</span></div>
    ))}</div></div>
  )

  return (
    <div className="space-y-6">
      {renderGroup('En Riesgo', rojos, '#ef4444', '#fef2f2')}
      {renderGroup('Atención', amarillos, '#f59e0b', '#fffbeb')}
      {renderGroup('En Meta', verdes, '#71b248', '#f0fbe8')}
    </div>
  )
}

// === SEGUIMIENTO OBJETIVOS ===
function SeguimientoObjetivos() {
  const okrs = okrStore.getAll()
  if (okrs.length === 0) return <EmptyState icon={Target} title="Sin objetivos" description="Crea OKRs para dar seguimiento a tus objetivos estratégicos" />

  return (
    <div className="space-y-4">{okrs.map(okr => {
      const avg = okr.resultadosClave?.length > 0 ? okr.resultadosClave.reduce((s, kr) => s + (kr.avance || 0), 0) / okr.resultadosClave.length : 0
      const desviado = avg < 40
      return (
        <div key={okr.id} className={`card p-5 ${desviado ? 'border-amber-300' : ''}`}>
          {desviado && <div className="alert-warning flex items-center gap-3 mb-3 p-3 rounded-lg bg-amber-50"><div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0"><AlertTriangle size={18} className="text-amber-600" /></div><span className="text-xs font-bold">Desviación detectada: avance por debajo del 40%</span></div>}
          <div className="flex items-center justify-between"><h3 className="text-sm font-bold text-ink-800">{okr.objetivo}</h3><span className={`text-lg font-extrabold tabular-nums ${avg >= 70 ? 'text-emerald-600' : avg >= 40 ? 'text-amber-600' : 'text-red-600'}`}>{avg.toFixed(0)}%</span></div>
          <div className="w-full h-3 bg-surface-200 rounded-full mt-2"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${avg}%`, backgroundColor: avg >= 70 ? '#71b248' : avg >= 40 ? '#f59e0b' : '#ef4444' }} /></div>
          <div className="mt-3 space-y-1">{okr.resultadosClave?.map((kr, idx) => <p key={idx} className="text-xs text-ink-600">KR{idx+1}: {kr.kr} — <strong className="tabular-nums">{kr.avance || 0}%</strong></p>)}</div>
        </div>
      )
    })}</div>
  )
}

// === RESUMEN EJECUTIVO ===
function ResumenEjecutivo() {
  const kpis = kpiDirStore.getAll()
  const okrs = okrStore.getAll()
  const pipeline = createStore('pipeline_ventas').getAll()
  const flujos = createStore('flujo_caja').getAll()
  const tareas = createStore('kanban_tareas').getAll()

  const pipelineTotal = sumBy(pipeline, 'monto')
  const saldoInicial = Number(localStorage.getItem('p120_erp_flujo_saldo_inicial') || 0)
  const cobros = sumBy(flujos.filter(f => f.tipo === 'cobro'), 'monto')
  const pagos = sumBy(flujos.filter(f => f.tipo === 'pago'), 'monto')
  const saldoProyectado = saldoInicial + cobros - pagos

  const kpisEnRiesgo = kpis.filter(k => calcSemaforo(k.valor, k.meta) === 'rojo')
  const tareasAtrasadas = tareas.filter(t => t.columna !== 'Completado' && t.fechaLimite && t.fechaLimite < new Date().toISOString().split('T')[0])
  const okrAvg = okrs.length > 0 ? okrs.reduce((s, o) => s + (o.resultadosClave?.reduce((ss, kr) => ss + (kr.avance || 0), 0) / (o.resultadosClave?.length || 1)), 0) / okrs.length : 0

  const insights = []
  if (saldoProyectado < 0) insights.push({ tipo: 'critico', text: `Flujo de caja negativo: ${fmt.currency(saldoProyectado)}` })
  if (kpisEnRiesgo.length > 0) insights.push({ tipo: 'alerta', text: `${kpisEnRiesgo.length} KPI(s) en rojo` })
  if (tareasAtrasadas.length > 0) insights.push({ tipo: 'alerta', text: `${tareasAtrasadas.length} tarea(s) operativa(s) atrasadas` })
  if (okrAvg < 40 && okrs.length > 0) insights.push({ tipo: 'alerta', text: `OKRs con avance promedio de ${okrAvg.toFixed(0)}%` })
  if (insights.length === 0) insights.push({ tipo: 'ok', text: 'Sin alertas críticas detectadas' })

  const copyResumen = () => {
    navigator.clipboard.writeText(`RESUMEN EJECUTIVO — ${new Date().toLocaleDateString('es-MX')}\n\nPipeline: ${fmt.currency(pipelineTotal)}\nSaldo proyectado: ${fmt.currency(saldoProyectado)}\nKPIs en riesgo: ${kpisEnRiesgo.length}\nTareas atrasadas: ${tareasAtrasadas.length}\nOKR avance promedio: ${okrAvg.toFixed(0)}%\n\nINSIGHTS:\n${insights.map(i => `${i.tipo === 'critico' ? '🔴' : i.tipo === 'alerta' ? '🟡' : '🟢'} ${i.text}`).join('\n')}`)
  }

  return (
    <div>
      <div className="flex items-center justify-end mb-4"><button onClick={copyResumen} className="btn-secondary">Copiar resumen</button></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Pipeline" value={fmt.currency(pipelineTotal)} color="profit" />
        <StatCard label="Saldo Proyectado" value={fmt.currency(saldoProyectado)} color={saldoProyectado >= 0 ? 'emerald' : 'red'} />
        <StatCard label="KPIs en Riesgo" value={kpisEnRiesgo.length} color={kpisEnRiesgo.length > 0 ? 'red' : 'emerald'} />
        <StatCard label="OKR Avance" value={`${okrAvg.toFixed(0)}%`} color={okrAvg >= 70 ? 'emerald' : 'amber'} />
      </div>
      <div className="card p-5">
        <h3 className="text-sm font-bold text-ink-700 mb-4">Insights Clave</h3>
        <div className="space-y-2">{insights.map((ins, idx) => (
          <div key={idx} className={`flex items-center gap-3 p-3 rounded-lg ${ins.tipo === 'critico' ? 'alert-critical bg-red-50' : ins.tipo === 'alerta' ? 'alert-warning bg-amber-50' : 'bg-emerald-50'}`}>
            <div className={`w-10 h-10 rounded-xl ${ins.tipo === 'critico' ? 'bg-red-100' : ins.tipo === 'alerta' ? 'bg-amber-100' : 'bg-emerald-100'} flex items-center justify-center flex-shrink-0`}>
              {ins.tipo === 'critico' ? <XCircle size={18} className="text-red-600" /> : ins.tipo === 'alerta' ? <AlertTriangle size={18} className="text-amber-600" /> : <CheckCircle2 size={18} className="text-emerald-600" />}
            </div>
            <span className="text-sm text-ink-700">{ins.text}</span>
          </div>
        ))}</div>
      </div>
    </div>
  )
}

export default function DireccionPage() {
  const [tab, setTab] = useState('dashboard')
  return (
    <div>
      <PageHeader title="Dirección" subtitle="Selecciona una herramienta para comenzar" />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      <div className="animate-fade-in" key={tab}>
        {tab === 'dashboard' && <DashboardKPIs />}
        {tab === 'okrs' && <OKRs />}
        {tab === 'semaforo' && <Semaforo />}
        {tab === 'objetivos' && <SeguimientoObjetivos />}
        {tab === 'resumen' && <ResumenEjecutivo />}
      </div>
    </div>
  )
}
