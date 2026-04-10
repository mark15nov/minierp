import { useState } from 'react'
import { Plus, Trash2, GitBranch } from 'lucide-react'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'

const store = createStore('procesos_clave')
const emptyForm = { nombre: '', area: '', pasos: [''], responsable: '', frecuencia: '', notas: '' }

export default function ProcesosClave() {
  const { items, create, update, remove } = useStore(store)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)

  const handleSubmit = () => {
    if (!form.nombre) return
    const data = { ...form, pasos: form.pasos.filter(p => p.trim()) }
    if (editId) update(editId, data)
    else create(data)
    setForm(emptyForm); setEditId(null); setShowModal(false)
  }

  const handleEdit = (item) => {
    setForm({ nombre: item.nombre, area: item.area || '', pasos: item.pasos?.length ? item.pasos : [''], responsable: item.responsable || '', frecuencia: item.frecuencia || '', notas: item.notas || '' })
    setEditId(item.id); setShowModal(true)
  }

  const addPaso = () => setForm({ ...form, pasos: [...form.pasos, ''] })
  const updatePaso = (idx, val) => { const p = [...form.pasos]; p[idx] = val; setForm({ ...form, pasos: p }) }
  const removePaso = (idx) => setForm({ ...form, pasos: form.pasos.filter((_, i) => i !== idx) })

  return (
    <div>
      <div className="flex items-center justify-end mb-4">
        <button onClick={() => { setForm(emptyForm); setEditId(null); setShowModal(true) }} className="btn-primary"><Plus size={16} /> Nuevo proceso</button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={GitBranch} title="Sin procesos definidos" description="Documenta tus procesos clave para estandarizar la operación" actionLabel="Crear proceso" onAction={() => setShowModal(true)} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {items.map(proc => (
            <div key={proc.id} className="card card-hover p-5 cursor-pointer" onClick={() => handleEdit(proc)}>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-bold text-ink-800">{proc.nombre}</h3>
                  <div className="flex items-center gap-2 mt-1.5">
                    {proc.area && <span className="badge-blue">{proc.area}</span>}
                    {proc.frecuencia && <span className="badge-gray">{proc.frecuencia}</span>}
                    {proc.responsable && <span className="text-xs text-ink-400">{proc.responsable}</span>}
                  </div>
                </div>
                <button onClick={e => { e.stopPropagation(); remove(proc.id) }} className="p-2 rounded-xl hover:bg-red-50 text-ink-300 hover:text-red-500 transition-all"><Trash2 size={14} /></button>
              </div>
              {proc.pasos?.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {proc.pasos.map((paso, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-profit-100 text-profit-600 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5 ring-1 ring-profit-200">{idx + 1}</span>
                      <span className="text-xs text-ink-600 leading-relaxed">{paso}</span>
                    </div>
                  ))}
                </div>
              )}
              {proc.notas && <p className="text-xs text-ink-400 mt-3 italic">{proc.notas}</p>}
            </div>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editId ? 'Editar Proceso' : 'Nuevo Proceso'} size="lg">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Nombre del proceso</label>
            <input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="input-field" placeholder="Ej: Proceso de facturación" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Área</label>
              <input value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} className="input-field" placeholder="Ej: Finanzas" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Responsable</label>
              <input value={form.responsable} onChange={e => setForm({ ...form, responsable: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Frecuencia</label>
              <input value={form.frecuencia} onChange={e => setForm({ ...form, frecuencia: e.target.value })} className="input-field" placeholder="Diario, semanal..." />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Pasos del proceso</label>
            <div className="space-y-2">
              {form.pasos.map((paso, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-profit-100 text-profit-600 text-xs font-bold flex items-center justify-center flex-shrink-0 ring-1 ring-profit-200">{idx + 1}</span>
                  <input value={paso} onChange={e => updatePaso(idx, e.target.value)} className="input-field" placeholder={`Paso ${idx + 1}`} />
                  {form.pasos.length > 1 && <button onClick={() => removePaso(idx)} className="p-1.5 text-ink-300 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>}
                </div>
              ))}
              <button onClick={addPaso} className="btn-ghost text-xs"><Plus size={14} /> Agregar paso</button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Notas / Sugerencias de mejora</label>
            <textarea value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} className="input-field min-h-[60px]" />
          </div>
          <button onClick={handleSubmit} className="btn-primary w-full">{editId ? 'Guardar' : 'Crear proceso'}</button>
        </div>
      </Modal>
    </div>
  )
}
