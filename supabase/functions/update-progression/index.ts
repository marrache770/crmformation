import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { candidat_id, module_id, statut, position_video } = await req.json()
    if (!candidat_id || !module_id) {
      return new Response(
        JSON.stringify({ error: 'candidat_id et module_id requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { data: existing } = await supabase
      .from('progression')
      .select('id')
      .eq('candidat_id', candidat_id)
      .eq('module_id', module_id)
      .single()

    const payload: Record<string, unknown> = {
      candidat_id,
      module_id,
      updated_at: new Date().toISOString()
    }
    if (statut) payload.statut = statut
    if (typeof position_video === 'number') payload.position_video = position_video
    if (statut === 'en_cours') payload.date_debut = existing?.date_debut ?? new Date().toISOString()
    if (statut === 'termine') payload.date_fin = new Date().toISOString()

    if (existing) {
      const { error } = await supabase
        .from('progression')
        .update(payload)
        .eq('id', existing.id)
      if (error) throw error
    } else {
      const { error } = await supabase.from('progression').insert({
        candidat_id,
        module_id,
        statut: statut ?? 'en_cours',
        position_video: position_video ?? null,
        date_debut: statut === 'en_cours' ? new Date().toISOString() : null,
        date_fin: statut === 'termine' ? new Date().toISOString() : null
      })
      if (error) throw error
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (e) {
    return new Response(
      JSON.stringify({ error: String(e) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
