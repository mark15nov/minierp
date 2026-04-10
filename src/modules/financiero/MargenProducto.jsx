import { useState, useMemo } from 'react'
import { Plus, Trash2, AlertTriangle, Package } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt } from '../../utils/helpers'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'

const store = createStore('margen_producto')
const emptyForm = { nombre: '', precioVenta: '', costoUnitario: '', volumenMensual: '' }

export default function MargenProducto() {
  const { items, create, update, remove } = useStore(store)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)

  const enriched = useMemo(() => {
    return items.map(p => {
      const margenUnit = p.precioVenta - p.costoUnitario
      const margenPct = p.precioVenta > 0 ? margenUnit / p.precioVenta : 0
      const utilidadTotal = margenUnit * p.volumenMensual
      return { ...p, margenUnit, margenPct, utilidadTotal }
    }).sort((a, b) => b.utilidadTotal - a.utilidadTotal)
  }, [items])

  const negativos = enriched.filter(p => p.margenUnit < 0)

  const chartData = enriched.slice(0, 10).map(p => ({
    name: p.nombre.length > 15 ? p.nombre.slice(0, 15) + '...' : p.nombre,
    margen: p.margenPct * 100,
    utilidad: p.utilidadTotal,
  }))

  const handleSubmit = () => {
    const data = { nombre: form.nombre, precioVenta: Number(form.precioVenta), costoUnitario: Number(form.costoUnitario), volumenMensual: Number(form.volumenMensual) }
    if (!data.nombre || !data.precioVenta) return
    if (editId) update(editId, data)
    else create(data)
    setForm(emptyForm); setEditId(null); setShowModal(false)
  }

  const handleEdit = (item) => {
    setForm({ nombre: item.nombre, precioVenta: String(item.precioVenta), costoUnitario: String(item.costoUnitario), volumenMensual: String(item.volumenMensual) })
    setEditId(item.id); setShowModal(true)
  }

  return (
    <div>
      {negativos.length > 0 && (
        <div className="alert-critical mb-6">
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-red-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-red-800">Margen negativo en {negativos.length} producto(s)</p>
            <p className="text-xs text-red-600 mt-0.5">{negativos.map(n => n.nombre).join(', ')}</p>
          </div>
        </div>
      )}

      {chartData.length > 0 && (
        <div className="card p-6 mb-6">
          <h3 className="text-sm font-bold text-ink-700 mb-5">Margen por Producto (%)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} layout="vertical" barSize={20}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf0" horizontal={false} />
              <XAxis type="number" fontSize={12} tick={{ fill: '#64748b' }} unit="%" axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" fontSize={11} tick={{ fill: '#64748b' }} width={120} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => `${v.toFixed(1)}%`} contentStyle={{ borderRadius: 12, border: '1px solid #e8ecf0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
              <Bar dataKey="margen" radius={[0, 6, 6, 0]}>
                {chartData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.margen < 0 ? '#ef4444' : entry.margen < 20 ? '#f59e0b' : '#22c55e'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-ink-700">Productos / Servicios</h3>
        <button onClick={() => { setForm(emptyForm); setEditId(null); setShowModal(true) }} className="btn-primary"><Plus size={16} /> Agregar</button>
      </div>

      {enriched.length === 0 ? (
        <EmptyState icon={Package} title="Sin productos" description="Agrega tus productos o servicios para analizar sus márgenes" actionLabel="Agregar producto" onAction={() => setShowModal(true)} />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header">Producto</th>
                <th className="table-header text-right">Precio</th>
                <th className="table-header text-right">Costo</th>
                <th className="table-header text-right">Margen %</th>
                <th className="table-header text-right">Vol/Mes</th>
                <th className="table-header text-right">Utilidad Mensual</th>
                <th className="table-header w-12"></th>
              </tr>
            </thead>
            <tbody>
              {enriched.map(p => (
                <tr key={p.id} className="hover:bg-surface-50/50 cursor-pointer transition-colors" onClick={() => handleEdit(p)}>
                  <td className="table-cell font-medium text-ink-800">{p.nombre}</td>
                  <td className="table-cell text-right font-mono tabular-nums">{fmt.currency(p.precioVenta)}</td>
                  <td className="table-cell text-right font-mono tabular-nums">{fmt.currency(p.costoUnitario)}</td>
                  <td className="table-cell text-right">
                    <span className={`font-bold ${p.margenPct < 0 ? 'text-red-600' : p.margenPct < 0.2 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {fmt.percent(p.margenPct)}
                    </span>
                  </td>
                  <td className="table-cell text-right font-mono tabular-nums">{fmt.number(p.volumenMensual)}</td>
                  <td className={`table-cell text-right font-mono font-bold tabular-nums ${p.utilidadTotal >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt.currency(p.utilidadTotal)}</td>
                  <td className="table-cell"><button onClick={e => { e.stopPropagation(); remove(p.id) }} className="p-2 rounded-xl hover:bg-red-50 text-ink-300 hover:text-red-500 transition-all"><Trash2 size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editId ? 'Editar Producto' : 'Nuevo Producto'} size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Nombre del producto/servicio</label>
            <input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="input-field" placeholder="Ej: Consultoría estratégica" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Precio de venta</label>
              <input type="number" value={form.precioVenta} onChange={e => setForm({ ...form, precioVenta: e.target.value })} className="input-field" placeholder="0" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Costo unitario</label>
              <input type="number" value={form.costoUnitario} onChange={e => setForm({ ...form, costoUnitario: e.target.value })} className="input-field" placeholder="0" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Volumen/mes</label>
              <input type="number" value={form.volumenMensual} onChange={e => setForm({ ...form, volumenMensual: e.target.value })} className="input-field" placeholder="0" />
            </div>
          </div>
          <button onClick={handleSubmit} className="btn-primary w-full">{editId ? 'Guardar' : 'Agregar'}</button>
        </div>
      </Modal>
    </div>
  )
}
