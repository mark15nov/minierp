import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { createStore } from '../../data/store'
import { fmt, sumBy } from '../../utils/helpers'
import { TrendingDown, Target } from 'lucide-react'
import EmptyState from '../../components/EmptyState'

const store = createStore('pipeline_ventas')

const ETAPAS = ['Prospecto', 'Contacto', 'Propuesta', 'Negociación', 'Cierre']
const COLORS = ['#94a3b8', '#3b82f6', '#8b5cf6', '#f59e0b', '#22c55e']

export default function ConversionEtapa() {
  const items = store.getAll()

  const data = useMemo(() => {
    return ETAPAS.map((etapa, idx) => {
      const count = items.filter(i => i.etapa === etapa).length
      const monto = sumBy(items.filter(i => i.etapa === etapa), 'monto')
      return { etapa, count, monto, color: COLORS[idx] }
    })
  }, [items])

  const cuellos = useMemo(() => {
    const issues = []
    for (let i = 0; i < data.length - 1; i++) {
      if (data[i].count > 0 && data[i + 1].count === 0) {
        issues.push({ from: data[i].etapa, to: data[i + 1].etapa })
      }
    }
    return issues
  }, [data])

  const totalItems = items.length
  if (totalItems === 0) {
    return <EmptyState icon={Target} title="Sin datos de conversión" description="Agrega oportunidades en el Pipeline para ver el análisis de conversión por etapa" />
  }

  return (
    <div>
      {cuellos.length > 0 && (
        <div className="alert-warning mb-6">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
            <TrendingDown size={20} className="text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-800">Cuellos de botella detectados</p>
            <div className="mt-1 text-xs text-amber-600">
              {cuellos.map((c, i) => <span key={i}>No hay oportunidades pasando de <strong>{c.from}</strong> → <strong>{c.to}</strong>. </span>)}
            </div>
          </div>
        </div>
      )}

      <div className="card p-6 mb-6">
        <h3 className="text-sm font-bold text-ink-700 mb-6">Embudo de Ventas</h3>
        <div className="flex flex-col items-center gap-2">
          {data.map((d, idx) => {
            const widthPct = totalItems > 0 ? Math.max(20, (d.count / totalItems) * 100) : 20
            const convPrev = idx > 0 && data[idx - 1].count > 0 ? d.count / data[idx - 1].count : null
            return (
              <div key={d.etapa} className="w-full flex items-center gap-4">
                <div className="w-28 text-right">
                  <span className="text-xs font-bold text-ink-700">{d.etapa}</span>
                </div>
                <div className="flex-1 flex items-center gap-3">
                  <div className="flex-1 h-12 rounded-xl relative overflow-hidden bg-surface-100">
                    <div className="h-full rounded-xl flex items-center justify-center transition-all duration-700 ease-out"
                      style={{ width: `${widthPct}%`, backgroundColor: d.color }}>
                      <span className="text-xs font-bold text-white drop-shadow-sm tabular-nums">{d.count}</span>
                    </div>
                  </div>
                  <div className="w-24 text-right">
                    <span className="text-xs font-mono text-ink-600 tabular-nums">{fmt.currency(d.monto)}</span>
                  </div>
                  <div className="w-16 text-right">
                    {convPrev != null && (
                      <span className={`text-xs font-bold ${convPrev >= 0.5 ? 'text-emerald-600' : convPrev >= 0.25 ? 'text-amber-600' : 'text-red-600'}`}>
                        {fmt.percent(convPrev)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-sm font-bold text-ink-700 mb-5">Distribución por Etapa</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} barSize={40}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf0" vertical={false} />
            <XAxis dataKey="etapa" fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
            <YAxis fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e8ecf0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
            <Bar dataKey="count" name="Oportunidades" radius={[8, 8, 0, 0]}>
              {data.map((d, idx) => <Cell key={idx} fill={d.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
