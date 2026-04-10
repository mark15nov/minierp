import { useMemo, useState } from 'react'
import { ClipboardList, Download, RefreshCw } from 'lucide-react'
import { createStore } from '../../data/store'
import { fmt, sumBy, getWeekRange, daysBetween } from '../../utils/helpers'

const pipelineStore = createStore('pipeline_ventas')
const interaccionesStore = createStore('seguimiento_interacciones')

export default function JuntaVentas() {
  const [semana, setSemana] = useState(() => getWeekRange())

  const resumen = useMemo(() => {
    const oportunidades = pipelineStore.getAll()
    const interacciones = interaccionesStore.getAll()

    const intsSemana = interacciones.filter(i => {
      const d = i.createdAt?.split('T')[0]
      return d >= semana.start && d <= semana.end
    })

    const cerradas = oportunidades.filter(o => o.etapa === 'Cierre' && o.updatedAt?.split('T')[0] >= semana.start && o.updatedAt?.split('T')[0] <= semana.end)
    const montoCerrado = sumBy(cerradas, 'monto')
    const pipelineTotal = sumBy(oportunidades, 'monto')
    const totalOps = oportunidades.length
    const enNegociacion = oportunidades.filter(o => o.etapa === 'Negociación')
    const hoy = new Date().toISOString().split('T')[0]
    const estancadas = oportunidades.filter(o => o.etapa !== 'Cierre' && daysBetween(o.updatedAt || o.createdAt, hoy) > 7)

    const proximosSeguimientos = interacciones
      .filter(i => i.fechaProximoPaso && !i.completado)
      .sort((a, b) => a.fechaProximoPaso.localeCompare(b.fechaProximoPaso))
      .slice(0, 5)

    return { intsSemana, cerradas, montoCerrado, pipelineTotal, totalOps, enNegociacion, estancadas, proximosSeguimientos }
  }, [semana])

  const copyResumen = () => {
    const text = `RESUMEN SEMANAL DE VENTAS\n${semana.start} — ${semana.end}\n─────────────────────────\nPipeline Total: ${fmt.currency(resumen.pipelineTotal)} (${resumen.totalOps} oportunidades)\nCierres esta semana: ${resumen.cerradas.length} por ${fmt.currency(resumen.montoCerrado)}\nInteracciones registradas: ${resumen.intsSemana.length}\nEn negociación: ${resumen.enNegociacion.length}\nEstancadas (>7 días): ${resumen.estancadas.length}\n\nCIERRES:\n${resumen.cerradas.map(c => `  ✓ ${c.empresa} — ${fmt.currency(c.monto)}`).join('\n') || '  Ninguno'}\n\nPRÓXIMOS SEGUIMIENTOS:\n${resumen.proximosSeguimientos.map(s => {
  const opp = pipelineStore.getById(s.oportunidadId)
  return `  → ${fmt.dateShort(s.fechaProximoPaso)} — ${opp?.empresa || '?'}: ${s.proximoPaso}`
}).join('\n') || '  Ninguno'}\n\nESTANCADAS:\n${resumen.estancadas.map(e => `  ⚠ ${e.empresa} (${e.etapa}) — ${daysBetween(e.updatedAt || e.createdAt, new Date().toISOString().split('T')[0])} días`).join('\n') || '  Ninguna'}`
    navigator.clipboard.writeText(text)
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center gap-2">
          <input type="date" value={semana.start} onChange={e => setSemana({ start: e.target.value, end: semana.end })} className="input-field !w-auto" />
          <span className="text-ink-400">—</span>
          <input type="date" value={semana.end} onChange={e => setSemana({ start: semana.start, end: e.target.value })} className="input-field !w-auto" />
        </div>
        <button onClick={() => setSemana(getWeekRange())} className="btn-ghost"><RefreshCw size={14} /> Esta semana</button>
        <button onClick={copyResumen} className="btn-secondary"><Download size={14} /> Copiar resumen</button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {[
          { label: 'Pipeline Total', value: fmt.currency(resumen.pipelineTotal) },
          { label: 'Cierres', value: resumen.cerradas.length },
          { label: 'Monto Cerrado', value: fmt.currency(resumen.montoCerrado) },
          { label: 'Interacciones', value: resumen.intsSemana.length },
          { label: 'Estancadas', value: resumen.estancadas.length },
        ].map(s => (
          <div key={s.label} className="card card-hover p-4 text-center">
            <span className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">{s.label}</span>
            <div className="text-xl font-extrabold text-ink-900 mt-1.5 tabular-nums">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h3 className="text-sm font-bold text-ink-700 mb-3 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-100 flex items-center justify-center"><ClipboardList size={14} className="text-emerald-600" /></div>
            Cierres de la semana
          </h3>
          {resumen.cerradas.length === 0 ? (
            <p className="text-xs text-ink-400 py-4 text-center">Sin cierres esta semana</p>
          ) : (
            <div className="space-y-2">{resumen.cerradas.map(c => (
              <div key={c.id} className="flex items-center justify-between py-2.5 border-b border-surface-100 last:border-0">
                <span className="text-sm font-medium text-ink-800">{c.empresa}</span>
                <span className="text-sm font-mono font-bold text-emerald-600 tabular-nums">{fmt.currency(c.monto)}</span>
              </div>
            ))}</div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-bold text-ink-700 mb-3 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center"><ClipboardList size={14} className="text-blue-600" /></div>
            Próximos seguimientos
          </h3>
          {resumen.proximosSeguimientos.length === 0 ? (
            <p className="text-xs text-ink-400 py-4 text-center">Sin seguimientos pendientes</p>
          ) : (
            <div className="space-y-2">{resumen.proximosSeguimientos.map(s => {
              const opp = pipelineStore.getById(s.oportunidadId)
              return (
                <div key={s.id} className="flex items-center justify-between py-2.5 border-b border-surface-100 last:border-0">
                  <div>
                    <span className="text-sm font-medium text-ink-800">{opp?.empresa || '—'}</span>
                    <p className="text-xs text-ink-500">{s.proximoPaso}</p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-blue-600 tabular-nums">{fmt.dateShort(s.fechaProximoPaso)}</span>
                </div>
              )
            })}</div>
          )}
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="text-sm font-bold text-ink-700 mb-3 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center"><ClipboardList size={14} className="text-amber-600" /></div>
            Oportunidades estancadas (&gt;7 días)
          </h3>
          {resumen.estancadas.length === 0 ? (
            <p className="text-xs text-ink-400 py-4 text-center">Sin oportunidades estancadas</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{resumen.estancadas.map(e => (
              <div key={e.id} className="flex items-center justify-between p-3 bg-amber-50 rounded-xl border border-amber-200/60">
                <div>
                  <span className="text-sm font-medium text-ink-800">{e.empresa}</span>
                  <p className="text-xs text-amber-600">{e.etapa} — {fmt.currency(e.monto)}</p>
                </div>
                <span className="text-xs font-bold text-amber-700 tabular-nums">{daysBetween(e.updatedAt || e.createdAt, new Date().toISOString().split('T')[0])}d</span>
              </div>
            ))}</div>
          )}
        </div>
      </div>
    </div>
  )
}
