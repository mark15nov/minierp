import { useState, useMemo } from 'react'
import { Users } from 'lucide-react'
import { createStore } from '../../data/store'
import { useStore } from '../../hooks/useStore'
import { fmt } from '../../utils/helpers'
import EmptyState from '../../components/EmptyState'

const store = createStore('pipeline_ventas')

function calcScore(item) {
  let score = 0
  if (item.monto >= 100000) score += 30
  else if (item.monto >= 50000) score += 20
  else if (item.monto >= 10000) score += 10
  if (item.interes === 'alto') score += 30
  else if (item.interes === 'medio') score += 15
  if (item.presupuesto === 'confirmado') score += 25
  else if (item.presupuesto === 'estimado') score += 10
  if (item.etapa === 'Negociación') score += 15
  else if (item.etapa === 'Propuesta') score += 10
  else if (item.etapa === 'Contacto') score += 5
  return Math.min(score, 100)
}

function scoreColor(score) {
  if (score >= 70) return 'text-emerald-700 bg-emerald-50 ring-1 ring-emerald-200'
  if (score >= 40) return 'text-amber-700 bg-amber-50 ring-1 ring-amber-200'
  return 'text-red-700 bg-red-50 ring-1 ring-red-200'
}

function scoreLabel(score) {
  if (score >= 70) return 'Caliente'
  if (score >= 40) return 'Tibio'
  return 'Frío'
}

function scoreLabelColor(score) {
  if (score >= 70) return 'badge-green'
  if (score >= 40) return 'badge-yellow'
  return 'badge-red'
}

export default function CalificacionLeads() {
  const { items, update } = useStore(store)

  const scored = useMemo(() => {
    return items.map(i => ({ ...i, score: calcScore(i) })).sort((a, b) => b.score - a.score)
  }, [items])

  const handleUpdate = (id, field, value) => {
    update(id, { [field]: value })
  }

  return (
    <div>
      <p className="text-sm text-ink-500 mb-5">Score automático basado en monto, interés, presupuesto y etapa. Ajusta los campos para recalcular.</p>

      {scored.length === 0 ? (
        <EmptyState icon={Users} title="Sin leads" description="Agrega oportunidades en el Pipeline para calificarlas aquí" />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header">Score</th>
                <th className="table-header">Empresa</th>
                <th className="table-header">Etapa</th>
                <th className="table-header text-right">Monto</th>
                <th className="table-header">Interés</th>
                <th className="table-header">Presupuesto</th>
                <th className="table-header">Calificación</th>
              </tr>
            </thead>
            <tbody>
              {scored.map(item => (
                <tr key={item.id} className="hover:bg-surface-50/50 transition-colors">
                  <td className="table-cell">
                    <span className={`inline-flex items-center justify-center w-10 h-10 rounded-xl text-sm font-bold ${scoreColor(item.score)}`}>
                      {item.score}
                    </span>
                  </td>
                  <td className="table-cell">
                    <div className="font-medium text-ink-800">{item.empresa}</div>
                    {item.contacto && <div className="text-xs text-ink-400 mt-0.5">{item.contacto}</div>}
                  </td>
                  <td className="table-cell"><span className="badge-blue">{item.etapa}</span></td>
                  <td className="table-cell text-right font-mono font-bold tabular-nums">{fmt.currency(item.monto)}</td>
                  <td className="table-cell">
                    <select value={item.interes || ''} onChange={e => handleUpdate(item.id, 'interes', e.target.value)}
                      className="select-field !py-1.5 !text-xs !rounded-lg">
                      <option value="">Sin definir</option>
                      <option value="bajo">Bajo</option>
                      <option value="medio">Medio</option>
                      <option value="alto">Alto</option>
                    </select>
                  </td>
                  <td className="table-cell">
                    <select value={item.presupuesto || ''} onChange={e => handleUpdate(item.id, 'presupuesto', e.target.value)}
                      className="select-field !py-1.5 !text-xs !rounded-lg">
                      <option value="">Sin definir</option>
                      <option value="sin_presupuesto">Sin presupuesto</option>
                      <option value="estimado">Estimado</option>
                      <option value="confirmado">Confirmado</option>
                    </select>
                  </td>
                  <td className="table-cell">
                    <span className={`${scoreLabelColor(item.score)} font-bold`}>
                      {scoreLabel(item.score)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
