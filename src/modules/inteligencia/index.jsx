import { useState, useMemo } from 'react'
import { Brain, AlertTriangle, Lightbulb, TrendingDown, Calculator, Zap, CheckCircle2, ArrowRight, Bell, SlidersHorizontal } from 'lucide-react'
import { createStore } from '../../data/store'
import { fmt, sumBy, calcSemaforo, daysBetween, avgBy } from '../../utils/helpers'
import Tabs from '../../components/Tabs'
import PageHeader from '../../components/PageHeader'
import EmptyState from '../../components/EmptyState'
import StatCard from '../../components/StatCard'

const tabs = [
  { id: 'alertas', label: 'Alertas', icon: Bell, desc: 'Riesgos y advertencias', color: 'from-red-500 to-red-600' },
  { id: 'recomendaciones', label: 'Recomendaciones', icon: Lightbulb, desc: 'Acciones sugeridas', color: 'from-amber-500 to-amber-600' },
  { id: 'desviaciones', label: 'Desviaciones', icon: TrendingDown, desc: 'Métricas fuera de rango', color: 'from-purple-500 to-purple-600' },
  { id: 'simulaciones', label: 'Simulaciones', icon: SlidersHorizontal, desc: '¿Qué pasaría si...?', color: 'from-blue-500 to-blue-600' },
  { id: 'insights', label: 'Insights', icon: Zap, desc: 'Decisiones accionables', color: 'from-emerald-500 to-emerald-600' },
]

function useAllData() {
  return useMemo(() => {
    const flujos = createStore('flujo_caja').getAll()
    const resultados = createStore('estado_resultados').getAll()
    const productos = createStore('margen_producto').getAll()
    const peq = createStore('punto_equilibrio').getAll()
    const pipeline = createStore('pipeline_ventas').getAll()
    const interacciones = createStore('seguimiento_interacciones').getAll()
    const tareas = createStore('kanban_tareas').getAll()
    const errores = createStore('metricas_errores').getAll()
    const tiempos = createStore('metricas_tiempos').getAll()
    const kpisDir = createStore('direccion_kpis').getAll()
    const okrs = createStore('direccion_okrs').getAll()
    const kpisRRHH = createStore('rrhh_kpis').getAll()
    const costos = createStore('rrhh_costos').getAll()

    const saldoInicial = Number(localStorage.getItem('p120_erp_flujo_saldo_inicial') || 0)
    const cobros = sumBy(flujos.filter(f => f.tipo === 'cobro'), 'monto')
    const pagos = sumBy(flujos.filter(f => f.tipo === 'pago'), 'monto')
    const saldoProyectado = saldoInicial + cobros - pagos

    const periodos = [...new Set(resultados.map(r => r.periodo))].sort().reverse()
    let utilidadOp = 0, ingresos = 0, margenOp = 0
    if (periodos.length > 0) {
      const rows = resultados.filter(r => r.periodo === periodos[0])
      ingresos = sumBy(rows.filter(r => r.tipo === 'ingreso'), 'monto')
      const costosDir = sumBy(rows.filter(r => r.tipo === 'costo_directo'), 'monto')
      const gastosOp = sumBy(rows.filter(r => r.tipo === 'gasto_operativo'), 'monto')
      utilidadOp = ingresos - costosDir - gastosOp
      margenOp = ingresos > 0 ? utilidadOp / ingresos : 0
    }

    const hoy = new Date().toISOString().split('T')[0]
    const pipelineTotal = sumBy(pipeline, 'monto')
    const estancadas = pipeline.filter(p => p.etapa !== 'Cierre' && daysBetween(p.updatedAt || p.createdAt, hoy) > 7)
    const tareasAtrasadas = tareas.filter(t => t.columna !== 'Completado' && t.fechaLimite && t.fechaLimite < hoy)
    const prodNegativos = productos.filter(p => p.precioVenta - p.costoUnitario < 0)
    const kpisRojos = kpisDir.filter(k => calcSemaforo(k.valor, k.meta) === 'rojo')
    const totalNomina = sumBy(costos.map(c => ({ total: (c.sueldo || 0) + (c.prestaciones || 0) + (c.costosIndirectos || 0) })), 'total')
    const costosFijos = sumBy(peq, 'montoMensual')
    const margenContribucion = Number(localStorage.getItem('p120_erp_margen_contribucion') || 40) / 100
    const ventasEquilibrio = margenContribucion > 0 ? costosFijos / margenContribucion : 0

    return {
      saldoProyectado, utilidadOp, ingresos, margenOp, pipelineTotal, estancadas, tareasAtrasadas,
      prodNegativos, kpisRojos, totalNomina, costosFijos, ventasEquilibrio, pipeline, flujos,
      errores, tiempos, okrs, kpisDir, kpisRRHH, productos, periodos, resultados, margenContribucion
    }
  }, [])
}

// === ALERTAS AUTOMATICAS ===
function Alertas() {
  const d = useAllData()
  const alertas = []

  if (d.saldoProyectado < 0) alertas.push({ tipo: 'critico', icon: AlertTriangle, titulo: 'Flujo de caja negativo', desc: `Saldo proyectado: ${fmt.currency(d.saldoProyectado)}. Riesgo inminente de impago.` })
  if (d.utilidadOp < 0 && d.periodos.length > 0) alertas.push({ tipo: 'critico', icon: TrendingDown, titulo: 'Utilidad operativa negativa', desc: `${fmt.currency(d.utilidadOp)} en periodo ${d.periodos[0]}` })
  if (d.prodNegativos.length > 0) alertas.push({ tipo: 'critico', icon: AlertTriangle, titulo: `${d.prodNegativos.length} producto(s) con margen negativo`, desc: d.prodNegativos.map(p => p.nombre).join(', ') })
  if (d.kpisRojos.length > 0) alertas.push({ tipo: 'alerta', icon: AlertTriangle, titulo: `${d.kpisRojos.length} KPI(s) en rojo`, desc: d.kpisRojos.map(k => k.nombre).join(', ') })
  if (d.estancadas.length > 0) alertas.push({ tipo: 'alerta', icon: AlertTriangle, titulo: `${d.estancadas.length} oportunidad(es) estancadas`, desc: 'Más de 7 días sin movimiento en pipeline' })
  if (d.tareasAtrasadas.length > 0) alertas.push({ tipo: 'alerta', icon: AlertTriangle, titulo: `${d.tareasAtrasadas.length} tarea(s) vencida(s)`, desc: 'Tareas operativas que pasaron su fecha límite' })
  if (d.margenOp > 0 && d.margenOp < 0.1) alertas.push({ tipo: 'alerta', icon: TrendingDown, titulo: 'Margen operativo peligrosamente bajo', desc: `${fmt.percent(d.margenOp)} — cualquier imprevisto te puede poner en rojo` })
  if (d.ingresos > 0 && d.costosFijos / d.ingresos > 0.7) alertas.push({ tipo: 'alerta', icon: AlertTriangle, titulo: 'Costos fijos > 70% de ingresos', desc: `Costos fijos: ${fmt.currency(d.costosFijos)} vs Ingresos: ${fmt.currency(d.ingresos)}` })

  if (alertas.length === 0) return (
    <div className="card p-12 text-center">
      <div className="animate-float"><CheckCircle2 size={48} className="text-emerald-400 mx-auto mb-3" /></div>
      <h3 className="text-base font-bold text-ink-800">Sin alertas activas</h3>
      <p className="text-sm text-ink-500 mt-1">Agrega datos en los módulos para activar el sistema de alertas predictivas</p>
    </div>
  )

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-4 mb-4">
        <StatCard label="Alertas Críticas" value={alertas.filter(a => a.tipo === 'critico').length} color="red" />
        <StatCard label="Advertencias" value={alertas.filter(a => a.tipo === 'alerta').length} color="amber" />
        <StatCard label="Total Alertas" value={alertas.length} color="blue" />
      </div>
      {alertas.map((a, idx) => {
        const Icon = a.icon
        const isCrit = a.tipo === 'critico'
        return (
          <div key={idx} className={isCrit ? 'alert-critical' : 'alert-warning'}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isCrit ? 'bg-red-100' : 'bg-amber-100'}`}><Icon size={20} className={isCrit ? 'text-red-600' : 'text-amber-600'} /></div>
            <div><h4 className={`text-sm font-bold ${isCrit ? 'text-red-800' : 'text-amber-800'}`}>{a.titulo}</h4><p className={`text-xs mt-0.5 ${isCrit ? 'text-red-600' : 'text-amber-600'}`}>{a.desc}</p></div>
            <span className={`ml-auto flex-shrink-0 text-[10px] font-bold px-3 py-1.5 rounded-lg uppercase tracking-wider ${isCrit ? 'bg-red-200 text-red-800' : 'bg-amber-200 text-amber-800'}`}>{isCrit ? 'CRÍTICO' : 'ATENCIÓN'}</span>
          </div>
        )
      })}
    </div>
  )
}

// === RECOMENDACIONES ===
function Recomendaciones() {
  const d = useAllData()
  const recs = []

  if (d.prodNegativos.length > 0) recs.push({ icon: '🔴', titulo: 'Elimina o reprecia productos con margen negativo', desc: `${d.prodNegativos.map(p => `"${p.nombre}" pierde $${(p.costoUnitario - p.precioVenta).toFixed(0)} por unidad`).join('. ')}. Ajusta precios o descontinúa.`, impacto: 'alto' })
  if (d.estancadas.length > 0) recs.push({ icon: '📞', titulo: 'Activa seguimiento en oportunidades estancadas', desc: `${d.estancadas.length} deal(s) llevan más de 7 días sin movimiento. Agenda llamadas de follow-up esta semana.`, impacto: 'alto' })
  if (d.tareasAtrasadas.length > 0) recs.push({ icon: '⚡', titulo: 'Resuelve tareas operativas vencidas', desc: `${d.tareasAtrasadas.length} tarea(s) pasaron su fecha límite. Reasigna o reprioriza hoy.`, impacto: 'medio' })
  if (d.margenOp > 0 && d.margenOp < 0.15) recs.push({ icon: '✂️', titulo: 'Revisa estructura de costos', desc: `Margen operativo de ${fmt.percent(d.margenOp)}. Busca reducir gastos operativos o renegociar con proveedores.`, impacto: 'alto' })
  if (d.saldoProyectado < 0) recs.push({ icon: '💰', titulo: 'Acelera cobros pendientes', desc: `Saldo proyectado negativo. Contacta clientes con facturas pendientes y ofrece descuento por pronto pago.`, impacto: 'alto' })
  if (d.pipeline.filter(p => p.etapa === 'Prospecto').length > d.pipeline.length * 0.6 && d.pipeline.length > 3) recs.push({ icon: '📊', titulo: 'Mueve prospectos al siguiente paso', desc: 'Más del 60% de tu pipeline está en etapa de Prospecto. Acelera la calificación y agenda reuniones.', impacto: 'medio' })
  if (d.ingresos > 0 && d.totalNomina > d.ingresos * 0.5) recs.push({ icon: '👥', titulo: 'Revisa costo de nómina', desc: `La nómina total (${fmt.currency(d.totalNomina)}) supera el 50% de tus ingresos. Evalúa productividad por empleado.`, impacto: 'medio' })

  if (recs.length === 0) return <EmptyState icon={Lightbulb} title="Sin recomendaciones" description="Agrega más datos para que el sistema genere recomendaciones accionables" />

  return (
    <div className="space-y-3">{recs.map((r, idx) => (
      <div key={idx} className="card card-hover p-5">
        <div className="flex items-start gap-4">
          <span className="text-2xl">{r.icon}</span>
          <div className="flex-1">
            <div className="flex items-center gap-2"><h4 className="text-sm font-bold text-ink-800">{r.titulo}</h4><span className={`text-[10px] font-bold px-3 py-1.5 rounded-lg uppercase tracking-wider ${r.impacto === 'alto' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>IMPACTO {r.impacto.toUpperCase()}</span></div>
            <p className="text-xs text-ink-600 mt-1">{r.desc}</p>
          </div>
        </div>
      </div>
    ))}</div>
  )
}

// === DESVIACIONES ===
function Desviaciones() {
  const d = useAllData()
  const desviaciones = []

  d.kpisDir.forEach(k => {
    if (k.meta > 0) {
      const ratio = k.valor / k.meta
      if (ratio < 0.7) desviaciones.push({ metrica: k.nombre, area: k.area || 'General', actual: `${k.valor} ${k.unidad}`, meta: `${k.meta} ${k.unidad}`, desviacion: fmt.percent(ratio - 1), tipo: 'bajo' })
      else if (ratio > 1.3) desviaciones.push({ metrica: k.nombre, area: k.area || 'General', actual: `${k.valor} ${k.unidad}`, meta: `${k.meta} ${k.unidad}`, desviacion: fmt.percent(ratio - 1), tipo: 'sobre' })
    }
  })

  if (d.ingresos > 0 && d.ventasEquilibrio > 0 && d.ingresos < d.ventasEquilibrio) {
    desviaciones.push({ metrica: 'Ingresos vs Punto de Equilibrio', area: 'Finanzas', actual: fmt.currency(d.ingresos), meta: fmt.currency(d.ventasEquilibrio), desviacion: fmt.percent(d.ingresos / d.ventasEquilibrio - 1), tipo: 'bajo' })
  }

  if (desviaciones.length === 0) return <EmptyState icon={TrendingDown} title="Sin desviaciones" description="Todas las métricas están dentro de rangos normales, o necesitas agregar más datos" />

  return (
    <div className="card overflow-hidden">
      <table className="w-full">
        <thead><tr><th className="table-header">Métrica</th><th className="table-header">Área</th><th className="table-header text-right">Actual</th><th className="table-header text-right">Meta</th><th className="table-header text-right">Desviación</th><th className="table-header">Estado</th></tr></thead>
        <tbody>{desviaciones.map((d, idx) => (
          <tr key={idx} className="hover:bg-surface-50/50 transition-colors">
            <td className="table-cell font-medium">{d.metrica}</td>
            <td className="table-cell"><span className="badge-gray">{d.area}</span></td>
            <td className="table-cell text-right font-mono tabular-nums">{d.actual}</td>
            <td className="table-cell text-right font-mono tabular-nums text-ink-400">{d.meta}</td>
            <td className={`table-cell text-right font-mono tabular-nums font-bold ${d.tipo === 'bajo' ? 'text-red-600' : 'text-blue-600'}`}>{d.desviacion}</td>
            <td className="table-cell"><span className={d.tipo === 'bajo' ? 'badge-red' : 'badge-blue'}>{d.tipo === 'bajo' ? 'Por debajo' : 'Por encima'}</span></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

// === SIMULACIONES ===
function Simulaciones() {
  const d = useAllData()
  const [deltaIngresos, setDeltaIngresos] = useState(0)
  const [deltaCostos, setDeltaCostos] = useState(0)
  const [deltaPrecio, setDeltaPrecio] = useState(0)

  const sim = useMemo(() => {
    const newIngresos = d.ingresos * (1 + deltaIngresos / 100)
    const periodoRows = d.periodos.length > 0 ? d.resultados.filter(r => r.periodo === d.periodos[0]) : []
    const costosDir = sumBy(periodoRows.filter(r => r.tipo === 'costo_directo'), 'monto') * (1 + deltaCostos / 100)
    const gastosOp = sumBy(periodoRows.filter(r => r.tipo === 'gasto_operativo'), 'monto')
    const utilidadSim = newIngresos - costosDir - gastosOp
    const margenSim = newIngresos > 0 ? utilidadSim / newIngresos : 0

    // Impacto en flujo
    const nuevoSaldo = d.saldoProyectado + (newIngresos - d.ingresos) - (costosDir - sumBy(periodoRows.filter(r => r.tipo === 'costo_directo'), 'monto'))

    // Impacto en productos
    const prodSimulados = d.productos.map(p => {
      const newPrecio = p.precioVenta * (1 + deltaPrecio / 100)
      const margenNew = newPrecio - p.costoUnitario
      return { nombre: p.nombre, margenAnterior: p.precioVenta - p.costoUnitario, margenNuevo: margenNew, utilidadNueva: margenNew * p.volumenMensual }
    })

    return { newIngresos, costosDir, utilidadSim, margenSim, nuevoSaldo, prodSimulados }
  }, [d, deltaIngresos, deltaCostos, deltaPrecio])

  return (
    <div>
      <p className="text-sm text-ink-500 mb-6">Ajusta los parámetros para simular el impacto en tu empresa</p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="card p-5">
          <label className="block text-xs font-bold text-ink-600 uppercase mb-2">Variación de Ingresos</label>
          <input type="range" min="-50" max="100" value={deltaIngresos} onChange={e => setDeltaIngresos(Number(e.target.value))} className="w-full accent-profit-400 mb-1" />
          <span className={`text-lg font-extrabold tabular-nums ${deltaIngresos >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{deltaIngresos >= 0 ? '+' : ''}{deltaIngresos}%</span>
        </div>
        <div className="card p-5">
          <label className="block text-xs font-bold text-ink-600 uppercase mb-2">Variación de Costos Directos</label>
          <input type="range" min="-50" max="100" value={deltaCostos} onChange={e => setDeltaCostos(Number(e.target.value))} className="w-full accent-profit-400 mb-1" />
          <span className={`text-lg font-extrabold tabular-nums ${deltaCostos <= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{deltaCostos >= 0 ? '+' : ''}{deltaCostos}%</span>
        </div>
        <div className="card p-5">
          <label className="block text-xs font-bold text-ink-600 uppercase mb-2">Variación de Precios</label>
          <input type="range" min="-30" max="50" value={deltaPrecio} onChange={e => setDeltaPrecio(Number(e.target.value))} className="w-full accent-profit-400 mb-1" />
          <span className={`text-lg font-extrabold tabular-nums ${deltaPrecio >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{deltaPrecio >= 0 ? '+' : ''}{deltaPrecio}%</span>
        </div>
      </div>

      {/* Results */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card card-hover p-5 text-center">
          <span className="text-xs text-ink-500">Ingresos simulados</span>
          <div className="text-lg font-extrabold text-ink-900 mt-1 tabular-nums">{fmt.currency(sim.newIngresos)}</div>
          <div className="text-xs text-ink-400 tabular-nums">Actual: {fmt.currency(d.ingresos)}</div>
        </div>
        <div className="card card-hover p-5 text-center">
          <span className="text-xs text-ink-500">Utilidad simulada</span>
          <div className={`text-lg font-extrabold mt-1 tabular-nums ${sim.utilidadSim >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt.currency(sim.utilidadSim)}</div>
          <div className="text-xs text-ink-400 tabular-nums">Actual: {fmt.currency(d.utilidadOp)}</div>
        </div>
        <div className="card card-hover p-5 text-center">
          <span className="text-xs text-ink-500">Margen Op. simulado</span>
          <div className={`text-lg font-extrabold mt-1 tabular-nums ${sim.margenSim >= 0.15 ? 'text-emerald-600' : sim.margenSim >= 0 ? 'text-amber-600' : 'text-red-600'}`}>{fmt.percent(sim.margenSim)}</div>
          <div className="text-xs text-ink-400 tabular-nums">Actual: {fmt.percent(d.margenOp)}</div>
        </div>
        <div className="card card-hover p-5 text-center">
          <span className="text-xs text-ink-500">Saldo proyectado</span>
          <div className={`text-lg font-extrabold mt-1 tabular-nums ${sim.nuevoSaldo >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt.currency(sim.nuevoSaldo)}</div>
          <div className="text-xs text-ink-400 tabular-nums">Actual: {fmt.currency(d.saldoProyectado)}</div>
        </div>
      </div>

      {sim.prodSimulados.length > 0 && deltaPrecio !== 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-3 bg-surface-100 border-b border-surface-200"><span className="text-sm font-bold text-ink-700">Impacto en productos (variación de precio {deltaPrecio}%)</span></div>
          <table className="w-full"><thead><tr><th className="table-header">Producto</th><th className="table-header text-right">Margen anterior</th><th className="table-header text-right">Margen nuevo</th><th className="table-header text-right">Utilidad nueva/mes</th></tr></thead>
          <tbody>{sim.prodSimulados.map((p, idx) => (
            <tr key={idx} className="hover:bg-surface-50/50 transition-colors"><td className="table-cell font-medium">{p.nombre}</td><td className="table-cell text-right font-mono tabular-nums">{fmt.currency(p.margenAnterior)}</td><td className={`table-cell text-right font-mono tabular-nums font-bold ${p.margenNuevo >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt.currency(p.margenNuevo)}</td><td className={`table-cell text-right font-mono tabular-nums font-bold ${p.utilidadNueva >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt.currency(p.utilidadNueva)}</td></tr>
          ))}</tbody></table>
        </div>
      )}
    </div>
  )
}

// === INSIGHTS ACCIONABLES ===
function Insights() {
  const d = useAllData()
  const insights = []

  // Financial insights
  if (d.saldoProyectado < 0) insights.push({ prioridad: 1, cat: 'Finanzas', icon: '🔴', accion: `Consigue ${fmt.currency(Math.abs(d.saldoProyectado))} en cobros esta semana o renegocia pagos` })
  if (d.prodNegativos.length > 0) insights.push({ prioridad: 1, cat: 'Finanzas', icon: '🔴', accion: `Sube precios o elimina: ${d.prodNegativos.map(p => p.nombre).join(', ')}` })
  if (d.margenOp > 0 && d.margenOp < 0.1) insights.push({ prioridad: 2, cat: 'Finanzas', icon: '🟡', accion: 'Recorta gastos operativos — tu margen no aguanta imprevistos' })

  // Sales insights
  if (d.estancadas.length > 0) insights.push({ prioridad: 2, cat: 'Ventas', icon: '📞', accion: `Llama hoy a: ${d.estancadas.slice(0, 3).map(e => e.empresa).join(', ')}` })
  const enCierre = d.pipeline.filter(p => p.etapa === 'Negociación')
  if (enCierre.length > 0) insights.push({ prioridad: 2, cat: 'Ventas', icon: '🎯', accion: `Tienes ${enCierre.length} deal(s) en negociación por ${fmt.currency(sumBy(enCierre, 'monto'))}. Prioriza el cierre.` })

  // Operations insights
  if (d.tareasAtrasadas.length > 0) insights.push({ prioridad: 2, cat: 'Operación', icon: '⚡', accion: `Resuelve ${d.tareasAtrasadas.length} tareas vencidas hoy` })
  const erroresCriticos = d.errores.filter(e => e.severidad === 'alta' || e.severidad === 'critica')
  if (erroresCriticos.length > 3) insights.push({ prioridad: 3, cat: 'Operación', icon: '🐛', accion: `${erroresCriticos.length} errores graves registrados. Implementa controles de calidad.` })

  // Direction insights
  if (d.kpisRojos.length > 0) insights.push({ prioridad: 2, cat: 'Dirección', icon: '📊', accion: `${d.kpisRojos.length} KPIs en rojo: ${d.kpisRojos.map(k => k.nombre).join(', ')}` })

  insights.sort((a, b) => a.prioridad - b.prioridad)

  if (insights.length === 0) return <EmptyState icon={Zap} title="Sin insights aún" description="Alimenta el sistema con datos para generar decisiones accionables" />

  return (
    <div>
      <p className="text-sm text-ink-500 mb-4">Acciones concretas priorizadas por impacto — de datos a decisiones.</p>
      <div className="space-y-3">{insights.map((ins, idx) => (
        <div key={idx} className="card card-hover p-5 flex items-center gap-4">
          <span className="text-xl">{ins.icon}</span>
          <div className="flex-1">
            <span className="badge-gray mb-1">{ins.cat}</span>
            <p className="text-sm font-medium text-ink-800 mt-1">{ins.accion}</p>
          </div>
          <ArrowRight size={16} className="text-ink-300" />
        </div>
      ))}</div>
    </div>
  )
}

export default function InteligenciaPage() {
  const [tab, setTab] = useState('alertas')
  return (
    <div>
      <PageHeader title="Inteligencia" subtitle="Selecciona una herramienta para comenzar" />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      <div className="animate-fade-in" key={tab}>
        {tab === 'alertas' && <Alertas />}
        {tab === 'recomendaciones' && <Recomendaciones />}
        {tab === 'desviaciones' && <Desviaciones />}
        {tab === 'simulaciones' && <Simulaciones />}
        {tab === 'insights' && <Insights />}
      </div>
    </div>
  )
}
