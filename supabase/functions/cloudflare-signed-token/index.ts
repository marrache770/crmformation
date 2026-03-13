import { corsHeaders } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { video_id } = await req.json()
    if (!video_id) {
      return new Response(
        JSON.stringify({ error: 'video_id requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const apiToken = Deno.env.get('CLOUDFLARE_API_TOKEN')
    const accountId = Deno.env.get('CLOUDFLARE_ACCOUNT_ID')

    if (!apiToken || !accountId) {
      return new Response(
        JSON.stringify({ error: 'Cloudflare non configuré' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const exp = Math.floor(Date.now() / 1000) + 4 * 3600
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/${video_id}/token`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ exp })
      }
    )
    const json = await res.json()
    if (!json.success || !json.result?.token) {
      return new Response(
        JSON.stringify({ error: json.errors?.[0]?.message ?? 'Échec génération token' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = json.result.token
    const subdomain = Deno.env.get('CLOUDFLARE_STREAM_SUBDOMAIN') ?? accountId
    const baseUrl = `https://customer-${subdomain}.cloudflarestream.com`
    const signedUrl = `${baseUrl}/${token}/manifest/video.m3u8`

    return new Response(
      JSON.stringify({
        token,
        viewerUrl: signedUrl,
        url: signedUrl
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (e) {
    return new Response(
      JSON.stringify({ error: String(e) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
