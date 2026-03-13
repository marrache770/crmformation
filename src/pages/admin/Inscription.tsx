import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { AuthLayout } from '@/components/AuthLayout'

export function Inscription() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { user } = useAuth()

  if (user) {
    navigate('/admin')
    return null
  }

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
      const { error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/admin`
        }
      })
      if (err) throw err
      setSuccess(true)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : typeof err === 'object' && err && 'message' in err ? String((err as { message: unknown }).message) : "Erreur d'inscription"
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <AuthLayout showNav={true}>
        <Card className="w-full max-w-md text-center border-[var(--border)]">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] mb-4">Inscription réussie</h1>
          <p className="text-[var(--text-muted)] mb-4">
            Un email de confirmation a été envoyé à <strong className="text-[var(--text)]">{email}</strong>.
          </p>
          <p className="text-sm text-[var(--text-muted)] mb-6">
            Cliquez sur le lien dans l'email pour activer votre compte, puis connectez-vous. Pensez à vérifier vos spams.
          </p>
          <Link to="/admin/login">
            <Button className="!bg-[var(--text)] !text-[var(--bg)] hover:!opacity-90">Se connecter</Button>
          </Link>
        </Card>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-md border-[var(--border)]">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] mb-6">Créer un compte</h1>
        <Link
          to="/candidat"
          className="block text-sm text-[var(--text-muted)] hover:text-[var(--text)] transition-colors mb-4"
        >
          Accès candidats →
        </Link>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="email"
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <Input
            type="password"
            label="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            minLength={6}
          />
          <Input
            type="password"
            label="Confirmer le mot de passe"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <div className="flex flex-col gap-3 pt-2">
            <Button type="submit" disabled={loading} className="w-full !bg-[var(--text)] !text-[var(--bg)] hover:!opacity-90">
              {loading ? 'Inscription...' : "S'inscrire"}
            </Button>
            <p className="text-sm text-[var(--text-muted)]">
              Déjà un compte ?{' '}
              <Link to="/admin/login" className="text-[var(--text)] hover:underline font-medium">
                Se connecter
              </Link>
            </p>
          </div>
        </form>
      </Card>
    </AuthLayout>
  )
}
