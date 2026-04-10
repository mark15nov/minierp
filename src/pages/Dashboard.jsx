import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  DollarSign, TrendingUp, Settings2, Users, Compass, Brain,
  ArrowRight, AlertTriangle, Wallet, Target, Zap,
  ArrowUpRight, Shield, Plus, CheckCircle2,
  Clock, BarChart3, Package, FileText, Sparkles,
  ChevronRight, Activity
} from 'lucide-react'
import { createStore } from '../data/store'
import { fmt, sumBy, daysBetween, calcSemaforo, groupBy, sortByDate } from '../utils/helpers'
import StatCard from '../components/StatCard'

const moduleColors = {
  financiero: { bg: 'from-emerald-500 to-emerald-600' },
  ventas: { bg: 'from-blue-500 to-blue-600' },
  operacion: { bg: 'from-purple-500 to-purple-600' },
  rrhh: { bg: 'from-amber-500 to-amber-600' },
  direccion: { bg: 'from-cyan-500 to-cyan-600' },
  inteligencia: { bg: 'from-rose-500 to-rose-600' },
}

export default function Dashboard() {
  const data = useMemo(() => {
    const flujos = createStore('flujo_caja').getAll()
    const pipeline = createStore('pipeline_ventas').getAll()
    const tareas = createStore('kanban_tareas').getAll()
    const kpis = createStore('direccion_kpis').getAll()
    const okrs = createStore('direccion_okrs').getAll()
    const resultados = createStore('estado_resultados').getAll()
    const productos = createStore('margen_producto').getAll()
    const interacciones = createStore('seguimiento_interacciones').getAll()
    const puestos = createStore('rrhh_puestos').getAll()
    const procesos = createStore('procesos_clave').getAll()
    const errores = createStore('metricas_errores').getAll()

    const saldoInicial = Number(localStorage.getItem('p120_erp_flujo_saldo_inicial') || 0)
    const cobros = sumBy(flujos.filter(f => f.tipo === 'cobro'), 'monto')
    const pagos = sumBy(flujos.filter(f => f.tipo === 'pago'), 'monto')
    const saldoProyectado = saldoInicial + cobros - pagos

    const pipelineTotal = sumBy(pipeline, 'monto')
    const hoy = new Date().toISOString().split('T')[0]
    const estancadas = pipeline.filter(p => p.etapa !== 'Cierre' && daysBetween(p.updatedAt || p.createdAt, hoy) > 7)
    const tareasAtrasadas = tareas.filter(t => t.columna !== 'Completado' && t.fechaLimite && t.fechaLimite < hoy)
    const kpisRojos = kpis.filter(k => calcSemaforo(k.valor, k.meta) === 'rojo')

    const periodos = [...new Set(resultados.map(r => r.periodo))].sort().reverse()
    let utilidadOp = 0, ingresos = 0, margenOp = 0
    if (periodos.length > 0) {
      const rows = resultados.filter(r => r.periodo === periodos[0])
      ingresos = sumBy(rows.filter(r => r.tipo === 'ingreso'), 'monto')
      const cos = sumBy(rows.filter(r => r.tipo === 'costo_directo'), 'monto')
      const gas = sumBy(rows.filter(r => r.tipo === 'gasto_operativo'), 'monto')
      utilidadOp = ingresos - cos - gas
      margenOp = ingresos > 0 ? utilidadOp / ingresos : 0
    }

    const okrAvg = okrs.length > 0 ? okrs.reduce((s, o) => s + (o.resultadosClave?.reduce((ss, kr) => ss + (kr.avance || 0), 0) / (o.resultadosClave?.length || 1)), 0) / okrs.length : 0

    let alertCount = 0
    if (saldoProyectado < 0) alertCount++
    if (estancadas.length > 0) alertCount++
    if (tareasAtrasadas.length > 0) alertCount++
    if (kpisRojos.length > 0) alertCount++

    // Pipeline by stage
    const pipelineByStage = groupBy(pipeline, 'etapa')

    // Recent activity (last 5 items across all stores)
    const allRecent = [
      ...flujos.map(f => ({ tipo: 'flujo', label: `${f.tipo === 'cobro' ? 'Cobro' : 'Pago'}: ${f.concepto}`, monto: f.monto, date: f.createdAt, color: f.tipo === 'cobro' ? 'emerald' : 'red', path: '/financiero' })),
      ...pipeline.map(p => ({ tipo: 'venta', label: `Oportunidad: ${p.empresa}`, monto: p.monto, date: p.createdAt, color: 'blue', path: '/ventas' })),
      ...tareas.map(t => ({ tipo: 'tarea', label: `Tarea: ${t.titulo}`, date: t.createdAt, color: 'purple', path: '/operacion' })),
      ...interacciones.map(i => ({ tipo: 'interaccion', label: `Seguimiento registrado`, date: i.createdAt, color: 'cyan', path: '/ventas' })),
    ].filter(x => x.date).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6)

    // Pending tasks
    const pendingTasks = tareas.filter(t => t.columna !== 'Completado').sort((a, b) => {
      if (a.fechaLimite && b.fechaLimite) return a.fechaLimite.localeCompare(b.fechaLimite)
      if (a.fechaLimite) return -1
      return 1
    }).slice(0, 4)

    // Setup checklist
    const setupDone = {
      saldo: saldoInicial !== 0,
      flujo: flujos.length > 0,
      pipeline: pipeline.length > 0,
      tareas: tareas.length > 0,
      kpis: kpis.length > 0,
      productos: productos.length > 0,
    }
    const setupTotal = Object.keys(setupDone).length
    const setupCompleted = Object.values(setupDone).filter(Boolean).length

    // Health score
    let healthScore = 100
    if (saldoProyectado < 0) healthScore -= 25
    if (estancadas.length > 0) healthScore -= 15
    if (tareasAtrasadas.length > 0) healthScore -= 15
    if (kpisRojos.length > 0) healthScore -= 15
    if (margenOp < 0.1 && periodos.length > 0) healthScore -= 15
    if (errores.filter(e => e.severidad === 'alta' || e.severidad === 'critica').length > 3) healthScore -= 15
    healthScore = Math.max(0, healthScore)

    return {
      saldoProyectado, pipelineTotal, estancadas, tareasAtrasadas, kpisRojos,
      utilidadOp, okrAvg, alertCount, pipeline, tareas, pipelineByStage,
      allRecent, pendingTasks, setupDone, setupTotal, setupCompleted,
      healthScore, margenOp, ingresos, flujos, productos, errores
    }
  }, [])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Buenos días' : hour < 18 ? 'Buenas tardes' : 'Buenas noches'

  const PIPELINE_STAGES = ['Prospecto', 'Contacto', 'Propuesta', 'Negociación', 'Cierre']
  const STAGE_COLORS = ['bg-slate-400', 'bg-blue-400', 'bg-purple-400', 'bg-amber-400', 'bg-emerald-400']

  const healthColor = data.healthScore >= 80 ? 'text-emerald-600' : data.healthScore >= 50 ? 'text-amber-600' : 'text-red-600'
  const healthBg = data.healthScore >= 80 ? 'from-emerald-50 to-emerald-100/50' : data.healthScore >= 50 ? 'from-amber-50 to-amber-100/50' : 'from-red-50 to-red-100/50'
  const healthRing = data.healthScore >= 80 ? 'stroke-emerald-500' : data.healthScore >= 50 ? 'stroke-amber-500' : 'stroke-red-500'
  const healthLabel = data.healthScore >= 80 ? 'Saludable' : data.healthScore >= 50 ? 'Atención' : 'En riesgo'

  const showSetup = data.setupCompleted < data.setupTotal

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-2xl font-extrabold text-ink-900 tracking-tight">{greeting}</h1>
        </div>
        <p className="text-sm text-ink-500">
          {new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* Row 1: Health Score + KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-6" data-onboarding="kpis">
        {/* Health Score */}
        <div className={`card p-5 relative overflow-hidden bg-gradient-to-br ${healthBg}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">Salud General</span>
          </div>
          <div className="flex items-center gap-4">
            {/* Ring gauge */}
            <div className="relative w-16 h-16 flex-shrink-0">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="28" fill="none" stroke="#e8ecf0" strokeWidth="5" />
                <circle cx="32" cy="32" r="28" fill="none" className={healthRing} strokeWidth="5"
                  strokeDasharray={`${(data.healthScore / 100) * 175.9} 175.9`}
                  strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`text-lg font-extrabold tabular-nums ${healthColor}`}>{data.healthScore}</span>
              </div>
            </div>
            <div>
              <div className={`text-sm font-bold ${healthColor}`}>{healthLabel}</div>
              <div className="text-[11px] text-ink-400 mt-0.5">{data.alertCount} alerta{data.alertCount !== 1 ? 's' : ''} activa{data.alertCount !== 1 ? 's' : ''}</div>
            </div>
          </div>
        </div>

        {/* 4 KPIs */}
        <StatCard label="Saldo Proyectado" value={fmt.currency(data.saldoProyectado)} icon={Wallet} color={data.saldoProyectado >= 0 ? 'profit' : 'red'} />
        <StatCard label="Pipeline" value={fmt.currency(data.pipelineTotal)} icon={TrendingUp} color="blue" subtitle={`${data.pipeline.length} oportunidades`} />
        <StatCard label="Utilidad Op." value={fmt.currency(data.utilidadOp)} icon={DollarSign} color={data.utilidadOp >= 0 ? 'emerald' : 'red'} />
        <StatCard label="OKRs" value={`${data.okrAvg.toFixed(0)}%`} icon={Target} color={data.okrAvg >= 70 ? 'emerald' : data.okrAvg >= 40 ? 'amber' : 'red'} />
      </div>

      {/* Setup Checklist (only when not done) */}
      {showSetup && (
        <div className="card p-5 mb-6 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-profit-100 flex items-center justify-center">
                <Sparkles size={14} className="text-profit-600" />
              </div>
              <h2 className="text-sm font-bold text-ink-700">Configura tu empresa</h2>
              <span className="text-xs text-ink-400 tabular-nums">{data.setupCompleted}/{data.setupTotal}</span>
            </div>
            <div className="progress-bar w-24">
              <div className="bg-profit-500" style={{ width: `${(data.setupCompleted / data.setupTotal) * 100}%` }} />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {[
              { key: 'saldo', label: 'Saldo inicial', path: '/financiero', icon: Wallet },
              { key: 'flujo', label: 'Primer movimiento', path: '/financiero', icon: DollarSign },
              { key: 'pipeline', label: 'Primera oportunidad', path: '/ventas', icon: TrendingUp },
              { key: 'productos', label: 'Un producto/servicio', path: '/financiero', icon: Package },
              { key: 'tareas', label: 'Primera tarea', path: '/operacion', icon: Settings2 },
              { key: 'kpis', label: 'Primer KPI', path: '/direccion', icon: Target },
            ].map(item => {
              const done = data.setupDone[item.key]
              const ItemIcon = item.icon
              return (
                <Link key={item.key} to={item.path}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border transition-all duration-200 ${
                    done
                      ? 'bg-emerald-50/50 border-emerald-200/50 opacity-60'
                      : 'bg-white border-surface-200 hover:border-profit-300 hover:shadow-card cursor-pointer'
                  }`}>
                  {done
                    ? <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0" />
                    : <div className="w-5 h-5 rounded-full border-2 border-surface-300 flex-shrink-0" />
                  }
                  <span className={`text-xs font-medium ${done ? 'text-ink-400 line-through' : 'text-ink-700'}`}>{item.label}</span>
                </Link>
              )
            })}
          </div>
        </div>
      )}

      {/* Alerts */}
      {data.alertCount > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center">
              <AlertTriangle size={14} className="text-amber-600" />
            </div>
            <h2 className="text-sm font-bold text-ink-700">Requiere tu atención</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.saldoProyectado < 0 && (
              <Link to="/financiero" className="alert-critical group">
                <div className="semaforo-rojo flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-sm text-red-800 font-semibold">Flujo de caja negativo</span>
                  <p className="text-xs text-red-600">{fmt.currency(data.saldoProyectado)}</p>
                </div>
                <ArrowRight size={14} className="text-red-400 group-hover:translate-x-1 transition-transform" />
              </Link>
            )}
            {data.estancadas.length > 0 && (
              <Link to="/ventas" className="alert-warning group">
                <div className="semaforo-amarillo flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-sm text-amber-800 font-semibold">{data.estancadas.length} oportunidad(es) estancadas</span>
                  <p className="text-xs text-amber-600">Sin movimiento &gt;7 días</p>
                </div>
                <ArrowRight size={14} className="text-amber-400 group-hover:translate-x-1 transition-transform" />
              </Link>
            )}
            {data.tareasAtrasadas.length > 0 && (
              <Link to="/operacion" className="alert-warning group">
                <div className="semaforo-amarillo flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-sm text-amber-800 font-semibold">{data.tareasAtrasadas.length} tarea(s) vencida(s)</span>
                  <p className="text-xs text-amber-600">Pasaron su fecha límite</p>
                </div>
                <ArrowRight size={14} className="text-amber-400 group-hover:translate-x-1 transition-transform" />
              </Link>
            )}
            {data.kpisRojos.length > 0 && (
              <Link to="/direccion" className="alert-critical group">
                <div className="semaforo-rojo flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-sm text-red-800 font-semibold">{data.kpisRojos.length} KPI(s) en rojo</span>
                  <p className="text-xs text-red-600">Métricas críticas</p>
                </div>
                <ArrowRight size={14} className="text-red-400 group-hover:translate-x-1 transition-transform" />
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Row 2: Pipeline Preview + Pending Tasks + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Pipeline mini */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-ink-700 flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-blue-100 flex items-center justify-center"><TrendingUp size={12} className="text-blue-600" /></div>
              Pipeline
            </h3>
            <Link to="/ventas" className="text-xs text-profit-600 font-semibold hover:text-profit-700 flex items-center gap-1">
              Ver todo <ChevronRight size={12} />
            </Link>
          </div>
          {data.pipeline.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-xs text-ink-400 mb-3">Sin oportunidades aún</p>
              <Link to="/ventas" className="btn-primary text-xs py-2 px-3"><Plus size={13} /> Crear primera</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {PIPELINE_STAGES.map((stage, i) => {
                const count = (data.pipelineByStage[stage] || []).length
                const monto = sumBy(data.pipelineByStage[stage] || [], 'monto')
                const pct = data.pipeline.length > 0 ? (count / data.pipeline.length) * 100 : 0
                return (
                  <div key={stage} className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${STAGE_COLORS[i]} flex-shrink-0`} />
                    <span className="text-xs text-ink-600 w-24 truncate">{stage}</span>
                    <div className="flex-1 h-2 bg-surface-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${STAGE_COLORS[i]} transition-all duration-500`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[11px] font-bold text-ink-600 tabular-nums w-6 text-right">{count}</span>
                    <span className="text-[10px] text-ink-400 font-mono tabular-nums w-16 text-right">{fmt.currency(monto)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Pending tasks */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-ink-700 flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-purple-100 flex items-center justify-center"><Settings2 size={12} className="text-purple-600" /></div>
              Tareas pendientes
            </h3>
            <Link to="/operacion" className="text-xs text-profit-600 font-semibold hover:text-profit-700 flex items-center gap-1">
              Ver todo <ChevronRight size={12} />
            </Link>
          </div>
          {data.pendingTasks.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-xs text-ink-400 mb-3">Sin tareas pendientes</p>
              <Link to="/operacion" className="btn-primary text-xs py-2 px-3"><Plus size={13} /> Crear tarea</Link>
            </div>
          ) : (
            <div className="space-y-1.5">
              {data.pendingTasks.map(task => {
                const vencida = task.fechaLimite && task.fechaLimite < new Date().toISOString().split('T')[0]
                return (
                  <Link key={task.id} to="/operacion" className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-50 transition-colors group">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      task.prioridad === 'alta' ? 'bg-red-400' : task.prioridad === 'media' ? 'bg-amber-400' : 'bg-slate-300'
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-ink-700 truncate">{task.titulo}</p>
                      {task.fechaLimite && (
                        <p className={`text-[10px] flex items-center gap-1 mt-0.5 ${vencida ? 'text-red-500 font-semibold' : 'text-ink-400'}`}>
                          <Clock size={9} /> {fmt.dateShort(task.fechaLimite)} {vencida && '(vencida)'}
                        </p>
                      )}
                    </div>
                    <span className="badge-gray text-[10px]">{task.columna}</span>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Recent activity */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-ink-700 flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-cyan-100 flex items-center justify-center"><Activity size={12} className="text-cyan-600" /></div>
              Actividad reciente
            </h3>
          </div>
          {data.allRecent.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-xs text-ink-400">Registra datos para ver tu actividad aquí</p>
            </div>
          ) : (
            <div className="space-y-1">
              {data.allRecent.map((item, i) => {
                const colors = { emerald: 'bg-emerald-100 text-emerald-600', red: 'bg-red-100 text-red-600', blue: 'bg-blue-100 text-blue-600', purple: 'bg-purple-100 text-purple-600', cyan: 'bg-cyan-100 text-cyan-600' }
                return (
                  <Link key={i} to={item.path} className="flex items-center gap-3 p-2 rounded-xl hover:bg-surface-50 transition-colors">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${colors[item.color] || colors.blue}`}>
                      <div className="w-1.5 h-1.5 rounded-full bg-current" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-ink-700 truncate">{item.label}</p>
                      <p className="text-[10px] text-ink-400">{fmt.timeAgo(item.date)}</p>
                    </div>
                    {item.monto > 0 && (
                      <span className="text-[11px] font-mono font-bold text-ink-600 tabular-nums">{fmt.currency(item.monto)}</span>
                    )}
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-lg bg-profit-100 flex items-center justify-center">
          <Zap size={14} className="text-profit-600" />
        </div>
        <h2 className="text-sm font-bold text-ink-700">Acciones rápidas</h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        {[
          { path: '/financiero', label: 'Registrar movimiento', icon: DollarSign, bg: 'from-emerald-500 to-emerald-600' },
          { path: '/ventas', label: 'Nueva oportunidad', icon: TrendingUp, bg: 'from-blue-500 to-blue-600' },
          { path: '/operacion', label: 'Crear tarea', icon: Settings2, bg: 'from-purple-500 to-purple-600' },
          { path: '/financiero', label: 'Agregar producto', icon: Package, bg: 'from-amber-500 to-amber-600' },
          { path: '/direccion', label: 'Definir KPI', icon: Target, bg: 'from-cyan-500 to-cyan-600' },
          { path: '/inteligencia', label: 'Ver insights', icon: Brain, bg: 'from-rose-500 to-rose-600' },
        ].map(action => {
          const ActionIcon = action.icon
          return (
            <Link key={action.label} to={action.path}
              className="card card-hover p-4 flex flex-col items-center text-center gap-2.5 group">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${action.bg} flex items-center justify-center
                shadow-sm group-hover:shadow-md group-hover:scale-110 transition-all duration-200`}>
                <ActionIcon size={18} className="text-white" />
              </div>
              <span className="text-xs font-semibold text-ink-600 group-hover:text-ink-800 leading-tight">{action.label}</span>
            </Link>
          )
        })}
      </div>

      {/* Modules grid */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-lg bg-surface-200 flex items-center justify-center">
          <BarChart3 size={14} className="text-ink-500" />
        </div>
        <h2 className="text-sm font-bold text-ink-700">Todos los módulos</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { path: '/financiero', key: 'financiero', label: 'Control Financiero', icon: DollarSign, desc: 'Flujo de caja, P&L, márgenes', stat: fmt.currency(data.saldoProyectado), statLabel: 'Saldo proyectado', color: data.saldoProyectado >= 0 ? 'text-emerald-600' : 'text-red-600' },
          { path: '/ventas', key: 'ventas', label: 'Ventas', icon: TrendingUp, desc: 'Pipeline, leads, seguimiento', stat: fmt.currency(data.pipelineTotal), statLabel: 'Pipeline total', color: 'text-blue-600' },
          { path: '/operacion', key: 'operacion', label: 'Operación', icon: Settings2, desc: 'Kanban, procesos, checklists', stat: data.tareasAtrasadas.length, statLabel: 'Tareas vencidas', color: data.tareasAtrasadas.length > 0 ? 'text-red-600' : 'text-emerald-600' },
          { path: '/rrhh', key: 'rrhh', label: 'Recursos Humanos', icon: Users, desc: 'Puestos, evaluaciones, costos', stat: '—', statLabel: '', color: 'text-ink-600' },
          { path: '/direccion', key: 'direccion', label: 'Dirección', icon: Compass, desc: 'KPIs, OKRs, semáforo', stat: data.kpisRojos.length, statLabel: 'KPIs en rojo', color: data.kpisRojos.length > 0 ? 'text-red-600' : 'text-emerald-600' },
          { path: '/inteligencia', key: 'inteligencia', label: 'Inteligencia', icon: Brain, desc: 'Alertas, simulaciones, insights', stat: data.alertCount, statLabel: 'Alertas', color: data.alertCount > 0 ? 'text-amber-600' : 'text-emerald-600' },
        ].map(mod => {
          const Icon = mod.icon
          const mc = moduleColors[mod.key]
          return (
            <Link key={mod.path} to={mod.path} className="card card-hover p-5 group relative overflow-hidden">
              <div className={`absolute inset-0 bg-gradient-to-br ${mc.bg} opacity-0 group-hover:opacity-[0.03] transition-opacity duration-300`} />
              <div className="relative">
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${mc.bg} flex items-center justify-center
                    shadow-sm group-hover:shadow-md transition-all duration-300 group-hover:scale-105`}>
                    <Icon size={20} className="text-white" />
                  </div>
                  <ArrowUpRight size={16} className="text-ink-300 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200" />
                </div>
                <h3 className="text-sm font-bold text-ink-800 group-hover:text-ink-900">{mod.label}</h3>
                <p className="text-xs text-ink-500 mt-0.5">{mod.desc}</p>
                {mod.statLabel && (
                  <div className="mt-3 pt-3 border-t border-surface-200/60 flex items-center justify-between">
                    <span className="text-[11px] text-ink-400 font-medium">{mod.statLabel}</span>
                    <span className={`text-sm font-bold tabular-nums ${mod.color}`}>{mod.stat}</span>
                  </div>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
