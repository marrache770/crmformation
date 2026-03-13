import { useEffect } from 'react'
import { CheckCircle, AlertCircle, XCircle } from 'lucide-react'

type ToastType = 'success' | 'error' | 'info'

type Props = {
  message: string
  type?: ToastType
  onClose: () => void
  duration?: number
}

export function Toast({ message, type = 'success', onClose, duration = 3500 }: Props) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onClose, duration)
    return () => clearTimeout(t)
  }, [message, duration, onClose])

  if (!message) return null

  const icons = {
    success: <CheckCircle size={20} className="shrink-0 text-green-600 dark:text-green-400" />,
    error: <XCircle size={20} className="shrink-0 text-red-600 dark:text-red-400" />,
    info: <AlertCircle size={20} className="shrink-0 text-blue-600 dark:text-blue-400" />
  }

  return (
    <div
      role="alert"
      className="fixed bottom-6 left-4 right-4 z-[100] flex items-center gap-3 rounded-lg border border-[var(--border)] bg-white px-4 py-3 shadow-lg dark:bg-slate-800 sm:left-auto sm:right-6 sm:max-w-sm"
      style={{ 
        bottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))'
      }}
    >
      {icons[type]}
      <p className="flex-1 text-sm font-medium text-[var(--text)]">{message}</p>
    </div>
  )
}
