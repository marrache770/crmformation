import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useRef, useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getCloudflareUploadUrl, getCloudflareSignedToken } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { VideoPlayer } from '@/components/VideoPlayer'

function VideoPreview({ videoId }: { videoId: string }) {
  const [src, setSrc] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    if (!videoId) return
    getCloudflareSignedToken(videoId)
      .then(({ viewerUrl }) => setSrc(viewerUrl))
      .catch((e) => setErr(e instanceof Error ? e.message : 'Erreur'))
  }, [videoId])
  if (err) return <span className="text-sm text-red-600">{err}</span>
  if (!src) return <span className="text-sm text-[var(--text-muted)]">Chargement...</span>
  return (
    <div className="w-full max-w-[192px] sm:w-48 aspect-video rounded overflow-hidden border border-[var(--border)] shrink-0">
      <VideoPlayer type="cloudflare" src={src} />
    </div>
  )
}

type ModuleType = 'cloudflare' | 'youtube' | 'texte' | 'pdf'

export function ModuleForm() {
  const { moduleId } = useParams<{ moduleId: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isNew = moduleId === 'new'
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [type, setType] = useState<ModuleType>('texte')
  const [titre, setTitre] = useState('')
  const [description, setDescription] = useState('')
  const [lienYoutube, setLienYoutube] = useState('')
  const [contenuTexte, setContenuTexte] = useState('')
  const [videoId, setVideoId] = useState('')
  const [fichierPdfUrl, setFichierPdfUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadingPdf, setUploadingPdf] = useState(false)
  const pdfInputRef = useRef<HTMLInputElement>(null)

  const { data: existingModule } = useQuery({
    queryKey: ['module', moduleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('modules')
        .select('*')
        .eq('id', moduleId!)
        .single()
      if (error) throw error
      return data
    },
    enabled: !isNew && !!moduleId
  })

  useEffect(() => {
    if (!existingModule) return
    setType((existingModule.type as ModuleType) || 'texte')
    setTitre(existingModule.titre || '')
    setDescription(existingModule.description || '')
    setLienYoutube(existingModule.lien_youtube || '')
    setContenuTexte(existingModule.contenu_texte || '')
    setVideoId(existingModule.video_id || '')
    setFichierPdfUrl(existingModule.fichier_pdf_url || '')
  }, [existingModule])

  const { data: maxOrdreData = [] } = useQuery({
    queryKey: ['modules', 'maxOrdre'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('modules')
        .select('ordre')
        .order('ordre', { ascending: false })
        .limit(1)
      if (error) throw error
      return data
    }
  })

  const nextOrdre = (maxOrdreData[0]?.ordre ?? -1) + 1

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        titre: titre.trim(),
        description: description.trim() || null,
        type,
        duree_estimee: null,
        lien_youtube: type === 'youtube' ? lienYoutube.trim() || null : null,
        contenu_texte: type === 'texte' ? contenuTexte.trim() || null : null,
        video_id: type === 'cloudflare' ? (videoId.trim() || null) : null,
        fichier_pdf_url: type === 'pdf' ? (fichierPdfUrl.trim() || null) : null
      }

      if (isNew) {
        const { data, error } = await supabase
          .from('modules')
          .insert({ ...payload, ordre: nextOrdre })
          .select('id')
          .single()
        if (error) throw error
        return data
      } else {
        const { error } = await supabase
          .from('modules')
          .update(payload)
          .eq('id', moduleId!)
        if (error) throw error
        return { id: moduleId }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['modules'] })
      navigate('/admin')
    }
  })

  const handleCloudflareUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 200 * 1024 * 1024) {
      alert('La vidéo ne doit pas dépasser 200 Mo. Utilisez un fichier plus léger.')
      return
    }
    setUploading(true)
    try {
      const { uploadUrl, uid } = await getCloudflareUploadUrl(7200)
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch(uploadUrl, {
        method: 'POST',
        body: formData
      })
      if (!res.ok) {
        const errText = await res.text()
        let msg = 'Upload échoué'
        try {
          const errJson = JSON.parse(errText)
          msg = errJson?.error ?? errJson?.message ?? errJson?.errors?.[0]?.message ?? errText ?? msg
        } catch {
          if (errText) msg = errText
        }
        throw new Error(msg)
      }
      setVideoId(uid)
    } catch (err) {
      console.error(err)
      const msg = err instanceof Error ? err.message : 'Erreur lors de l\'upload'
      alert(msg)
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <Link to="/admin" className="shrink-0">
          <Button variant="ghost" size="sm" className="p-2">
            <ArrowLeft size={20} />
          </Button>
        </Link>
        <h1 className="text-xl sm:text-2xl font-semibold truncate">
          {isNew ? 'Nouveau module' : 'Modifier le module'}
        </h1>
      </div>

      <Card className="p-4 sm:p-6 space-y-4">
        <Input
          label="Titre"
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          placeholder="Titre du module"
          required
        />
        <Input
          label="Description (optionnel)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description courte"
        />

        <div>
          <label className="block text-sm font-medium mb-2">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ModuleType)}
            className="w-full rounded border border-[var(--border)] bg-white dark:bg-slate-800 px-3 py-2"
          >
            <option value="cloudflare">Vidéo</option>
            <option value="youtube">Vidéo YouTube</option>
            <option value="texte">Texte</option>
            <option value="pdf">PDF</option>
          </select>
        </div>

        {type === 'cloudflare' && (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-2">Vidéo</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleCloudflareUpload}
                className="hidden"
              />
              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full sm:w-auto"
                >
                  {uploading ? 'Upload en cours...' : 'Choisir une vidéo'}
                </Button>
                <div className="flex-1 min-w-0">
                  <Input
                    label="Ou ID Cloudflare (vidéo déjà uploadée, temporaire)"
                    value={videoId}
                    onChange={(e) => setVideoId(e.target.value)}
                    placeholder="ID de la vidéo Stream (ex: abc123xyz...)"
                  />
                </div>
              </div>
            </div>
            {videoId && <VideoPreview videoId={videoId} />}
          </div>
        )}

        {type === 'youtube' && (
          <Input
            label="Lien YouTube"
            value={lienYoutube}
            onChange={(e) => setLienYoutube(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
          />
        )}

        {type === 'texte' && (
          <div>
            <label className="block text-sm font-medium mb-2">Contenu texte</label>
            <textarea
              value={contenuTexte}
              onChange={(e) => setContenuTexte(e.target.value)}
              rows={10}
              className="w-full rounded border border-[var(--border)] bg-white dark:bg-slate-800 px-3 py-2 resize-y"
              placeholder="Contenu du module..."
            />
          </div>
        )}

        {type === 'pdf' && (
          <div>
            <label className="block text-sm font-medium mb-2">PDF</label>
            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                setUploadingPdf(true)
                try {
                  const path = `module-${Date.now()}-${file.name}`
                  const { data, error } = await supabase.storage
                    .from('pdf-modules')
                    .upload(path, file, { upsert: true })
                  if (error) throw error
                  const { data: urlData } = supabase.storage
                    .from('pdf-modules')
                    .getPublicUrl(data.path)
                  setFichierPdfUrl(urlData.publicUrl)
                } catch (err) {
                  console.error(err)
                  alert("Erreur lors de l'upload PDF")
                } finally {
                  setUploadingPdf(false)
                  if (pdfInputRef.current) pdfInputRef.current.value = ''
                }
              }}
              className="hidden"
            />
            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => pdfInputRef.current?.click()}
                disabled={uploadingPdf}
                className="w-full sm:w-auto"
              >
                {uploadingPdf ? 'Upload...' : 'Choisir un PDF'}
              </Button>
              <div className="flex-1 min-w-0">
                <Input
                  label="Ou URL du PDF"
                  value={fichierPdfUrl}
                  onChange={(e) => setFichierPdfUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row gap-2 pt-4">
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={!titre.trim() || saveMutation.isPending}
            className="w-full sm:w-auto"
          >
            {saveMutation.isPending ? 'Enregistrement...' : 'Enregistrer'}
          </Button>
          <Link to="/admin" className="w-full sm:w-auto">
            <Button variant="outline" className="w-full sm:w-auto">Annuler</Button>
          </Link>
        </div>
      </Card>
    </div>
  )
}
