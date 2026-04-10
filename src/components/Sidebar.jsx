import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, DollarSign, TrendingUp, Settings2, Users, Compass, Brain,
  ChevronLeft, ChevronRight, Zap, Search, Command, Sparkles, HelpCircle
} from 'lucide-react'
import { useState } from 'react'

const modules = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, desc: 'Vista general' },
  { type: 'divider', label: 'Módulos' },
  { path: '/financiero', label: 'Financiero', icon: DollarSign, desc: 'Flujo y márgenes', accent: 'emerald' },
  { path: '/ventas', label: 'Ventas', icon: TrendingUp, desc: 'Pipeline y leads', accent: 'blue' },
  { path: '/operacion', label: 'Operación', icon: Settings2, desc: 'Procesos y tareas', accent: 'purple' },
  { path: '/rrhh', label: 'RRHH', icon: Users, desc: 'Equipo y talento', accent: 'amber' },
  { type: 'divider', label: 'Estrategia' },
  { path: '/direccion', label: 'Dirección', icon: Compass, desc: 'KPIs y OKRs', accent: 'cyan' },
  { path: '/inteligencia', label: 'Inteligencia', icon: Brain, desc: 'Insights y alertas', accent: 'rose' },
]

const accentColors = {
  emerald: { active: 'text-emerald-400', glow: 'shadow-[0_0_12px_rgba(52,211,153,0.3)]', bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/20' },
  blue: { active: 'text-blue-400', glow: 'shadow-[0_0_12px_rgba(96,165,250,0.3)]', bg: 'bg-blue-500/10', ring: 'ring-blue-500/20' },
  purple: { active: 'text-purple-400', glow: 'shadow-[0_0_12px_rgba(168,85,247,0.3)]', bg: 'bg-purple-500/10', ring: 'ring-purple-500/20' },
  amber: { active: 'text-amber-400', glow: 'shadow-[0_0_12px_rgba(251,191,36,0.3)]', bg: 'bg-amber-500/10', ring: 'ring-amber-500/20' },
  cyan: { active: 'text-cyan-400', glow: 'shadow-[0_0_12px_rgba(34,211,238,0.3)]', bg: 'bg-cyan-500/10', ring: 'ring-cyan-500/20' },
  rose: { active: 'text-rose-400', glow: 'shadow-[0_0_12px_rgba(251,113,133,0.3)]', bg: 'bg-rose-500/10', ring: 'ring-rose-500/20' },
}

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()

  return (
    <aside className={`fixed left-0 top-0 h-screen flex flex-col z-40 transition-all duration-300 ease-out
      bg-sidebar-gradient border-r border-white/[0.06]
      ${collapsed ? 'w-[72px]' : 'w-[264px]'}`}
    >
      {/* Logo */}
      <div className={`flex items-center h-16 px-4 ${collapsed ? 'justify-center' : 'gap-3'}`}>
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-profit-400 to-emerald-500 flex items-center justify-center flex-shrink-0 shadow-glow-green">
          <Zap size={18} className="text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="text-sm font-bold text-white tracking-tight">Profit<span className="text-profit-400">120</span></div>
            <div className="text-[10px] text-white/30 font-medium uppercase tracking-[0.2em]">Control Operativo</div>
          </div>
        )}
      </div>

      {/* Search hint */}
      {!collapsed && (
        <div className="mx-3 mb-1">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06]
            text-white/30 text-xs cursor-default">
            <Search size={13} />
            <span className="flex-1">Buscar...</span>
            <kbd className="px-1.5 py-0.5 rounded-md bg-white/[0.06] text-[10px] font-mono">
              <Command size={9} className="inline" />K
            </kbd>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 py-2 px-2.5 space-y-0.5 overflow-y-auto">
        {modules.map((item, idx) => {
          if (item.type === 'divider') {
            return (
              <div key={idx} className="pt-4 pb-1.5 px-3">
                {!collapsed && (
                  <span className="text-[10px] font-semibold text-white/20 uppercase tracking-[0.15em]">{item.label}</span>
                )}
                {collapsed && <div className="h-px bg-white/[0.06] mx-1" />}
              </div>
            )
          }

          const Icon = item.icon
          const isActive = item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path)
          const accent = item.accent ? accentColors[item.accent] : null

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                transition-all duration-200 relative
                ${isActive
                  ? `bg-white/[0.08] ${accent ? accent.active : 'text-profit-400'}`
                  : 'text-white/50 hover:bg-white/[0.04] hover:text-white/80'
                }
                ${collapsed ? 'justify-center' : ''}`}
              title={collapsed ? item.label : undefined}
            >
              {/* Active indicator bar */}
              {isActive && (
                <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full
                  ${accent ? `bg-current ${accent.glow}` : 'bg-profit-400 shadow-[0_0_12px_rgba(34,197,94,0.3)]'}`} />
              )}

              <div className={`flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0 transition-all duration-200
                ${isActive
                  ? `${accent ? accent.bg : 'bg-profit-500/10'} ring-1 ${accent ? accent.ring : 'ring-profit-500/20'}`
                  : 'group-hover:bg-white/[0.04]'
                }`}>
                <Icon size={17} className={`transition-colors ${isActive ? '' : 'text-white/40 group-hover:text-white/70'}`} />
              </div>

              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <span className="block truncate">{item.label}</span>
                  {item.desc && !isActive && (
                    <span className="block text-[10px] text-white/20 truncate">{item.desc}</span>
                  )}
                </div>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Bottom section */}
      <div className="p-3 border-t border-white/[0.06]">
        {/* Tutorial button */}
        {!collapsed && (
          <button
            onClick={() => { localStorage.removeItem('p120_erp_onboarding_step'); window.location.href = '/' }}
            className="w-full flex items-center gap-2.5 px-3 py-2 mb-2 rounded-xl bg-white/[0.03]
              text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition-all duration-200 text-xs"
          >
            <HelpCircle size={15} />
            <span>Ver tutorial</span>
          </button>
        )}

        {/* User avatar placeholder */}
        {!collapsed && (
          <div className="flex items-center gap-3 px-2 py-2 mb-2 rounded-xl bg-white/[0.03]">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-profit-400/20 to-emerald-400/20 flex items-center justify-center ring-1 ring-white/10">
              <span className="text-xs font-bold text-profit-400">P</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white/70 truncate">Mi Empresa</div>
              <div className="text-[10px] text-white/25">Plan Pro</div>
            </div>
          </div>
        )}

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-white/25
            hover:text-white/50 hover:bg-white/[0.04] transition-all duration-200 text-xs"
        >
          {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span>Colapsar</span></>}
        </button>
      </div>
    </aside>
  )
}
