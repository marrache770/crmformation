import { Button } from './ui/Button'

type Props = {
  open: boolean
  onClose: () => void
  title?: string
  message?: string
  onContinue?: () => void
}

export function FeedbackModal({
  open,
  onClose,
  title = 'Module terminé',
  message = 'Félicitations ! Vous avez terminé ce module.',
  onContinue
}: Props) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-slate-800">
        <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
          {title}
        </h3>
        <p className="text-slate-600 dark:text-slate-400 mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={onClose}>
            Fermer
          </Button>
          {onContinue ? (
            <Button onClick={onContinue}>Continuer</Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
