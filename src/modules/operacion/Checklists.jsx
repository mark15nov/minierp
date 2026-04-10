import { useState } from 'react'
import { Plus, Trash2, CheckSquare, Square, ClipboardCheck, RotateCcw } from 'lucide-react'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'

const store = createStore('checklists')
const emptyForm = { nombre: '', proceso: '', items: [{ texto: '', completado: false }] }

export default function Checklists() {
  const { items, create, update, remove } = useStore(store)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)

  const handleSubmit = () => {
    if (!form.nombre) return
    const data = { ...form, items: form.items.filter(i => i.texto.trim()) }
    if (editId) update(editId, data)
    else create(data)
    setForm(emptyForm); setEditId(null); setShowModal(false)
  }

  const handleEdit = (item) => {
    setForm({ nombre: item.nombre, proceso: item.proceso || '', items: item.items?.length ? item.items : [{ texto: '', completado: false }] })
    setEditId(item.id); setShowModal(true)
  }

  const toggleItem = (checklistId, itemIdx) => {
    const cl = items.find(i => i.id === checklistId)
    if (!cl) return
    const newItems = [...cl.items]
    newItems[itemIdx] = { ...newItems[itemIdx], completado: !newItems[itemIdx].completado }
    update(checklistId, { items: newItems })
  }

  const resetChecklist = (id) => {
    const cl = items.find(i => i.id === id)
    if (!cl) return
    update(id, { items: cl.items.map(i => ({ ...i, completado: false })) })
  }

  return (
    <div>
      <div className="flex items-center justify-end mb-4">
        <button onClick={() => { setForm(emptyForm); setEditId(null); setShowModal(true) }} className="btn-primary"><Plus size={16} /> Nuevo checklist</button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="Sin checklists" description="Crea checklists para validar cumplimiento de tareas operativas" actionLabel="Crear checklist" onAction={() => setShowModal(true)} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {items.map(cl => {
            const total = cl.items?.length || 0
            const done = cl.items?.filter(i => i.completado).length || 0
            const pct = total > 0 ? done / total : 0
            const isComplete = pct === 1
            return (
              <div key={cl.id} className={`card p-5 transition-all duration-200 ${isComplete ? 'ring-1 ring-emerald-200 bg-emerald-50/20' : ''}`}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-ink-800">{cl.nombre}</h3>
                    {cl.proceso && <span className="badge-blue mt-1">{cl.proceso}</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => resetChecklist(cl.id)} className="btn-ghost text-xs gap-1"><RotateCcw size={12} /> Reset</button>
                    <button onClick={() => handleEdit(cl)} className="p-2 rounded-xl hover:bg-surface-100 text-ink-300 transition-colors"><Plus size={14} /></button>
                    <button onClick={() => remove(cl.id)} className="p-2 rounded-xl hover:bg-red-50 text-ink-300 hover:text-red-500 transition-all"><Trash2 size={14} /></button>
                  </div>
                </div>
                {/* Progress */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="progress-bar flex-1">
                    <div className={`${isComplete ? 'bg-emerald-500' : 'bg-profit-500'}`} style={{ width: `${pct * 100}%` }} />
                  </div>
                  <span className="text-xs font-mono font-bold text-ink-600 tabular-nums">{done}/{total}</span>
                </div>
                {/* Items */}
                <div className="space-y-0.5">
                  {cl.items?.map((item, idx) => (
                    <button key={idx} onClick={() => toggleItem(cl.id, idx)} className="w-full flex items-center gap-2.5 py-2 px-2 rounded-xl hover:bg-surface-50 transition-colors text-left group">
                      {item.completado
                        ? <CheckSquare size={16} className="text-profit-500 flex-shrink-0" />
                        : <Square size={16} className="text-ink-300 flex-shrink-0 group-hover:text-ink-400" />
                      }
                      <span className={`text-sm ${item.completado ? 'text-ink-400 line-through' : 'text-ink-700'}`}>{item.texto}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editId ? 'Editar Checklist' : 'Nuevo Checklist'} size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Nombre</label>
            <input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="input-field" placeholder="Ej: Checklist apertura de tienda" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Proceso asociado</label>
            <input value={form.proceso} onChange={e => setForm({ ...form, proceso: e.target.value })} className="input-field" placeholder="Opcional" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Items del checklist</label>
            <div className="space-y-2">
              {form.items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input value={item.texto} onChange={e => {
                    const newItems = [...form.items]; newItems[idx] = { ...newItems[idx], texto: e.target.value }; setForm({ ...form, items: newItems })
                  }} className="input-field" placeholder={`Item ${idx + 1}`} />
                  {form.items.length > 1 && <button onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })} className="p-1.5 text-ink-300 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>}
                </div>
              ))}
              <button onClick={() => setForm({ ...form, items: [...form.items, { texto: '', completado: false }] })} className="btn-ghost text-xs"><Plus size={14} /> Agregar item</button>
            </div>
          </div>
          <button onClick={handleSubmit} className="btn-primary w-full">{editId ? 'Guardar' : 'Crear'}</button>
        </div>
      </Modal>
    </div>
  )
}
