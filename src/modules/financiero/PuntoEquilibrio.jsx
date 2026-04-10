import { useState, useMemo } from 'react'
import { Plus, Trash2, Target } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt } from '../../utils/helpers'
import Modal from '../../components/Modal'
import StatCard from '../../components/StatCard'
import EmptyState from '../../components/EmptyState'

const store = createStore('punto_equilibrio')
const emptyForm = { concepto: '', montoMensual: '' }

export default function PuntoEquilibrio() {
  const { items, create, remove } = useStore(store)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [margenContribucion, setMargenContribucion] = useState(() => {
    const saved = localStorage.getItem('p120_erp_margen_contribucion')
    return saved ? Number(saved) : 40
  })

  const costosFijos = useMemo(() => items.reduce((s, i) => s + (Number(i.montoMensual) || 0), 0), [items])

  const peq = useMemo(() => {
    const mc = margenContribucion / 100
    if (mc <= 0) return { ventasMinimas: 0, chartData: [] }
    const ventasMinimas = costosFijos / mc

    const chartData = []
    const max = ventasMinimas * 2 || 100000
    for (let v = 0; v <= max; v += max / 20) {
      chartData.push({ ventas: v, ingresos: v, costos: costosFijos + v * (1 - mc) })
    }
    return { ventasMinimas, chartData }
  }, [costosFijos, margenContribucion])

  const handleSubmit = () => {
    const data = { concepto: form.concepto, montoMensual: Number(form.montoMensual) }
    if (!data.concepto || !data.montoMensual) return
    create(data)
    setForm(emptyForm)
  }

  const saveMargen = (val) => {
    setMargenContribucion(val)
    localStorage.setItem('p120_erp_margen_contribucion', String(val))
  }

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Costos Fijos Mensuales" value={fmt.currency(costosFijos)} icon={Target} color="red" />
        <div className="card card-hover p-5">
          <span className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">Margen de Contribución</span>
          <div className="flex items-center gap-3 mt-3">
            <input type="range" min="1" max="90" value={margenContribucion} onChange={e => saveMargen(Number(e.target.value))} className="flex-1" />
            <span className="text-xl font-extrabold text-ink-900 w-16 text-right tabular-nums">{margenContribucion}%</span>
          </div>
        </div>
        <StatCard label="Ventas Mínimas/Mes" value={fmt.currency(peq.ventasMinimas)} icon={Target} color="profit" subtitle="Para cubrir costos fijos" />
      </div>

      {peq.chartData.length > 0 && (
        <div className="card p-6 mb-6">
          <h3 className="text-sm font-bold text-ink-700 mb-5">Gráfica de Punto de Equilibrio</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={peq.chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf0" vertical={false} />
              <XAxis dataKey="ventas" fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
              <YAxis fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={v => fmt.currency(v)} contentStyle={{ borderRadius: 12, border: '1px solid #e8ecf0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
              <Area type="monotone" dataKey="ingresos" stroke="#22c55e" fill="#22c55e" fillOpacity={0.08} strokeWidth={2.5} name="Ingresos" />
              <Area type="monotone" dataKey="costos" stroke="#ef4444" fill="#ef4444" fillOpacity={0.08} strokeWidth={2.5} name="Costos Totales" />
              <ReferenceLine x={peq.ventasMinimas} stroke="#3b82f6" strokeDasharray="5 5" label={{ value: 'P.E.', position: 'top', fill: '#3b82f6', fontSize: 12, fontWeight: 700 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-ink-700">Costos Fijos Mensuales</h3>
        <button onClick={() => setShowModal(true)} className="btn-primary"><Plus size={16} /> Agregar costo fijo</button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Target} title="Sin costos fijos" description="Agrega tus costos fijos mensuales para calcular tu punto de equilibrio" actionLabel="Agregar" onAction={() => setShowModal(true)} />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead><tr><th className="table-header">Concepto</th><th className="table-header text-right">Monto Mensual</th><th className="table-header w-12"></th></tr></thead>
            <tbody>
              {items.map(i => (
                <tr key={i.id} className="hover:bg-surface-50/50 transition-colors">
                  <td className="table-cell font-medium text-ink-800">{i.concepto}</td>
                  <td className="table-cell text-right font-mono font-bold tabular-nums">{fmt.currency(i.montoMensual)}</td>
                  <td className="table-cell"><button onClick={() => remove(i.id)} className="p-2 rounded-xl hover:bg-red-50 text-ink-300 hover:text-red-500 transition-all"><Trash2 size={14} /></button></td>
                </tr>
              ))}
              <tr className="bg-surface-50 font-bold">
                <td className="table-cell">Total</td>
                <td className="table-cell text-right font-mono tabular-nums">{fmt.currency(costosFijos)}</td>
                <td className="table-cell"></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Nuevo Costo Fijo" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Concepto</label>
            <input value={form.concepto} onChange={e => setForm({ ...form, concepto: e.target.value })} className="input-field" placeholder="Ej: Renta de oficina" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Monto mensual</label>
            <input type="number" value={form.montoMensual} onChange={e => setForm({ ...form, montoMensual: e.target.value })} className="input-field" placeholder="0" />
          </div>
          <button onClick={handleSubmit} className="btn-primary w-full">Agregar</button>
        </div>
      </Modal>
    </div>
  )
}
