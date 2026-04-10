import { useState, useMemo } from 'react'
import { Plus, Trash2, Bug, AlertTriangle } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt, groupBy } from '../../utils/helpers'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'

const store = createStore('metricas_errores')
const SEVERIDADES = ['baja', 'media', 'alta', 'critica']
const SEV_COLORS = { baja: '#94a3b8', media: '#f59e0b', alta: '#ef4444', critica: '#991b1b' }
const emptyForm = { area: '', descripcion: '', severidad: 'media', fecha: new Date().toISOString().split('T')[0], causaRaiz: '' }

export default function MetricasErrores() {
  const { items, create, remove } = useStore(store)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const byArea = useMemo(() => {
    const g = groupBy(items, 'area')
    return Object.entries(g).map(([area, records]) => ({
      area, count: records.length, criticos: records.filter(r => r.severidad === 'alta' || r.severidad === 'critica').length
    })).sort((a, b) => b.count - a.count)
  }, [items])

  const bySeveridad = useMemo(() => {
    return SEVERIDADES.map(s => ({ name: s, value: items.filter(i => i.severidad === s).length, color: SEV_COLORS[s] })).filter(s => s.value > 0)
  }, [items])

  const patrones = useMemo(() => {
    const causas = groupBy(items.filter(i => i.causaRaiz), 'causaRaiz')
    return Object.entries(causas).map(([causa, records]) => ({ causa, count: records.length })).sort((a, b) => b.count - a.count).slice(0, 5)
  }, [items])

  const handleSubmit = () => {
    if (!form.area || !form.descripcion) return
    create(form)
    setForm(emptyForm)
  }

  return (
    <div>
      {patrones.length > 0 && (
        <div className="alert-warning mb-6">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-800">Patrones de error detectados</p>
            <div className="mt-1 text-xs text-amber-600">{patrones.map(p => `"${p.causa}" (${p.count}x)`).join(' | ')}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {byArea.length > 0 && (
          <div className="card p-6">
            <h3 className="text-sm font-bold text-ink-700 mb-5">Errores por Área</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={byArea} barSize={30}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf0" vertical={false} />
                <XAxis dataKey="area" fontSize={11} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e8ecf0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
                <Bar dataKey="count" name="Errores" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        {bySeveridad.length > 0 && (
          <div className="card p-6">
            <h3 className="text-sm font-bold text-ink-700 mb-5">Distribución por Severidad</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={bySeveridad} cx="50%" cy="50%" outerRadius={80} innerRadius={40} dataKey="value" label={({ name, value }) => `${name}: ${value}`} paddingAngle={2}>
                  {bySeveridad.map((d, idx) => <Cell key={idx} fill={d.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-ink-700">Registro de Incidencias</h3>
        <button onClick={() => setShowModal(true)} className="btn-primary"><Plus size={16} /> Registrar error</button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Bug} title="Sin incidencias" description="Registra errores y retrabajos para detectar patrones y reducir desperdicio" actionLabel="Registrar" onAction={() => setShowModal(true)} />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header">Fecha</th>
                <th className="table-header">Área</th>
                <th className="table-header">Descripción</th>
                <th className="table-header">Severidad</th>
                <th className="table-header">Causa Raíz</th>
                <th className="table-header w-12"></th>
              </tr>
            </thead>
            <tbody>
              {[...items].reverse().map(i => (
                <tr key={i.id} className="hover:bg-surface-50/50 transition-colors">
                  <td className="table-cell font-mono text-xs tabular-nums">{fmt.dateShort(i.fecha)}</td>
                  <td className="table-cell font-medium text-ink-800">{i.area}</td>
                  <td className="table-cell text-ink-600 text-xs max-w-[200px] truncate">{i.descripcion}</td>
                  <td className="table-cell">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold text-white" style={{ backgroundColor: SEV_COLORS[i.severidad] }}>
                      {i.severidad}
                    </span>
                  </td>
                  <td className="table-cell text-xs text-ink-500">{i.causaRaiz || '—'}</td>
                  <td className="table-cell"><button onClick={() => remove(i.id)} className="p-2 rounded-xl hover:bg-red-50 text-ink-300 hover:text-red-500 transition-all"><Trash2 size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Registrar Error / Incidencia" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Área</label>
              <input value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} className="input-field" placeholder="Ej: Producción" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Fecha</label>
              <input type="date" value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Descripción</label>
            <textarea value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} className="input-field min-h-[60px]" placeholder="¿Qué pasó?" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Severidad</label>
              <select value={form.severidad} onChange={e => setForm({ ...form, severidad: e.target.value })} className="select-field">
                {SEVERIDADES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Causa raíz</label>
              <input value={form.causaRaiz} onChange={e => setForm({ ...form, causaRaiz: e.target.value })} className="input-field" placeholder="Ej: Falta de capacitación" />
            </div>
          </div>
          <button onClick={handleSubmit} className="btn-primary w-full">Registrar</button>
        </div>
      </Modal>
    </div>
  )
}
