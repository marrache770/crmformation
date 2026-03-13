import { corsHeaders } from '../_shared/cors.ts'

function getHtmlEmail(nom: string, code: string, appUrl: string): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Votre code formation</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; background-color: #f1f5f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);">
          <tr>
            <td style="padding: 40px 32px 24px; text-align: center;">
              <h1 style="margin: 0; color: #f8fafc; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">
                Bonjour ${nom} !
              </h1>
              <p style="margin: 12px 0 0; color: #94a3b8; font-size: 15px; line-height: 1.5;">
                Votre accès à la formation est prêt.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 32px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background: rgba(255, 255, 255, 0.08); border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.12);">
                <tr>
                  <td style="padding: 24px; text-align: center;">
                    <p style="margin: 0 0 8px; color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">
                      Votre code unique
                    </p>
                    <p style="margin: 0; color: #38bdf8; font-size: 28px; font-weight: 700; letter-spacing: 4px; font-family: 'JetBrains Mono', 'Fira Code', monospace;">
                      ${code}
                    </p>
                  </td>
                </tr>
              </table>
              ${appUrl ? `
              <div style="text-align: center; margin-top: 24px;">
                <a href="${appUrl}" style="display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%); color: #fff; text-decoration: none; font-size: 15px; font-weight: 600; border-radius: 10px; box-shadow: 0 4px 14px rgba(14, 165, 233, 0.4);">
                  Accéder à la formation →
                </a>
              </div>
              ` : ''}
              <p style="margin: 24px 0 0; color: #64748b; font-size: 13px; line-height: 1.6; text-align: center;">
                Conservez ce code pour accéder à vos modules de formation. Si vous avez des questions, n'hésitez pas à nous contacter.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 20px 32px; border-top: 1px solid rgba(255, 255, 255, 0.08); text-align: center;">
              <p style="margin: 0; color: #64748b; font-size: 12px;">
                Formation • Cordialement
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
  const SENDER_EMAIL = Deno.env.get('SENDER_EMAIL')
  const SENDER_NAME = Deno.env.get('SENDER_NAME') ?? 'Your training is ready'
  const EMAIL_SUBJECT = Deno.env.get('EMAIL_SUBJECT') ?? 'Your training is ready'

  if (!RESEND_API_KEY || !SENDER_EMAIL) {
    return new Response(
      JSON.stringify({
        error: 'Configuration email manquante. Ajoutez RESEND_API_KEY et SENDER_EMAIL dans les secrets Supabase.'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  try {
    const { nom, email, code_unique } = await req.json()
    if (!nom || !email || !code_unique) {
      return new Response(
        JSON.stringify({ error: 'nom, email et code_unique sont requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const origin = req.headers.get('origin') ?? ''
    const appUrl = origin ? `${origin}/candidat` : ''
    const html = getHtmlEmail(nom, code_unique, appUrl)

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: `${SENDER_NAME} <${SENDER_EMAIL}>`,
        to: [email],
        subject: 'Votre code d\'accès à la formation',
        html
      })
    })

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}))
      const msg = errData?.message ?? errData?.name ?? res.statusText
      return new Response(
        JSON.stringify({ error: `Resend: ${msg}` }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ ok: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (e) {
    return new Response(
      JSON.stringify({ error: String(e) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
