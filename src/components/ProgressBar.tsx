type Props = { completed: number; total: number; className?: string; theme?: 'default' | 'fruit' }

export function ProgressBar({ completed, total, className = '', theme = 'default' }: Props) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0
  const barClass = theme === 'fruit'
    ? 'h-full rounded-full transition-all duration-300 bg-[var(--fruit-accent)]'
    : 'h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-300'
  const textClass = theme === 'fruit'
    ? 'flex justify-between text-sm mb-1 text-[var(--fruit-text-soft)]'
    : 'flex justify-between text-sm text-slate-600 dark:text-slate-400 mb-1'
  return (
    <div className={`w-full ${className}`}>
      <div className={textClass}>
        <span>Progression</span>
        <span>{completed} / {total} ({pct}%)</span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
        <div className={barClass} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
