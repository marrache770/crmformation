import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useCandidat } from '../../contexts/CandidatContext'
import { getCandidatModules } from '../../lib/api'
import { Button } from '../../components/ui/Button'
import { CheckCircle2, ChevronRight, LogOut } from 'lucide-react'

export function ModulesList() {
  const navigate = useNavigate()
  const { candidat, setCandidat } = useCandidat()

  const { data, isLoading, error } = useQuery({
    queryKey: ['candidat-modules', candidat?.id],
    queryFn: () => getCandidatModules(candidat!.id),
    enabled: !!candidat?.id
  })

  if (!candidat) {
    navigate('/candidat')
    return null
  }

  const handleChangerCode = () => {
    setCandidat(null)
    navigate('/candidat')
  }

  if (isLoading) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-8 bg-slate-50 dark:bg-slate-900">
        <p className="text-slate-500">Chargement...</p>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-8 bg-slate-50 dark:bg-slate-900">
        <p className="text-red-600 mb-4">Erreur de chargement.</p>
        <Button onClick={() => window.location.reload()}>Réessayer</Button>
      </div>
    )
  }

  const { modules, total, completed } = data
  const allDone = completed === total && total > 0

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 dark:bg-slate-900">
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
                Bonjour, {candidat.nom}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {completed} sur {total} modules complétés
              </p>
            </div>
            <button
              type="button"
              onClick={handleChangerCode}
              className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            >
              Changer de code
            </button>
          </div>
          <div className="mt-4 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-slate-700 dark:bg-slate-300"
              style={{ width: total > 0 ? `${(completed / total) * 100}%` : '0%' }}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-xl mx-auto w-full p-4">
        {allDone ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-10 h-10 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
              Formation terminée
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm max-w-xs">
              Vous avez complété tous les modules. Vous pouvez revenir consulter le contenu à tout moment.
            </p>
          </div>
        ) : null}

        <div className={`space-y-2 ${allDone ? 'mt-8' : ''}`}>
          {modules.map((mod, idx) => (
            <button
              key={mod.id}
              type="button"
              disabled={mod.locked}
              onClick={() => !mod.locked && navigate(`/candidat/module/${mod.id}`)}
              className={`w-full flex items-center gap-4 p-4 rounded-xl text-left border ${
                mod.locked
                  ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <span
                className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-sm font-medium ${
                  mod.statut === 'termine'
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                    : mod.locked
                      ? 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {mod.statut === 'termine' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  idx + 1
                )}
              </span>
              <div className="flex-1 min-w-0">
                <h2 className="font-medium text-slate-900 dark:text-white truncate">
                  {mod.titre}
                </h2>
                {mod.duree_estimee ? (
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {Math.ceil(mod.duree_estimee / 60)} min
                  </span>
                ) : null}
              </div>
              {!mod.locked ? (
                <ChevronRight className="w-5 h-5 text-slate-400 flex-shrink-0" />
              ) : null}
            </button>
          ))}
        </div>
      </main>
    </div>
  )
}
