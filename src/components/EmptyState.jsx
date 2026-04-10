import { Plus, ArrowRight } from 'lucide-react'

export default function EmptyState({ icon: Icon, title, description, actionLabel, onAction, tip }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-surface-100 to-surface-200 flex items-center justify-center mb-5
        ring-1 ring-surface-300/50 animate-float">
        <Icon size={28} className="text-ink-400" />
      </div>
      <h3 className="text-base font-bold text-ink-800 mb-1.5">{title}</h3>
      <p className="text-sm text-ink-500 text-center max-w-sm mb-2 leading-relaxed">{description}</p>

      {/* Contextual tip */}
      {tip && (
        <div className="flex items-center gap-2 mt-1 mb-5 px-4 py-2 rounded-xl bg-blue-50 border border-blue-100">
          <ArrowRight size={13} className="text-blue-500 flex-shrink-0" />
          <span className="text-xs text-blue-700">{tip}</span>
        </div>
      )}

      {actionLabel && (
        <button onClick={onAction} className="btn-primary mt-3">
          <Plus size={16} /> {actionLabel}
        </button>
      )}
    </div>
  )
}
