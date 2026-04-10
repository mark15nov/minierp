import { useState, useMemo } from 'react'
import { Plus, Trash2, Clock, AlertTriangle } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt, avgBy } from '../../utils/helpers'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'

const store = createStore('metricas_tiempos')
const emptyForm = { proceso: '', duracionMin: '', metaMin: '', fecha: new Date().toISOString().split('T')[0], responsable: '' }

export default function MetricasTiempos() {
  const { items, create, remove } = useStore(store)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const byProceso = useMemo(() => {
    const map = {}
    items.forEach(i => {
      if (!map[i.proceso]) map[i.proceso] = []
      map[i.proceso].push(i)
    })
    return Object.entries(map).map(([proceso, records]) => ({
      proceso, promedio: avgBy(records, 'duracionMin'), meta: records[0]?.metaMin || 0, count: records.length, records,
    }))
  }, [items])

  const lentos = byProceso.filter(p => p.meta > 0 && p.promedio > p.meta)

  const chartData = byProceso.map(p => ({
    name: p.proceso.length > 20 ? p.proceso.slice(0, 20) + '...' : p.proceso,
    promedio: Math.round(p.promedio),
    meta: p.meta,
  }))

  const handleSubmit = () => {
    const data = { ...form, duracionMin: Number(form.duracionMin), metaMin: Number(form.metaMin) }
    if (!data.proceso || !data.duracionMin) return
    create(data)
    setForm({ ...emptyForm, proceso: form.proceso, metaMin: form.metaMin })
  }

  return (
    <div>
      {lentos.length > 0 && (
        <div className="alert-warning mb-6">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-800">Procesos lentos detectados</p>
            <p className="text-xs text-amber-600 mt-0.5">{lentos.map(l => `${l.proceso} (prom: ${Math.round(l.promedio)}min vs meta: ${l.meta}min)`).join(' | ')}</p>
          </div>
        </div>
      )}

      {chartData.length > 0 && (
        <div className="card p-6 mb-6">
          <h3 className="text-sm font-bold text-ink-700 mb-5">Tiempo Promedio vs Meta (minutos)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf0" vertical={false} />
              <XAxis dataKey="name" fontSize={11} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e8ecf0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
              <Bar dataKey="promedio" name="Promedio" radius={[6, 6, 0, 0]}>
                {chartData.map((d, idx) => <Cell key={idx} fill={d.meta > 0 && d.promedio > d.meta ? '#ef4444' : '#22c55e'} />)}
              </Bar>
              <Bar dataKey="meta" name="Meta" fill="#3b82f630" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-ink-700">Registros de Tiempos</h3>
        <button onClick={() => setShowModal(true)} className="btn-primary"><Plus size={16} /> Registrar tiempo</button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Clock} title="Sin registros" description="Registra la duración de tus procesos para identificar cuellos de botella" actionLabel="Registrar" onAction={() => setShowModal(true)} />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header">Fecha</th>
                <th className="table-header">Proceso</th>
                <th className="table-header">Responsable</th>
                <th className="table-header text-right">Duración</th>
                <th className="table-header text-right">Meta</th>
                <th className="table-header">Estado</th>
                <th className="table-header w-12"></th>
              </tr>
            </thead>
            <tbody>
              {[...items].reverse().map(i => {
                const ok = !i.metaMin || i.duracionMin <= i.metaMin
                return (
                  <tr key={i.id} className="hover:bg-surface-50/50 transition-colors">
                    <td className="table-cell font-mono text-xs tabular-nums">{fmt.dateShort(i.fecha)}</td>
                    <td className="table-cell font-medium text-ink-800">{i.proceso}</td>
                    <td className="table-cell text-ink-500">{i.responsable || '—'}</td>
                    <td className="table-cell text-right font-mono font-bold tabular-nums">{i.duracionMin} min</td>
                    <td className="table-cell text-right font-mono text-ink-400 tabular-nums">{i.metaMin ? `${i.metaMin} min` : '—'}</td>
                    <td className="table-cell"><span className={ok ? 'badge-green' : 'badge-red'}>{ok ? 'OK' : 'Lento'}</span></td>
                    <td className="table-cell"><button onClick={() => remove(i.id)} className="p-2 rounded-xl hover:bg-red-50 text-ink-300 hover:text-red-500 transition-all"><Trash2 size={14} /></button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Registrar Tiempo" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Proceso</label>
              <input value={form.proceso} onChange={e => setForm({ ...form, proceso: e.target.value })} className="input-field" placeholder="Ej: Despacho de pedido" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Fecha</label>
              <input type="date" value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Duración (min)</label>
              <input type="number" value={form.duracionMin} onChange={e => setForm({ ...form, duracionMin: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Meta (min)</label>
              <input type="number" value={form.metaMin} onChange={e => setForm({ ...form, metaMin: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Responsable</label>
              <input value={form.responsable} onChange={e => setForm({ ...form, responsable: e.target.value })} className="input-field" />
            </div>
          </div>
          <button onClick={handleSubmit} className="btn-primary w-full">Registrar</button>
        </div>
      </Modal>
    </div>
  )
}
