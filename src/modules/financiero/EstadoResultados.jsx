import { useState, useMemo } from 'react'
import { Plus, Trash2, FileText, TrendingDown, TrendingUp } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt, groupBy, sumBy } from '../../utils/helpers'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'

const store = createStore('estado_resultados')

const TIPOS = ['ingreso', 'costo_directo', 'gasto_operativo']
const TIPO_LABELS = { ingreso: 'Ingreso', costo_directo: 'Costo Directo', gasto_operativo: 'Gasto Operativo' }
const emptyForm = { tipo: 'ingreso', concepto: '', monto: '', periodo: '' }

function getPeriodoActual() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload) return null
  return (
    <div className="bg-white/95 backdrop-blur-sm p-3 rounded-xl border border-surface-200 shadow-elevated">
      <p className="text-xs font-bold text-ink-800 mb-1.5">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-xs text-ink-600"><span style={{ color: p.color }}>{p.name}:</span> {fmt.currency(p.value)}</p>
      ))}
    </div>
  )
}

export default function EstadoResultados() {
  const { items, create, remove } = useStore(store)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ ...emptyForm, periodo: getPeriodoActual() })

  const periodos = useMemo(() => {
    const grouped = groupBy(items, 'periodo')
    return Object.keys(grouped).sort().reverse().map(p => {
      const rows = grouped[p]
      const ingresos = sumBy(rows.filter(r => r.tipo === 'ingreso'), 'monto')
      const costos = sumBy(rows.filter(r => r.tipo === 'costo_directo'), 'monto')
      const gastos = sumBy(rows.filter(r => r.tipo === 'gasto_operativo'), 'monto')
      const utilidadBruta = ingresos - costos
      const utilidadOp = utilidadBruta - gastos
      const margenBruto = ingresos > 0 ? utilidadBruta / ingresos : 0
      const margenOp = ingresos > 0 ? utilidadOp / ingresos : 0
      return { periodo: p, ingresos, costos, gastos, utilidadBruta, utilidadOp, margenBruto, margenOp, rows }
    })
  }, [items])

  const chartData = useMemo(() => {
    return [...periodos].reverse().slice(-6).map(p => ({
      name: p.periodo,
      Ingresos: p.ingresos,
      Costos: p.costos,
      'Gastos Op.': p.gastos,
      'Utilidad Op.': p.utilidadOp,
    }))
  }, [periodos])

  const comparacion = useMemo(() => {
    if (periodos.length < 2) return null
    const actual = periodos[0]
    const anterior = periodos[1]
    const deltaUtilidad = actual.utilidadOp - anterior.utilidadOp
    const deltaPct = anterior.utilidadOp !== 0 ? deltaUtilidad / Math.abs(anterior.utilidadOp) : 0
    return { deltaUtilidad, deltaPct, actual, anterior }
  }, [periodos])

  const handleSubmit = () => {
    const data = { ...form, monto: Number(form.monto) }
    if (!data.concepto || !data.monto || !data.periodo) return
    create(data)
    setForm({ ...emptyForm, periodo: form.periodo })
  }

  return (
    <div>
      {comparacion && comparacion.deltaPct < -0.1 && (
        <div className="alert-warning mb-6">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
            <TrendingDown size={20} className="text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-800">Caída de utilidad operativa: {fmt.percent(comparacion.deltaPct)} ({fmt.currency(comparacion.deltaUtilidad)})</p>
            <p className="text-xs text-amber-600 mt-0.5">Comparado con el periodo {comparacion.anterior.periodo}</p>
          </div>
        </div>
      )}

      {chartData.length > 0 && (
        <div className="card p-6 mb-6">
          <h3 className="text-sm font-bold text-ink-700 mb-5">Tendencia de Resultados</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf0" vertical={false} />
              <XAxis dataKey="name" fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
              <Bar dataKey="Ingresos" fill="#22c55e" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Costos" fill="#ef4444" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Gastos Op." fill="#f59e0b" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Utilidad Op." fill="#3b82f6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-ink-700">Partidas por Periodo</h3>
        <button onClick={() => setShowModal(true)} className="btn-primary"><Plus size={16} /> Agregar partida</button>
      </div>

      {periodos.length === 0 ? (
        <EmptyState icon={FileText} title="Sin datos" description="Agrega ingresos, costos y gastos para ver tu estado de resultados" actionLabel="Agregar partida" onAction={() => setShowModal(true)} />
      ) : (
        periodos.map(p => (
          <div key={p.periodo} className="card mb-4 overflow-hidden">
            <div className="px-5 py-3.5 bg-surface-50 border-b border-surface-200 flex items-center justify-between">
              <span className="text-sm font-bold text-ink-800">{p.periodo}</span>
              <div className="flex items-center gap-4 text-xs">
                <span className="text-ink-500">Margen Bruto: <strong className={p.margenBruto >= 0.3 ? 'text-emerald-600' : 'text-red-600'}>{fmt.percent(p.margenBruto)}</strong></span>
                <span className="text-ink-500">Margen Op: <strong className={p.margenOp >= 0.15 ? 'text-emerald-600' : 'text-red-600'}>{fmt.percent(p.margenOp)}</strong></span>
              </div>
            </div>
            <table className="w-full">
              <tbody>
                {p.rows.map(r => (
                  <tr key={r.id} className="hover:bg-surface-50/50 transition-colors">
                    <td className="table-cell"><span className={r.tipo === 'ingreso' ? 'badge-green' : r.tipo === 'costo_directo' ? 'badge-red' : 'badge-yellow'}>{TIPO_LABELS[r.tipo]}</span></td>
                    <td className="table-cell font-medium text-ink-800">{r.concepto}</td>
                    <td className="table-cell text-right font-mono font-bold tabular-nums">{fmt.currency(r.monto)}</td>
                    <td className="table-cell w-12"><button onClick={() => remove(r.id)} className="p-2 rounded-xl hover:bg-red-50 text-ink-300 hover:text-red-500 transition-all"><Trash2 size={14} /></button></td>
                  </tr>
                ))}
                <tr className="bg-surface-50 font-semibold">
                  <td className="table-cell" colSpan={2}>Utilidad Bruta</td>
                  <td className={`table-cell text-right font-mono tabular-nums ${p.utilidadBruta >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt.currency(p.utilidadBruta)}</td>
                  <td className="table-cell"></td>
                </tr>
                <tr className="bg-profit-50/30 font-bold">
                  <td className="table-cell" colSpan={2}>Utilidad Operativa</td>
                  <td className={`table-cell text-right font-mono tabular-nums ${p.utilidadOp >= 0 ? 'text-profit-600' : 'text-red-600'}`}>{fmt.currency(p.utilidadOp)}</td>
                  <td className="table-cell"></td>
                </tr>
              </tbody>
            </table>
          </div>
        ))
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Nueva Partida" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {TIPOS.map(t => (
              <button key={t} onClick={() => setForm({ ...form, tipo: t })}
                className={`py-3 rounded-xl text-xs font-bold border-2 transition-all duration-200 ${
                  form.tipo === t ? 'border-profit-400 bg-profit-50 text-profit-700 shadow-glow-green' : 'border-surface-200 text-ink-500 hover:border-surface-300'
                }`}>
                {TIPO_LABELS[t]}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Periodo (YYYY-MM)</label>
            <input type="month" value={form.periodo} onChange={e => setForm({ ...form, periodo: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Concepto</label>
            <input value={form.concepto} onChange={e => setForm({ ...form, concepto: e.target.value })} className="input-field" placeholder="Ej: Ventas de producto X" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Monto</label>
            <input type="number" value={form.monto} onChange={e => setForm({ ...form, monto: e.target.value })} className="input-field" placeholder="0" />
          </div>
          <button onClick={handleSubmit} className="btn-primary w-full">Agregar</button>
        </div>
      </Modal>
    </div>
  )
}
