import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { candidat_id } = await req.json()
    if (!candidat_id) {
      return new Response(
        JSON.stringify({ error: 'candidat_id requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { data: candidat, error: candidatError } = await supabase
      .from('candidats')
      .select('id')
      .eq('id', candidat_id)
      .single()

    if (candidatError || !candidat) {
      return new Response(
        JSON.stringify({ error: 'Candidat introuvable' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { data: modules } = await supabase
      .from('modules')
      .select('*')
      .order('ordre', { ascending: true })

    const { data: progressions } = await supabase
      .from('progression')
      .select('*')
      .eq('candidat_id', candidat_id)

    const { data: parametres } = await supabase
      .from('parametres_module')
      .select('*')
      .eq('candidat_id', candidat_id)

    const progMap = new Map(progressions?.map((p) => [p.module_id, p]) ?? [])
    const paramMap = new Map(parametres?.map((p) => [p.module_id, p]) ?? [])

    // Tous les modules sont affichés pour tous les candidats
    const modulesFiltres = modules ?? []

    let prevTermine = true
    const result = modulesFiltres.map((m) => {
      const prog = progMap.get(m.id)
      const param = paramMap.get(m.id)
      const statut = prog?.statut ?? 'non_commence'
      const autorise_saut = param?.autorise_saut ?? false
      const locked = !autorise_saut && !prevTermine
      if (statut === 'termine') prevTermine = true
      else prevTermine = false

      return {
        id: m.id,
        titre: m.titre,
        description: m.description,
        type: m.type,
        ordre: m.ordre,
        duree_estimee: m.duree_estimee,
        video_id: m.video_id,
        lien_youtube: m.lien_youtube,
        contenu_texte: m.contenu_texte,
        fichier_pdf_url: m.fichier_pdf_url,
        statut,
        position_video: prog?.position_video ?? null,
        autorise_saut,
        locked
      }
    })

    const total = result.length
    const completed = result.filter((r) => r.statut === 'termine').length

    return new Response(
      JSON.stringify({ modules: result, total, completed }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (e) {
    return new Response(
      JSON.stringify({ error: String(e) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
