import { ChevronRight } from 'lucide-react'

export default function Tabs({ tabs, active, onChange }) {
  // If tabs have icons, use the rich visual layout
  const hasIcons = tabs.some(t => t.icon)

  if (hasIcons) {
    return (
      <div className="mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {tabs.map(tab => {
            const Icon = tab.icon
            const isActive = active === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => onChange(tab.id)}
                className={`group relative text-left p-3.5 rounded-2xl border-2 transition-all duration-200 ${
                  isActive
                    ? 'bg-white border-profit-400/50 shadow-elevated ring-1 ring-profit-400/10'
                    : 'bg-white/50 border-transparent hover:bg-white hover:border-surface-300/60 hover:shadow-card'
                }`}
              >
                <div className="flex items-start gap-3">
                  {Icon && (
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                      isActive
                        ? `bg-gradient-to-br ${tab.color || 'from-profit-500 to-profit-600'} text-white shadow-sm`
                        : 'bg-surface-100 text-ink-400 group-hover:bg-surface-200'
                    }`}>
                      <Icon size={17} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm font-bold truncate transition-colors ${
                      isActive ? 'text-ink-900' : 'text-ink-600 group-hover:text-ink-800'
                    }`}>
                      {tab.label}
                    </div>
                    {tab.desc && (
                      <div className={`text-[11px] mt-0.5 truncate transition-colors ${
                        isActive ? 'text-ink-500' : 'text-ink-400'
                      }`}>
                        {tab.desc}
                      </div>
                    )}
                  </div>
                </div>

                {/* Active indicator */}
                {isActive && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-profit-500 rounded-t-full" />
                )}

                {/* Count badge */}
                {tab.count != null && (
                  <span className={`absolute top-2.5 right-2.5 text-[10px] tabular-nums font-bold px-1.5 py-0.5 rounded-md ${
                    isActive ? 'bg-profit-100 text-profit-700' : 'bg-surface-100 text-ink-400'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  // Fallback to simple pill tabs for basic usage
  return (
    <div className="flex items-center gap-1 p-1 bg-surface-100/80 rounded-2xl border border-surface-200/60 w-fit mb-6 overflow-x-auto backdrop-blur-sm">
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`relative px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
            active === tab.id
              ? 'bg-white text-ink-900 shadow-elevated'
              : 'text-ink-500 hover:text-ink-700 hover:bg-white/50'
          }`}
        >
          {tab.label}
          {tab.count != null && (
            <span className={`ml-1.5 text-[11px] tabular-nums ${
              active === tab.id ? 'text-profit-600 font-bold' : 'text-ink-400'
            }`}>
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
