const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

function getEdgeUrl(name: string) {
  return `${SUPABASE_URL}/functions/v1/${name}`
}

async function invokeEdge<T>(name: string, options: RequestInit = {}): Promise<T> {
  const url = getEdgeUrl(name)
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || SUPABASE_URL.includes('placeholder')) {
    throw new Error('Configuration Supabase manquante. Vérifiez le fichier .env')
  }
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error ?? err.message ?? res.statusText)
    }
    return res.json()
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'Failed to fetch') {
        throw new Error('Connexion impossible. Vérifiez : 1) Votre connexion internet 2) Le projet Supabase est actif (Dashboard) 3) Les Edge Functions sont déployées')
      }
      throw err
    }
    throw err
  }
}

export async function validateCandidatCode(code: string) {
  return invokeEdge<{ candidat_id: string; nom: string }>('validate-candidat-code', {
    method: 'POST',
    body: JSON.stringify({ code: code.trim().toUpperCase() })
  })
}

export async function getCandidatModules(candidatId: string) {
  return invokeEdge<{
    modules: Array<{
      id: string
      titre: string
      description: string | null
      type: string
      ordre: number
      duree_estimee: number | null
      statut: string
      position_video: number | null
      autorise_saut: boolean
      locked: boolean
      video_id: string | null
      lien_youtube: string | null
      contenu_texte: string | null
      fichier_pdf_url: string | null
    }>
    total: number
    completed: number
  }>('get-candidat-modules', {
    method: 'POST',
    body: JSON.stringify({ candidat_id: candidatId })
  })
}

export async function updateProgression(
  candidatId: string,
  moduleId: string,
  data: {
    statut?: 'en_cours' | 'termine'
    position_video?: number
  }
) {
  return invokeEdge('update-progression', {
    method: 'POST',
    body: JSON.stringify({
      candidat_id: candidatId,
      module_id: moduleId,
      ...data
    })
  })
}

export async function getCloudflareUploadUrl(maxDurationSeconds = 3600) {
  return invokeEdge<{ uploadUrl: string; uid: string }>('cloudflare-upload-url', {
    method: 'POST',
    body: JSON.stringify({ maxDurationSeconds })
  })
}

export async function getCloudflareCopyFromUrl(videoUrl: string, videoName?: string) {
  return invokeEdge<{ uid: string }>('cloudflare-copy-from-url', {
    method: 'POST',
    body: JSON.stringify({ url: videoUrl, name: videoName })
  })
}

export async function getCloudflareSignedToken(videoId: string) {
  const data = await invokeEdge<{ token: string; viewerUrl: string; url: string }>('cloudflare-signed-token', {
    method: 'POST',
    body: JSON.stringify({ video_id: videoId })
  })
  return { token: data.token, viewerUrl: data.url || `${data.viewerUrl}?token=${data.token}` }
}

export async function sendCandidatCode(params: {
  nom: string
  email: string
  code_unique: string
}) {
  return invokeEdge<{ ok?: boolean }>('send-candidat-code', {
    method: 'POST',
    body: JSON.stringify(params)
  })
}
