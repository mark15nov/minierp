import { useState, useMemo } from 'react'
import { Plus, MessageSquare, Calendar, Bell, ChevronDown, ChevronUp } from 'lucide-react'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt, sortByDate } from '../../utils/helpers'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'

const pipelineStore = createStore('pipeline_ventas')
const interaccionesStore = createStore('seguimiento_interacciones')

const emptyForm = { oportunidadId: '', tipo: 'llamada', nota: '', proximoPaso: '', fechaProximoPaso: '' }
const TIPOS = ['llamada', 'email', 'reunión', 'whatsapp', 'otro']

export default function SeguimientoOportunidades() {
  const pipeline = useStore(pipelineStore)
  const interacciones = useStore(interaccionesStore)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [expanded, setExpanded] = useState({})

  const hoy = new Date().toISOString().split('T')[0]

  const proximos = useMemo(() => {
    return interacciones.items
      .filter(i => i.fechaProximoPaso && i.fechaProximoPaso >= hoy && !i.completado)
      .sort((a, b) => a.fechaProximoPaso.localeCompare(b.fechaProximoPaso))
  }, [interacciones.items, hoy])

  const vencidos = useMemo(() => {
    return interacciones.items
      .filter(i => i.fechaProximoPaso && i.fechaProximoPaso < hoy && !i.completado)
  }, [interacciones.items, hoy])

  const handleSubmit = () => {
    if (!form.oportunidadId || !form.nota) return
    interacciones.create(form)
    setForm(emptyForm)
    setShowModal(false)
  }

  const toggle = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }))
  const getOpp = (id) => pipeline.items.find(p => p.id === id)

  return (
    <div>
      {vencidos.length > 0 && (
        <div className="alert-critical mb-4">
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
            <Bell size={18} className="text-red-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-red-800">{vencidos.length} seguimiento(s) vencido(s)</p>
            <div className="mt-2 space-y-1.5">
              {vencidos.slice(0, 3).map(v => {
                const opp = getOpp(v.oportunidadId)
                return (
                  <div key={v.id} className="text-xs text-red-600 flex items-center justify-between">
                    <span>{opp?.empresa || 'Oportunidad'}: {v.proximoPaso}</span>
                    <button onClick={() => interacciones.update(v.id, { completado: true })} className="text-[10px] px-2.5 py-1 rounded-lg bg-red-200/60 hover:bg-red-300/60 font-medium transition-colors">Marcar hecho</button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {proximos.length > 0 && (
        <div className="alert-info mb-6">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
            <Calendar size={18} className="text-blue-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-blue-800">Próximos seguimientos</p>
            <div className="mt-2 space-y-1.5">
              {proximos.slice(0, 5).map(p => {
                const opp = getOpp(p.oportunidadId)
                return (
                  <div key={p.id} className="text-xs text-blue-700 flex items-center justify-between">
                    <span><strong>{fmt.dateShort(p.fechaProximoPaso)}</strong> — {opp?.empresa}: {p.proximoPaso}</span>
                    <button onClick={() => interacciones.update(p.id, { completado: true })} className="text-[10px] px-2.5 py-1 rounded-lg bg-blue-200/60 hover:bg-blue-300/60 font-medium transition-colors">Hecho</button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-ink-700">Historial por Oportunidad</h3>
        <button onClick={() => setShowModal(true)} className="btn-primary"><Plus size={16} /> Registrar interacción</button>
      </div>

      {pipeline.items.length === 0 ? (
        <EmptyState icon={MessageSquare} title="Sin oportunidades" description="Crea oportunidades en el Pipeline para darles seguimiento aquí" />
      ) : (
        <div className="space-y-3">
          {pipeline.items.map(opp => {
            const ints = sortByDate(interacciones.items.filter(i => i.oportunidadId === opp.id), 'createdAt')
            const isOpen = expanded[opp.id]
            return (
              <div key={opp.id} className="card overflow-hidden">
                <button onClick={() => toggle(opp.id)} className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-surface-50/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-ink-800">{opp.empresa}</span>
                    <span className="badge-blue">{opp.etapa}</span>
                    <span className="text-xs text-ink-400 tabular-nums">{ints.length} interacciones</span>
                  </div>
                  {isOpen ? <ChevronUp size={16} className="text-ink-400" /> : <ChevronDown size={16} className="text-ink-400" />}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 border-t border-surface-100">
                    {ints.length === 0 ? (
                      <p className="text-xs text-ink-400 py-4">Sin interacciones registradas</p>
                    ) : (
                      <div className="mt-3 space-y-3">
                        {ints.map(inter => (
                          <div key={inter.id} className="flex gap-3">
                            <div className="w-8 h-8 rounded-xl bg-surface-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                              <MessageSquare size={14} className="text-ink-400" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="badge-gray">{inter.tipo}</span>
                                <span className="text-[10px] text-ink-400">{fmt.date(inter.createdAt)}</span>
                              </div>
                              <p className="text-sm text-ink-700 mt-1">{inter.nota}</p>
                              {inter.proximoPaso && (
                                <p className="text-xs text-blue-600 mt-1.5 flex items-center gap-1">
                                  <Calendar size={12} /> Próximo: {inter.proximoPaso} ({fmt.dateShort(inter.fechaProximoPaso)})
                                  {inter.completado && <span className="badge-green ml-1">Hecho</span>}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Registrar Interacción" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Oportunidad</label>
            <select value={form.oportunidadId} onChange={e => setForm({ ...form, oportunidadId: e.target.value })} className="select-field">
              <option value="">Seleccionar...</option>
              {pipeline.items.map(o => <option key={o.id} value={o.id}>{o.empresa}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Tipo</label>
            <div className="flex gap-2">
              {TIPOS.map(t => (
                <button key={t} onClick={() => setForm({ ...form, tipo: t })}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border-2 transition-all duration-200 ${
                    form.tipo === t ? 'border-profit-400 bg-profit-50 text-profit-700' : 'border-surface-200 text-ink-500 hover:border-surface-300'
                  }`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Nota</label>
            <textarea value={form.nota} onChange={e => setForm({ ...form, nota: e.target.value })} className="input-field min-h-[80px]" placeholder="¿Qué se habló? ¿Qué se acordó?" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Próximo paso</label>
              <input value={form.proximoPaso} onChange={e => setForm({ ...form, proximoPaso: e.target.value })} className="input-field" placeholder="Ej: Enviar propuesta" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Fecha</label>
              <input type="date" value={form.fechaProximoPaso} onChange={e => setForm({ ...form, fechaProximoPaso: e.target.value })} className="input-field" />
            </div>
          </div>
          <button onClick={handleSubmit} className="btn-primary w-full">Registrar</button>
        </div>
      </Modal>
    </div>
  )
}
