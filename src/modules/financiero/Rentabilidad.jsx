import { useMemo } from 'react'
import { AlertTriangle, CheckCircle2, TrendingDown, Shield } from 'lucide-react'
import { createStore } from '../../data/store'
import { fmt, sumBy } from '../../utils/helpers'

const flujoCajaStore = createStore('flujo_caja')
const resultadosStore = createStore('estado_resultados')
const margenStore = createStore('margen_producto')
const peqStore = createStore('punto_equilibrio')

export default function Rentabilidad() {
  const alertas = useMemo(() => {
    const alerts = []

    const flujos = flujoCajaStore.getAll()
    const saldoInicial = Number(localStorage.getItem('p120_erp_flujo_saldo_inicial') || 0)
    const cobros = sumBy(flujos.filter(f => f.tipo === 'cobro'), 'monto')
    const pagos = sumBy(flujos.filter(f => f.tipo === 'pago'), 'monto')
    const saldoProyectado = saldoInicial + cobros - pagos
    if (saldoProyectado < 0) {
      alerts.push({ tipo: 'critico', titulo: 'Flujo de caja negativo', desc: `Saldo proyectado: ${fmt.currency(saldoProyectado)}. Riesgo de no cubrir obligaciones.`, icon: TrendingDown })
    }

    const productos = margenStore.getAll()
    const prodNegativos = productos.filter(p => p.precioVenta - p.costoUnitario < 0)
    if (prodNegativos.length > 0) {
      alerts.push({ tipo: 'critico', titulo: `${prodNegativos.length} producto(s) con margen negativo`, desc: `Estás perdiendo dinero vendiendo: ${prodNegativos.map(p => p.nombre).join(', ')}`, icon: AlertTriangle })
    }

    const resultados = resultadosStore.getAll()
    const periodos = [...new Set(resultados.map(r => r.periodo))].sort().reverse()
    if (periodos.length > 0) {
      const ultimo = periodos[0]
      const rows = resultados.filter(r => r.periodo === ultimo)
      const ingresos = sumBy(rows.filter(r => r.tipo === 'ingreso'), 'monto')
      const costos = sumBy(rows.filter(r => r.tipo === 'costo_directo'), 'monto')
      const gastos = sumBy(rows.filter(r => r.tipo === 'gasto_operativo'), 'monto')
      const utilidadOp = ingresos - costos - gastos
      const margenOp = ingresos > 0 ? utilidadOp / ingresos : 0
      if (utilidadOp < 0) {
        alerts.push({ tipo: 'critico', titulo: 'Utilidad operativa negativa', desc: `Periodo ${ultimo}: ${fmt.currency(utilidadOp)} (margen ${fmt.percent(margenOp)})`, icon: TrendingDown })
      } else if (margenOp < 0.1) {
        alerts.push({ tipo: 'alerta', titulo: 'Margen operativo bajo', desc: `Periodo ${ultimo}: ${fmt.percent(margenOp)} — riesgo de pérdida ante cualquier imprevisto`, icon: AlertTriangle })
      }

      if (periodos.length >= 2) {
        const anterior = periodos[1]
        const rowsAnt = resultados.filter(r => r.periodo === anterior)
        const ingAnt = sumBy(rowsAnt.filter(r => r.tipo === 'ingreso'), 'monto')
        const cosAnt = sumBy(rowsAnt.filter(r => r.tipo === 'costo_directo'), 'monto')
        const gasAnt = sumBy(rowsAnt.filter(r => r.tipo === 'gasto_operativo'), 'monto')
        const utilAnt = ingAnt - cosAnt - gasAnt
        if (utilAnt > 0 && utilidadOp < utilAnt) {
          const caida = (utilidadOp - utilAnt) / utilAnt
          if (caida < -0.15) {
            alerts.push({ tipo: 'alerta', titulo: 'Caída de utilidad vs periodo anterior', desc: `${fmt.percent(caida)} de caída (${fmt.currency(utilAnt)} → ${fmt.currency(utilidadOp)})`, icon: TrendingDown })
          }
        }
      }
    }

    const costosFijos = peqStore.getAll()
    const totalFijos = sumBy(costosFijos, 'montoMensual')
    if (periodos.length > 0 && totalFijos > 0) {
      const ultimo = periodos[0]
      const ingresos = sumBy(resultados.filter(r => r.periodo === ultimo && r.tipo === 'ingreso'), 'monto')
      if (ingresos > 0 && totalFijos / ingresos > 0.7) {
        alerts.push({ tipo: 'alerta', titulo: 'Costos fijos representan >70% de ingresos', desc: `Costos fijos: ${fmt.currency(totalFijos)} vs Ingresos: ${fmt.currency(ingresos)}`, icon: AlertTriangle })
      }
    }

    return alerts
  }, [])

  const criticos = alertas.filter(a => a.tipo === 'critico')
  const warnings = alertas.filter(a => a.tipo === 'alerta')

  return (
    <div>
      {/* Health Score */}
      <div className="card p-6 mb-6">
        <div className="flex items-center gap-5">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center
            ${criticos.length > 0 ? 'bg-gradient-to-br from-red-100 to-red-50 ring-1 ring-red-200' :
              warnings.length > 0 ? 'bg-gradient-to-br from-amber-100 to-amber-50 ring-1 ring-amber-200' :
              'bg-gradient-to-br from-emerald-100 to-emerald-50 ring-1 ring-emerald-200'}`}>
            <Shield size={28} className={criticos.length > 0 ? 'text-red-600' : warnings.length > 0 ? 'text-amber-600' : 'text-emerald-600'} />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-ink-900">
              {criticos.length > 0 ? 'Riesgo Alto' : warnings.length > 0 ? 'Atención Requerida' : 'Salud Financiera OK'}
            </h3>
            <p className="text-sm text-ink-500">
              {alertas.length === 0
                ? 'No se detectaron riesgos financieros con los datos actuales.'
                : `${criticos.length} alerta(s) crítica(s), ${warnings.length} advertencia(s)`}
            </p>
          </div>
        </div>
      </div>

      {alertas.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto mb-4 animate-float">
            <CheckCircle2 size={32} className="text-emerald-500" />
          </div>
          <h3 className="text-base font-bold text-ink-800">Todo en orden</h3>
          <p className="text-sm text-ink-500 mt-1.5">Agrega datos en las otras pestañas para que el sistema genere alertas automáticas</p>
        </div>
      ) : (
        <div className="space-y-3">
          {alertas.map((a, idx) => {
            const Icon = a.icon
            const isCrit = a.tipo === 'critico'
            return (
              <div key={idx} className={`flex items-start gap-4 p-5 rounded-2xl border transition-all duration-200 hover:shadow-card-hover
                ${isCrit ? 'bg-gradient-to-r from-red-50 to-red-50/30 border-red-200' : 'bg-gradient-to-r from-amber-50 to-amber-50/30 border-amber-200'}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isCrit ? 'bg-red-100 ring-1 ring-red-200' : 'bg-amber-100 ring-1 ring-amber-200'}`}>
                  <Icon size={20} className={isCrit ? 'text-red-600' : 'text-amber-600'} />
                </div>
                <div className="flex-1">
                  <h4 className={`text-sm font-bold ${isCrit ? 'text-red-800' : 'text-amber-800'}`}>{a.titulo}</h4>
                  <p className={`text-xs mt-0.5 ${isCrit ? 'text-red-600' : 'text-amber-600'}`}>{a.desc}</p>
                </div>
                <span className={`flex-shrink-0 text-[10px] font-bold px-3 py-1.5 rounded-lg uppercase tracking-wider
                  ${isCrit ? 'bg-red-200/60 text-red-800' : 'bg-amber-200/60 text-amber-800'}`}>
                  {isCrit ? 'Crítico' : 'Atención'}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
