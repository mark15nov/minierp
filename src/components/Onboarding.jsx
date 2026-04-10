import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Zap, DollarSign, TrendingUp, Settings2, Users, Compass, Brain,
  ArrowRight, ArrowLeft, CheckCircle2, X, LayoutDashboard,
  Wallet, Plus, Target, ChevronRight
} from 'lucide-react'

const STORAGE_KEY = 'p120_erp_onboarding_step'

const steps = [
  {
    id: 'welcome',
    route: '/',
    position: 'center',
    icon: Zap,
    iconBg: 'from-profit-400 to-emerald-500',
    title: 'Bienvenido a Profit120',
    body: 'Te voy a dar un recorrido rápido por tu sistema de control operativo. Son solo 6 pasos.',
    action: 'Vamos',
  },
  {
    id: 'dashboard',
    route: '/',
    position: 'top-left',
    target: 'kpis',
    icon: LayoutDashboard,
    iconBg: 'from-blue-500 to-blue-600',
    title: 'Tu Dashboard',
    body: 'Aquí arriba ves los 4 indicadores más importantes de tu empresa de un vistazo. Se actualizan automáticamente con los datos que registres.',
    action: 'Siguiente',
  },
  {
    id: 'financiero',
    route: '/financiero',
    position: 'top-center',
    icon: DollarSign,
    iconBg: 'from-emerald-500 to-emerald-600',
    title: 'Control Financiero',
    body: 'Aquí registras tus cobros y pagos, ves tu estado de resultados, analizas márgenes y recibes alertas si algo va mal. Empieza registrando tu saldo inicial.',
    action: 'Siguiente',
    hint: 'Cada tarjeta de arriba es una herramienta diferente. Haz click en cualquiera para usarla.',
  },
  {
    id: 'ventas',
    route: '/ventas',
    position: 'top-center',
    icon: TrendingUp,
    iconBg: 'from-blue-500 to-blue-600',
    title: 'Ventas',
    body: 'Tu pipeline de ventas en un tablero visual. Arrastra oportunidades entre etapas, califica leads automáticamente y lleva el seguimiento de cada prospecto.',
    action: 'Siguiente',
    hint: 'Haz click en "Pipeline" para ver el tablero tipo Kanban de tus oportunidades.',
  },
  {
    id: 'operacion',
    route: '/operacion',
    position: 'top-center',
    icon: Settings2,
    iconBg: 'from-purple-500 to-purple-600',
    title: 'Operación',
    body: 'Organiza tus tareas en un Kanban, documenta procesos, usa checklists de cumplimiento y mide tiempos de ejecución.',
    action: 'Siguiente',
  },
  {
    id: 'inteligencia',
    route: '/inteligencia',
    position: 'top-center',
    icon: Brain,
    iconBg: 'from-rose-500 to-rose-600',
    title: 'Inteligencia',
    body: 'El sistema analiza todos tus datos y te genera alertas automáticas, recomendaciones accionables y simulaciones "¿qué pasaría si...?".',
    action: 'Siguiente',
  },
  {
    id: 'done',
    route: '/',
    position: 'center',
    icon: CheckCircle2,
    iconBg: 'from-profit-400 to-emerald-500',
    title: '¡Listo! Ya conoces tu sistema',
    body: 'Empieza registrando tu saldo en Control Financiero y tus oportunidades en Ventas. El dashboard se llenará solo. Si necesitas volver a ver este tour, búscalo en el menú lateral.',
    action: 'Comenzar a usar Profit120',
  },
]

export default function Onboarding() {
  const [currentStep, setCurrentStep] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'done') return
    if (saved) {
      setCurrentStep(Number(saved))
    } else {
      setCurrentStep(0)
    }
  }, [])

  const goNext = useCallback(() => {
    const next = currentStep + 1
    if (next >= steps.length) {
      localStorage.setItem(STORAGE_KEY, 'done')
      setCurrentStep(null)
      navigate('/')
      return
    }
    setCurrentStep(next)
    localStorage.setItem(STORAGE_KEY, String(next))
    if (steps[next].route !== location.pathname) {
      navigate(steps[next].route)
    }
  }, [currentStep, navigate, location.pathname])

  const goBack = useCallback(() => {
    if (currentStep <= 0) return
    const prev = currentStep - 1
    setCurrentStep(prev)
    localStorage.setItem(STORAGE_KEY, String(prev))
    if (steps[prev].route !== location.pathname) {
      navigate(steps[prev].route)
    }
  }, [currentStep, navigate, location.pathname])

  const skip = () => {
    localStorage.setItem(STORAGE_KEY, 'done')
    setCurrentStep(null)
  }

  if (currentStep == null) return null

  const step = steps[currentStep]
  const Icon = step.icon
  const isCenter = step.position === 'center'
  const isFirst = currentStep === 0
  const isLast = currentStep === steps.length - 1
  const progress = ((currentStep + 1) / steps.length) * 100

  // Center modal (welcome + done)
  if (isCenter) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-navy-900/70 backdrop-blur-sm animate-fade-in" onClick={skip} />
        <div className="relative bg-white rounded-3xl shadow-modal w-full max-w-md animate-slide-up overflow-hidden">
          {/* Progress bar */}
          <div className="h-1 bg-surface-100">
            <div className="h-full bg-profit-500 transition-all duration-500 rounded-r-full" style={{ width: `${progress}%` }} />
          </div>

          <div className="p-8 text-center">
            <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${step.iconBg} flex items-center justify-center mx-auto mb-5 shadow-lg`}>
              <Icon size={32} className="text-white" />
            </div>
            <h2 className="text-xl font-extrabold text-ink-900 mb-2">{step.title}</h2>
            <p className="text-sm text-ink-500 leading-relaxed mb-8">{step.body}</p>

            <div className="flex flex-col gap-3">
              <button onClick={goNext} className="btn-primary w-full justify-center py-3 text-base">
                {step.action} <ArrowRight size={16} />
              </button>
              {!isLast && (
                <button onClick={skip} className="text-xs text-ink-400 hover:text-ink-600 transition-colors">
                  Saltar tutorial
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Floating tooltip (in-page steps)
  return (
    <>
      {/* Subtle backdrop overlay */}
      <div className="fixed inset-0 z-[90] bg-navy-900/20 backdrop-blur-[1px] animate-fade-in pointer-events-none" />

      {/* Floating guide card */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-lg px-4 animate-slide-up">
        <div className="bg-white rounded-2xl shadow-modal border border-surface-200/50 overflow-hidden">
          {/* Progress bar */}
          <div className="h-1 bg-surface-100">
            <div className="h-full bg-profit-500 transition-all duration-500 rounded-r-full" style={{ width: `${progress}%` }} />
          </div>

          <div className="p-5">
            <div className="flex items-start gap-4">
              {/* Icon */}
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${step.iconBg} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                <Icon size={22} className="text-white" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-sm font-bold text-ink-900">{step.title}</h3>
                  <span className="text-[10px] text-ink-400 font-mono tabular-nums">{currentStep + 1}/{steps.length}</span>
                </div>
                <p className="text-xs text-ink-500 leading-relaxed">{step.body}</p>

                {/* Hint */}
                {step.hint && (
                  <div className="flex items-center gap-2 mt-2.5 px-3 py-2 rounded-xl bg-profit-50 border border-profit-100">
                    <ChevronRight size={12} className="text-profit-500 flex-shrink-0" />
                    <span className="text-[11px] text-profit-700 font-medium">{step.hint}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-surface-100">
              <div className="flex items-center gap-2">
                {currentStep > 0 && (
                  <button onClick={goBack} className="btn-ghost text-xs gap-1">
                    <ArrowLeft size={13} /> Anterior
                  </button>
                )}
                <button onClick={skip} className="text-[11px] text-ink-400 hover:text-ink-600 transition-colors px-2 py-1">
                  Saltar
                </button>
              </div>
              <button onClick={goNext} className="btn-primary text-xs py-2 px-4 gap-1">
                {step.action} <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
