import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

export function CandidatDetail() {
  const { id: candidatId } = useParams<{ id: string }>()

  const { data: candidat } = useQuery({
    queryKey: ['candidat', candidatId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('candidats')
        .select('*')
        .eq('id', candidatId!)
        .single()
      if (error) throw error
      return data
    },
    enabled: !!candidatId
  })

  const { data: modules = [] } = useQuery({
    queryKey: ['modules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('modules')
        .select('*')
        .order('ordre', { ascending: true })
      if (error) throw error
      return data
    }
  })

  const { data: progression = [] } = useQuery({
    queryKey: ['progression', candidatId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('progression')
        .select('*')
        .eq('candidat_id', candidatId!)
      if (error) throw error
      return data
    },
    enabled: !!candidatId
  })

  if (!candidat) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <p>Chargement...</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <Link to="/admin" className="shrink-0">
          <Button variant="ghost" size="sm" className="p-2">
            <ArrowLeft size={20} />
          </Button>
        </Link>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold truncate">{candidat.nom}</h1>
          <p className="text-sm sm:text-base text-[var(--text-muted)] font-mono truncate">{candidat.code_unique}</p>
        </div>
      </div>

      <Card className="p-4 sm:p-6">
        <h2 className="font-medium mb-4">Progression</h2>
        {modules.length > 0 && (() => {
          const doneCount = progression.filter((p) => p.statut === 'termine').length
          const allDone = doneCount === modules.length
          return allDone ? (
            <p className="text-sm text-green-600 dark:text-green-400 mb-4 font-medium">Formation terminée</p>
          ) : (
            <p className="text-sm text-[var(--text-muted)] mb-4">{doneCount} / {modules.length} modules terminés</p>
          )
        })()}
        <div className="space-y-2">
          {modules.map((m) => {
            const prog = progression.find((p) => p.module_id === m.id)
            const statut = prog?.statut ?? 'non_commence'
            return (
              <div key={m.id} className="flex justify-between items-center gap-2 min-w-0">
                <span className="truncate">{m.titre}</span>
                <span
                  className={`text-sm px-2 py-0.5 rounded ${
                    statut === 'termine'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                      : statut === 'en_cours'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                  }`}
                >
                  {statut === 'termine'
                    ? 'Terminé'
                    : statut === 'en_cours'
                      ? 'En cours'
                      : 'Non commencé'}
                </span>
              </div>
            )
          })}
        </div>
        {modules.length === 0 && (
          <p className="text-[var(--text-muted)]">Aucun module.</p>
        )}
      </Card>
    </div>
  )
}
