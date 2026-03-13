import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { useState, useRef, useCallback, useEffect } from 'react'
import { useCandidat } from '@/contexts/CandidatContext'
import { getCandidatModules, updateProgression, getCloudflareSignedToken } from '@/lib/api'
import { VideoPlayer } from '@/components/VideoPlayer'

const SAVE_INTERVAL = 15

export function ModuleView() {
  const { moduleId } = useParams<{ moduleId: string }>()
  const navigate = useNavigate()
  const { candidat } = useCandidat()
  const queryClient = useQueryClient()
  const [saveError, setSaveError] = useState<string | null>(null)
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSavedRef = useRef(0)

  const { data: modulesData } = useQuery({
    queryKey: ['candidat-modules', candidat?.id],
    queryFn: () => getCandidatModules(candidat!.id),
    enabled: !!candidat?.id
  })

  const modules = modulesData?.modules ?? []
  const currentIndex = modules.findIndex((m) => m.id === moduleId)
  const module = modules[currentIndex]
  const nextModule = currentIndex >= 0 && currentIndex < modules.length - 1 ? modules[currentIndex + 1] : null

  const isCloudflare = module && (module as { type?: string }).type === 'cloudflare'
  const isYoutube = module && (module as { type?: string }).type === 'youtube'
  const isTexte = module && (module as { type?: string }).type === 'texte'
  const isPdf = module && (module as { type?: string }).type === 'pdf'

  const updateMutation = useMutation({
    mutationFn: ({ statut, position_video }: { statut?: 'en_cours' | 'termine'; position_video?: number }) =>
      updateProgression(candidat!.id, moduleId!, { statut, position_video }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidat-modules', candidat?.id] })
    }
  })

  useEffect(() => {
    setSaveError(null)
  }, [moduleId])

  useEffect(() => {
    if (!candidat?.id || !moduleId || !module) return
    if (module.statut === 'termine' || module.statut === 'en_cours') return
    updateMutation.mutate({ statut: 'en_cours' })
  }, [candidat?.id, moduleId, module?.statut])

  useEffect(() => () => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
  }, [moduleId])

  const goNext = useCallback(async () => {
    setSaveError(null)
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
      saveTimeoutRef.current = null
    }
    try {
      await updateMutation.mutateAsync({ statut: 'termine' })
      if (nextModule) {
        navigate(`/candidat/module/${nextModule.id}`)
      } else {
        navigate('/candidat/modules')
      }
    } catch {
      setSaveError('Erreur lors de l\'enregistrement. Réessayez.')
    }
  }, [updateMutation, nextModule, navigate])

  const handleTimeUpdate = useCallback(
    (currentTime: number) => {
      if (module?.statut === 'termine') return
      const now = Date.now()
      if (now - lastSavedRef.current < SAVE_INTERVAL * 1000) return
      lastSavedRef.current = now
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
      saveTimeoutRef.current = setTimeout(() => {
        updateMutation.mutate({ statut: 'en_cours', position_video: currentTime })
      }, 500)
    },
    [updateMutation, module?.statut]
  )

  const videoId = (module as { video_id?: string })?.video_id
  const { data: tokenData } = useQuery({
    queryKey: ['cloudflare-token', videoId],
    queryFn: () => getCloudflareSignedToken(videoId ?? ''),
    enabled: !!isCloudflare && !!module && !!videoId
  })

  const cloudflareHlsUrl = tokenData?.viewerUrl ?? null

  if (!candidat) {
    navigate('/candidat')
    return null
  }

  if (!module) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-slate-50 dark:bg-slate-900">
        <p className="text-slate-500">Module introuvable.</p>
      </div>
    )
  }

  const m = module as {
    titre: string
    description: string | null
    type: string
    video_id?: string
    lien_youtube?: string
    contenu_texte?: string
    fichier_pdf_url?: string
  }

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 dark:bg-slate-900">
      <header className="flex items-center gap-2 px-4 py-3 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <button
          type="button"
          onClick={() => navigate('/candidat/modules')}
          className="p-2 -ml-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
          aria-label="Retour"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Module {currentIndex + 1} sur {modules.length}
          </p>
          <h1 className="text-base font-medium text-slate-900 dark:text-white truncate">
            {m.titre}
          </h1>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-8 max-w-3xl mx-auto w-full overflow-auto">
        {m.description && (
          <p className="text-slate-500 text-sm mb-4">{m.description}</p>
        )}

        {isCloudflare && (
          <div className="mb-6">
            <div className="rounded-lg overflow-hidden bg-black">
              {cloudflareHlsUrl ? (
                <VideoPlayer
                  type="cloudflare"
                  src={cloudflareHlsUrl}
                  startPosition={module.position_video ?? 0}
                  onTimeUpdate={handleTimeUpdate}
                  onDurationChange={() => {}}
                  onEnded={goNext}
                />
              ) : (
                <div className="w-full aspect-video flex items-center justify-center bg-slate-800">
                  <div className="flex flex-col items-center gap-3 text-slate-400">
                    <div className="w-10 h-10 border-2 border-slate-500 border-t-white rounded-full animate-spin" />
                    <p className="text-sm">Chargement de la vidéo...</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {isYoutube && m.lien_youtube && (
          <div className="mb-6">
            <div className="rounded-lg overflow-hidden bg-black aspect-video">
              <iframe
                className="w-full h-full"
                src={`https://www.youtube.com/embed/${extractYoutubeId(m.lien_youtube)}?rel=0`}
                title={m.titre}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}

        {isTexte && m.contenu_texte && (
          <div className="mb-6">
            <div className="rounded-lg bg-white dark:bg-slate-800 p-6 border border-slate-200 dark:border-slate-700 max-h-[65vh] overflow-auto">
              <div className="prose prose-slate dark:prose-invert max-w-none whitespace-pre-wrap text-[15px]">
                {m.contenu_texte}
              </div>
            </div>
          </div>
        )}

        {isPdf && m.fichier_pdf_url && (
          <div className="mb-6">
            <div className="rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 min-h-[60vh]">
              <iframe
                title={m.titre}
                src={m.fichier_pdf_url}
                className="w-full h-[65vh]"
              />
            </div>
          </div>
        )}

        {saveError && (
          <p className="text-sm text-red-600 dark:text-red-400 text-center pt-2">{saveError}</p>
        )}
        {(isCloudflare ? cloudflareHlsUrl : true) && (isYoutube || isTexte || isPdf || isCloudflare) && (
          <div className="flex justify-center pt-4">
            <button
              type="button"
              onClick={() => goNext()}
              disabled={updateMutation.isPending}
              className="inline-flex items-center gap-2 px-8 py-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium hover:opacity-90 disabled:opacity-50"
            >
              {updateMutation.isPending ? 'Enregistrement...' : nextModule ? 'Suivant' : 'Terminer et retour'}
              <ChevronRight size={18} strokeWidth={2.5} />
            </button>
          </div>
        )}
      </main>
    </div>
  )
}

function extractYoutubeId(url: string): string {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/)
  return match ? match[1] : url
}
