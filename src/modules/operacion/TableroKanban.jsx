import { useState, useMemo } from 'react'
import { Plus, Trash2, AlertTriangle, Clock, LayoutGrid } from 'lucide-react'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt } from '../../utils/helpers'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'

const store = createStore('kanban_tareas')

const COLUMNAS = ['Pendiente', 'En Proceso', 'Revisión', 'Completado']
const COL_COLORS = {
  Pendiente: 'from-slate-50 to-slate-100/50 border-slate-200/60',
  'En Proceso': 'from-blue-50 to-blue-100/50 border-blue-200/60',
  Revisión: 'from-purple-50 to-purple-100/50 border-purple-200/60',
  Completado: 'from-emerald-50 to-emerald-100/50 border-emerald-200/60',
}
const COL_DOT = { Pendiente: 'bg-slate-400', 'En Proceso': 'bg-blue-400', Revisión: 'bg-purple-400', Completado: 'bg-emerald-400' }
const PRIORIDADES = ['alta', 'media', 'baja']
const PRIO_COLORS = { alta: 'badge-red', media: 'badge-yellow', baja: 'badge-gray' }

const emptyForm = { titulo: '', descripcion: '', responsable: '', prioridad: 'media', columna: 'Pendiente', fechaLimite: '' }

export default function TableroKanban() {
  const { items, create, update, remove } = useStore(store)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)

  const hoy = new Date().toISOString().split('T')[0]
  const atrasadas = useMemo(() => items.filter(t => t.columna !== 'Completado' && t.fechaLimite && t.fechaLimite < hoy), [items, hoy])

  const byCol = useMemo(() => {
    const map = {}
    COLUMNAS.forEach(c => { map[c] = items.filter(i => i.columna === c) })
    return map
  }, [items])

  const handleSubmit = () => {
    if (!form.titulo) return
    if (editId) update(editId, form)
    else create(form)
    setForm(emptyForm); setEditId(null); setShowModal(false)
  }

  const handleEdit = (item) => {
    setForm({ titulo: item.titulo, descripcion: item.descripcion || '', responsable: item.responsable || '', prioridad: item.prioridad || 'media', columna: item.columna, fechaLimite: item.fechaLimite || '' })
    setEditId(item.id); setShowModal(true)
  }

  return (
    <div>
      {atrasadas.length > 0 && (
        <div className="alert-critical mb-6">
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-red-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-red-800">{atrasadas.length} tarea(s) atrasada(s)</p>
            <p className="text-xs text-red-600 mt-0.5">Pasaron su fecha límite</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end mb-4">
        <button onClick={() => { setForm(emptyForm); setEditId(null); setShowModal(true) }} className="btn-primary"><Plus size={16} /> Nueva tarea</button>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {COLUMNAS.map(col => (
          <div key={col}>
            <div className="flex items-center justify-between mb-2.5 px-1">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${COL_DOT[col]}`} />
                <span className="text-xs font-bold text-ink-600 uppercase tracking-wider">{col}</span>
              </div>
              <span className="text-xs font-mono text-ink-400 tabular-nums">{byCol[col].length}</span>
            </div>
            <div className={`kanban-column bg-gradient-to-b ${COL_COLORS[col]}`}>
              {byCol[col].map(task => {
                const vencida = task.fechaLimite && task.fechaLimite < hoy && col !== 'Completado'
                return (
                  <div key={task.id} onClick={() => handleEdit(task)}
                    className={`kanban-card ${vencida ? 'ring-1 ring-red-300' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-ink-800 leading-tight flex-1">{task.titulo}</h4>
                      <span className={PRIO_COLORS[task.prioridad] || 'badge-gray'}>{task.prioridad}</span>
                    </div>
                    {task.responsable && <p className="text-xs text-ink-400 mt-1.5">{task.responsable}</p>}
                    {task.fechaLimite && (
                      <p className={`text-xs mt-2 flex items-center gap-1 ${vencida ? 'text-red-500 font-bold' : 'text-ink-400'}`}>
                        <Clock size={11} /> {fmt.dateShort(task.fechaLimite)} {vencida && '(vencida)'}
                      </p>
                    )}
                    <div className="flex gap-1 mt-2.5 pt-2 border-t border-surface-100">
                      {COLUMNAS.filter(c => c !== col).map(c => (
                        <button key={c} onClick={ev => { ev.stopPropagation(); update(task.id, { columna: c }) }}
                          className="text-[9px] px-1.5 py-0.5 rounded-md bg-surface-50 text-ink-500
                            hover:bg-profit-50 hover:text-profit-600 transition-colors truncate font-medium">
                          {c.slice(0, 5)}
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

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editId ? 'Editar Tarea' : 'Nueva Tarea'} size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Título</label>
            <input value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} className="input-field" placeholder="¿Qué hay que hacer?" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-2">Descripción</label>
            <textarea value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} className="input-field min-h-[60px]" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Responsable</label>
              <input value={form.responsable} onChange={e => setForm({ ...form, responsable: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Fecha límite</label>
              <input type="date" value={form.fechaLimite} onChange={e => setForm({ ...form, fechaLimite: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Prioridad</label>
              <select value={form.prioridad} onChange={e => setForm({ ...form, prioridad: e.target.value })} className="select-field">
                {PRIORIDADES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-2">Columna</label>
              <select value={form.columna} onChange={e => setForm({ ...form, columna: e.target.value })} className="select-field">
                {COLUMNAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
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
