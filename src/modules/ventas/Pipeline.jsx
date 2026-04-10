import { useState, useMemo } from 'react'
import { Plus, Trash2, Clock, DollarSign, AlertTriangle } from 'lucide-react'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt, daysBetween, sumBy } from '../../utils/helpers'
import Modal from '../../components/Modal'
import StatCard from '../../components/StatCard'

const store = createStore('pipeline_ventas')

const ETAPAS = ['Prospecto', 'Contacto', 'Propuesta', 'Negociación', 'Cierre']
const ETAPA_COLORS = {
  Prospecto: 'from-slate-50 to-slate-100/50 border-slate-200/60',
  Contacto: 'from-blue-50 to-blue-100/50 border-blue-200/60',
  Propuesta: 'from-purple-50 to-purple-100/50 border-purple-200/60',
  Negociación: 'from-amber-50 to-amber-100/50 border-amber-200/60',
  Cierre: 'from-emerald-50 to-emerald-100/50 border-emerald-200/60',
}
const ETAPA_DOT = { Prospecto: 'bg-slate-400', Contacto: 'bg-blue-400', Propuesta: 'bg-purple-400', Negociación: 'bg-amber-400', Cierre: 'bg-emerald-400' }

const emptyForm = { empresa: '', contacto: '', monto: '', etapa: 'Prospecto', notas: '', fechaCreacion: new Date().toISOString().split('T')[0] }

export default function Pipeline() {
  const { items, create, update, remove } = useStore(store)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)
  const [diasAlerta, setDiasAlerta] = useState(7)

  const stats = useMemo(() => {
    const total = sumBy(items, 'monto')
    const hoy = new Date().toISOString().split('T')[0]
    const estancadas = items.filter(i => i.etapa !== 'Cierre' && daysBetween(i.updatedAt || i.createdAt, hoy) > diasAlerta)
    return { total, count: items.length, estancadas }
  }, [items, diasAlerta])

  const byEtapa = useMemo(() => {
    const map = {}
    ETAPAS.forEach(e => { map[e] = items.filter(i => i.etapa === e) })
    return map
  }, [items])

  const handleSubmit = () => {
    const data = { ...form, monto: Number(form.monto) }
    if (!data.empresa) return
    if (editId) update(editId, data)
    else create(data)
    setForm(emptyForm); setEditId(null); setShowModal(false)
  }

  const handleEdit = (item) => {
    setForm({ empresa: item.empresa, contacto: item.contacto || '', monto: String(item.monto || ''), etapa: item.etapa, notas: item.notas || '', fechaCreacion: item.fechaCreacion || '' })
    setEditId(item.id); setShowModal(true)
  }

  const moveToStage = (id, etapa) => update(id, { etapa })

  return (
    <div>
      {stats.estancadas.length > 0 && (
        <div className="alert-warning mb-6">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-800">{stats.estancadas.length} oportunidades estancadas</p>
            <p className="text-xs text-amber-600 mt-0.5">&gt;{diasAlerta} días sin movimiento</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Pipeline Total" value={fmt.currency(stats.total)} icon={DollarSign} color="profit" />
        <StatCard label="Oportunidades" value={stats.count} icon={Clock} color="blue" />
        <div className="card card-hover p-5">
          <span className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">Alerta estancamiento</span>
          <div className="flex items-center gap-3 mt-3">
            <input type="range" min="3" max="30" value={diasAlerta} onChange={e => setDiasAlerta(Number(e.target.value))} className="flex-1" />
            <span className="text-xl font-extrabold text-ink-900 tabular-nums">{diasAlerta}d</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-ink-700">Pipeline por Etapa</h3>
        <button onClick={() => { setForm(emptyForm); setEditId(null); setShowModal(true) }} className="btn-primary"><Plus size={16} /> Nueva oportunidad</button>
      </div>

      <div className="grid grid-cols-5 gap-3 overflow-x-auto pb-4">
        {ETAPAS.map(etapa => (
          <div key={etapa} className="min-w-[220px]">
            <div className="flex items-center justify-between mb-2.5 px-1">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${ETAPA_DOT[etapa]}`} />
                <span className="text-xs font-bold text-ink-600 uppercase tracking-wider">{etapa}</span>
              </div>
              <span className="text-xs font-mono text-ink-400 tabular-nums">{byEtapa[etapa].length}</span>
            </div>
            <div className={`kanban-column bg-gradient-to-b ${ETAPA_COLORS[etapa]}`}>
              {byEtapa[etapa].map(item => {
                const hoy = new Date().toISOString().split('T')[0]
                const dias = daysBetween(item.updatedAt || item.createdAt, hoy)
                const estancada = dias > diasAlerta && etapa !== 'Cierre'
                return (
                  <div key={item.id} onClick={() => handleEdit(item)}
                    className={`kanban-card ${estancada ? 'ring-1 ring-amber-300' : ''}`}>
                    <div className="flex items-start justify-between">
                      <h4 className="text-sm font-bold text-ink-800 leading-tight">{item.empresa}</h4>
                      {estancada && <AlertTriangle size={13} className="text-amber-500 flex-shrink-0 mt-0.5" />}
                    </div>
                    {item.contacto && <p className="text-xs text-ink-400 mt-0.5">{item.contacto}</p>}
                    <div className="flex items-center justify-between mt-2.5">
                      <span className="text-xs font-mono font-bold text-profit-600 tabular-nums">{fmt.currency(item.monto)}</span>
                      <span className={`text-[10px] font-semibold tabular-nums ${estancada ? 'text-amber-600' : 'text-ink-400'}`}>{dias}d</span>
                    </div>
                    <div className="flex gap-1 mt-2.5 pt-2 border-t border-surface-100">
                      {ETAPAS.filter(e => e !== etapa).map(e => (
                        <button key={e} onClick={ev => { ev.stopPropagation(); moveToStage(item.id, e) }}
                          className="text-[9px] px-1.5 py-0.5 rounded-md bg-surface-50 text-ink-500
                            hover:bg-profit-50 hover:text-profit-600 transition-colors truncate font-medium">
                          {e.slice(0, 4)}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editId ? 'Editar Oportunidad' : 'Nueva Oportunidad'} size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Empresa / Prospecto</label>
            <input value={form.empresa} onChange={e => setForm({ ...form, empresa: e.target.value })} className="input-field" placeholder="Nombre de la empresa" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Contacto</label>
              <input value={form.contacto} onChange={e => setForm({ ...form, contacto: e.target.value })} className="input-field" placeholder="Nombre del contacto" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Monto estimado</label>
              <input type="number" value={form.monto} onChange={e => setForm({ ...form, monto: e.target.value })} className="input-field" placeholder="0" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Etapa</label>
            <select value={form.etapa} onChange={e => setForm({ ...form, etapa: e.target.value })} className="select-field">
              {ETAPAS.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Notas</label>
            <textarea value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} className="input-field min-h-[80px]" placeholder="Notas sobre esta oportunidad..." />
          </div>
          <div className="flex gap-3">
            <button onClick={handleSubmit} className="btn-primary flex-1">{editId ? 'Guardar' : 'Crear'}</button>
            {editId && <button onClick={() => { remove(editId); setShowModal(false) }} className="btn-danger">Eliminar</button>}
          </div>
        </div>
      </Modal>
    </div>
  )
}
