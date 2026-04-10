import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

const colorConfig = {
  profit: { bg: 'bg-stat-green', icon: 'bg-emerald-100 text-emerald-600 ring-emerald-200/50', glow: 'shadow-glow-green' },
  red: { bg: 'bg-stat-red', icon: 'bg-red-100 text-red-600 ring-red-200/50', glow: 'shadow-glow-red' },
  amber: { bg: 'bg-stat-amber', icon: 'bg-amber-100 text-amber-600 ring-amber-200/50', glow: 'shadow-glow-amber' },
  blue: { bg: 'bg-stat-blue', icon: 'bg-blue-100 text-blue-600 ring-blue-200/50', glow: 'shadow-glow-blue' },
  emerald: { bg: 'bg-stat-green', icon: 'bg-emerald-100 text-emerald-600 ring-emerald-200/50', glow: 'shadow-glow-green' },
}

export default function StatCard({ label, value, subtitle, trend, trendLabel, icon: Icon, color = 'profit' }) {
  const c = colorConfig[color] || colorConfig.profit

  return (
    <div className="card card-hover p-5 relative overflow-hidden group">
      {/* Subtle background gradient */}
      <div className={`absolute inset-0 opacity-40 ${c.bg}`} />

      <div className="relative">
        <div className="flex items-start justify-between mb-3">
          <span className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">{label}</span>
          {Icon && (
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ring-1 ${c.icon}
              transition-transform duration-300 group-hover:scale-110`}>
              <Icon size={18} />
            </div>
          )}
        </div>
        <div className="text-2xl font-extrabold text-ink-900 tracking-tight animate-counter">{value}</div>
        <div className="flex items-center gap-2 mt-1.5">
          {trend != null && (
            <span className={`inline-flex items-center gap-0.5 text-xs font-semibold
              ${trend > 0 ? 'text-emerald-600' : trend < 0 ? 'text-red-600' : 'text-ink-400'}`}>
              {trend > 0 ? <TrendingUp size={13} /> : trend < 0 ? <TrendingDown size={13} /> : <Minus size={13} />}
              {trend > 0 ? '+' : ''}{typeof trend === 'number' ? `${(trend * 100).toFixed(1)}%` : trend}
            </span>
          )}
          {(subtitle || trendLabel) && <span className="text-xs text-ink-400">{trendLabel || subtitle}</span>}
        </div>
      </div>
    </div>
  )
}
