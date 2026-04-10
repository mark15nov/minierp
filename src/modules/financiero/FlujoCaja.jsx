import { useState, useMemo } from 'react'
import { Plus, Trash2, ArrowDownCircle, ArrowUpCircle, Wallet, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt, sumBy } from '../../utils/helpers'
import Modal from '../../components/Modal'
import StatCard from '../../components/StatCard'
import EmptyState from '../../components/EmptyState'

const store = createStore('flujo_caja')

const TIPOS = ['cobro', 'pago']
const CATEGORIAS_COBRO = ['Venta producto', 'Venta servicio', 'Cobro factura', 'Préstamo', 'Otro ingreso']
const CATEGORIAS_PAGO = ['Nómina', 'Renta', 'Proveedores', 'Servicios', 'Impuestos', 'Marketing', 'Otro gasto']

const emptyForm = { tipo: 'cobro', concepto: '', monto: '', categoria: '', fechaProgramada: '', estado: 'pendiente' }

export default function FlujoCaja() {
  const { items, create, update, remove } = useStore(store)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)
  const [saldoInicial, setSaldoInicial] = useState(() => {
    const saved = localStorage.getItem('p120_erp_flujo_saldo_inicial')
    return saved ? Number(saved) : 0
  })
  const [editSaldo, setEditSaldo] = useState(false)
  const [tempSaldo, setTempSaldo] = useState(saldoInicial)

  const stats = useMemo(() => {
    const cobros = items.filter(i => i.tipo === 'cobro')
    const pagos = items.filter(i => i.tipo === 'pago')
    const totalCobros = sumBy(cobros, 'monto')
    const totalPagos = sumBy(pagos, 'monto')
    const saldoProyectado = saldoInicial + totalCobros - totalPagos

    const hoy = new Date()
    const en2Semanas = new Date(hoy.getTime() + 14 * 86400000)
    const cobrosPendientes = cobros.filter(i => i.estado === 'pendiente' && new Date(i.fechaProgramada) <= en2Semanas)
    const pagosPendientes = pagos.filter(i => i.estado === 'pendiente' && new Date(i.fechaProgramada) <= en2Semanas)
    const cobrosPend = sumBy(cobrosPendientes, 'monto')
    const pagosPend = sumBy(pagosPendientes, 'monto')
    const saldo2Sem = saldoInicial + sumBy(cobros.filter(i => i.estado === 'completado'), 'monto') - sumBy(pagos.filter(i => i.estado === 'completado'), 'monto') + cobrosPend - pagosPend
    const alertaFaltante = saldo2Sem < 0

    return { totalCobros, totalPagos, saldoProyectado, saldo2Sem, alertaFaltante, cobrosPend, pagosPend }
  }, [items, saldoInicial])

  const handleSubmit = () => {
    const data = { ...form, monto: Number(form.monto) }
    if (!data.concepto || !data.monto || !data.fechaProgramada) return
    if (editId) update(editId, data)
    else create(data)
    setForm(emptyForm)
    setEditId(null)
    setShowModal(false)
  }

  const handleEdit = (item) => {
    setForm({ tipo: item.tipo, concepto: item.concepto, monto: String(item.monto), categoria: item.categoria, fechaProgramada: item.fechaProgramada, estado: item.estado })
    setEditId(item.id)
    setShowModal(true)
  }

  const saveSaldo = () => {
    setSaldoInicial(Number(tempSaldo))
    localStorage.setItem('p120_erp_flujo_saldo_inicial', String(tempSaldo))
    setEditSaldo(false)
  }

  const sorted = [...items].sort((a, b) => new Date(a.fechaProgramada) - new Date(b.fechaProgramada))

  return (
    <div>
      {stats.alertaFaltante && (
        <div className="alert-critical mb-6">
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-red-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-red-800">Alerta: Faltante de caja proyectado</p>
            <p className="text-xs text-red-600 mt-0.5">En las próximas 2 semanas tu saldo proyectado será {fmt.currency(stats.saldo2Sem)}. Revisa tus cobros pendientes.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card card-hover p-5 cursor-pointer group" onClick={() => { setTempSaldo(saldoInicial); setEditSaldo(true) }}>
          <span className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">Saldo Inicial</span>
          <div className="text-2xl font-extrabold text-ink-900 mt-2">{fmt.currency(saldoInicial)}</div>
          <span className="text-xs text-profit-500 mt-1 font-medium group-hover:text-profit-600 transition-colors">Click para editar</span>
        </div>
        <StatCard label="Total Cobros" value={fmt.currency(stats.totalCobros)} icon={ArrowDownCircle} color="emerald" />
        <StatCard label="Total Pagos" value={fmt.currency(stats.totalPagos)} icon={ArrowUpCircle} color="red" />
        <StatCard label="Saldo Proyectado" value={fmt.currency(stats.saldoProyectado)} icon={Wallet} color={stats.saldoProyectado >= 0 ? 'profit' : 'red'} />
      </div>

      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-ink-700">Movimientos</h3>
        <button onClick={() => { setForm(emptyForm); setEditId(null); setShowModal(true) }} className="btn-primary">
          <Plus size={16} /> Agregar movimiento
        </button>
      </div>

      {sorted.length === 0 ? (
        <EmptyState icon={Wallet} title="Sin movimientos" description="Agrega cobros y pagos para proyectar tu flujo de caja semanal" actionLabel="Agregar movimiento" onAction={() => setShowModal(true)} />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header">Fecha</th>
                <th className="table-header">Tipo</th>
                <th className="table-header">Concepto</th>
                <th className="table-header">Categoría</th>
                <th className="table-header text-right">Monto</th>
                <th className="table-header">Estado</th>
                <th className="table-header w-12"></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(item => (
                <tr key={item.id} className="hover:bg-surface-50/50 cursor-pointer transition-colors" onClick={() => handleEdit(item)}>
                  <td className="table-cell font-mono text-xs tabular-nums">{fmt.dateShort(item.fechaProgramada)}</td>
                  <td className="table-cell">
                    <span className={`inline-flex items-center gap-1 ${item.tipo === 'cobro' ? 'badge-green' : 'badge-red'}`}>
                      {item.tipo === 'cobro' ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                      {item.tipo === 'cobro' ? 'Cobro' : 'Pago'}
                    </span>
                  </td>
                  <td className="table-cell font-medium text-ink-800">{item.concepto}</td>
                  <td className="table-cell text-ink-500">{item.categoria}</td>
                  <td className={`table-cell text-right font-mono font-bold tabular-nums ${item.tipo === 'cobro' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {item.tipo === 'cobro' ? '+' : '-'}{fmt.currency(item.monto)}
                  </td>
                  <td className="table-cell">
                    <button
                      onClick={e => { e.stopPropagation(); update(item.id, { estado: item.estado === 'completado' ? 'pendiente' : 'completado' }) }}
                      className={`${item.estado === 'completado' ? 'badge-green' : 'badge-yellow'} cursor-pointer hover:opacity-80 transition-opacity`}
                    >
                      {item.estado === 'completado' ? 'Completado' : 'Pendiente'}
                    </button>
                  </td>
                  <td className="table-cell">
                    <button onClick={e => { e.stopPropagation(); remove(item.id) }} className="p-2 rounded-xl hover:bg-red-50 text-ink-300 hover:text-red-500 transition-all">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={editSaldo} onClose={() => setEditSaldo(false)} title="Saldo Inicial" size="sm">
        <label className="block text-sm font-semibold text-ink-700 mb-2">Saldo actual en caja</label>
        <input type="number" value={tempSaldo} onChange={e => setTempSaldo(e.target.value)} className="input-field mb-5" />
        <button onClick={saveSaldo} className="btn-primary w-full">Guardar</button>
      </Modal>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editId ? 'Editar Movimiento' : 'Nuevo Movimiento'} size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {TIPOS.map(t => (
              <button key={t} onClick={() => setForm({ ...form, tipo: t, categoria: '' })}
                className={`py-3.5 rounded-xl text-sm font-bold border-2 transition-all duration-200 ${
                  form.tipo === t
                    ? (t === 'cobro' ? 'border-emerald-400 bg-emerald-50 text-emerald-700 shadow-glow-green' : 'border-red-400 bg-red-50 text-red-700 shadow-glow-red')
                    : 'border-surface-200 text-ink-500 hover:border-surface-300 hover:bg-surface-50'
                }`}>
                {t === 'cobro' ? '↓ Cobro (Ingreso)' : '↑ Pago (Egreso)'}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Concepto</label>
            <input value={form.concepto} onChange={e => setForm({ ...form, concepto: e.target.value })} className="input-field" placeholder="Ej: Pago factura #123" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Monto</label>
              <input type="number" value={form.monto} onChange={e => setForm({ ...form, monto: e.target.value })} className="input-field" placeholder="0" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Fecha</label>
              <input type="date" value={form.fechaProgramada} onChange={e => setForm({ ...form, fechaProgramada: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Categoría</label>
            <select value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })} className="select-field">
              <option value="">Seleccionar...</option>
              {(form.tipo === 'cobro' ? CATEGORIAS_COBRO : CATEGORIAS_PAGO).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <button onClick={handleSubmit} className="btn-primary w-full mt-2">{editId ? 'Guardar cambios' : 'Agregar movimiento'}</button>
        </div>
      </Modal>
    </div>
  )
}
