import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { AuthLayout } from '@/components/AuthLayout'

export function ResetPassword() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sessionReady, setSessionReady] = useState(false)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.substring(1))
    const tokenHash = hashParams.get('token_hash') ?? searchParams.get('token_hash')
    const type = hashParams.get('type') ?? searchParams.get('type')
    const accessToken = hashParams.get('access_token')

    if (accessToken && type === 'recovery') {
      const check = () => supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) setSessionReady(true)
        else setTimeout(check, 200)
      })
      check()
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
        if (session) setSessionReady(true)
      })
      return () => subscription.unsubscribe()
    }
    if (tokenHash && type === 'recovery') {
      supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
        .then(() => setSessionReady(true))
        .catch(() => setSessionReady(true))
      return
    }
    setSessionReady(true)
  }, [searchParams])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas')
      return
    }
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères')
      return
    }
    setLoading(true)
    try {
      const { error: err } = await supabase.auth.updateUser({ password })
      if (err) throw err
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour. Le lien a peut-être expiré.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <AuthLayout>
        <Card className="w-full max-w-md text-center border-[var(--border)]">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] mb-4">Mot de passe mis à jour</h1>
          <p className="text-[var(--text-muted)] mb-6">
            Votre mot de passe a été modifié avec succès. Vous pouvez maintenant vous connecter.
          </p>
          <Button
            onClick={() => navigate('/admin/login')}
            className="!bg-[var(--text)] !text-[var(--bg)] hover:!opacity-90"
          >
            Se connecter
          </Button>
        </Card>
      </AuthLayout>
    )
  }

  const hasRecoveryParams = typeof window !== 'undefined' && (
    window.location.hash.includes('type=recovery') ||
    window.location.search.includes('type=recovery')
  )
  if (hasRecoveryParams && !sessionReady) {
    return (
      <AuthLayout showNav={false}>
        <Card className="w-full max-w-md text-center border-[var(--border)]">
          <p className="text-[var(--text-muted)]">Chargement...</p>
        </Card>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-md border-[var(--border)]">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] mb-6">Nouveau mot de passe</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            label="Nouveau mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            minLength={6}
          />
          <Input
            type="password"
            label="Confirmer"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <div className="flex flex-col gap-3 pt-2">
            <Button type="submit" disabled={loading} className="w-full !bg-[var(--text)] !text-[var(--bg)] hover:!opacity-90">
              {loading ? 'Enregistrement...' : 'Enregistrer'}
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
