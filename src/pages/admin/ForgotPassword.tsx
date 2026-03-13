import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { AuthLayout } from '@/components/AuthLayout'

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin/reset-password`
      })
      if (err) throw err
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l\'envoi. Vérifiez l\'email.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <AuthLayout>
        <Card className="w-full max-w-md text-center border-[var(--border)]">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] mb-4">Email envoyé</h1>
          <p className="text-[var(--text-muted)] mb-2">
            Un lien de réinitialisation a été envoyé à <strong className="text-[var(--text)]">{email}</strong>.
          </p>
          <p className="text-sm text-[var(--text-muted)] mb-6">
            Cliquez sur le lien dans l'email pour réinitialiser votre mot de passe. Le lien expire sous 1 heure. Pensez à vérifier vos spams.
          </p>
          <Link to="/admin/login">
            <Button className="!bg-[var(--text)] !text-[var(--bg)] hover:!opacity-90">Retour à la connexion</Button>
          </Link>
        </Card>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-md border-[var(--border)]">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] mb-6">Mot de passe oublié</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="email"
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <div className="flex flex-col gap-3 pt-2">
            <Button type="submit" disabled={loading} className="w-full !bg-[var(--text)] !text-[var(--bg)] hover:!opacity-90">
              {loading ? 'Envoi...' : 'Envoyer le lien'}
            </Button>
            <Link to="/admin/login" className="text-sm text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
              Retour à la connexion
            </Link>
          </div>
        </form>
      </Card>
    </AuthLayout>
  )
}
