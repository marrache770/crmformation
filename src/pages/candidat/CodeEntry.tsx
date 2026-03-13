import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCandidat } from '../../contexts/CandidatContext'
import { validateCandidatCode } from '../../lib/api'

export function CodeEntry() {
  const navigate = useNavigate()
  const { setCandidat } = useCandidat()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!code.trim()) {
      setError('Veuillez entrer votre code')
      return
    }
    setLoading(true)
    try {
      const { candidat_id, nom } = await validateCandidatCode(code)
      setCandidat({ id: candidat_id, nom })
      navigate('/candidat/modules')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code invalide')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-8 bg-slate-50 dark:bg-slate-900">
      <div className="w-full max-w-xs">
        <h1 className="text-xl font-medium text-slate-900 dark:text-slate-100 text-center mb-2">
          Bienvenue
        </h1>
        <p className="text-slate-500 dark:text-slate-400 text-center text-sm mb-10">
          Entrez votre code pour accéder à votre formation
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Code"
            autoComplete="off"
            autoFocus
            disabled={loading}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-3 text-center text-base tracking-wider placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-slate-400 dark:focus:ring-slate-500 dark:focus:border-slate-500"
          />
          {error && (
            <p className="text-sm text-red-600 dark:text-red-400 text-center">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-medium hover:bg-slate-800 dark:hover:bg-slate-200 active:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading && (
              <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent dark:border-slate-900 dark:border-t-transparent" />
            )}
            {loading ? 'Vérification…' : 'Accéder'}
          </button>
        </form>
      </div>
    </div>
  )
}
