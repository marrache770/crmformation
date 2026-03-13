import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { AuthLayout } from '@/components/AuthLayout'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { user } = useAuth()

  useEffect(() => {
    if (user) navigate('/admin')
  }, [user, navigate])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) throw err
      navigate('/admin')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-md border-[var(--border)]">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] mb-6">Connexion</h1>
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
            autoComplete="current-password"
          />
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <div className="flex flex-col gap-3 pt-2">
            <Button type="submit" disabled={loading} className="w-full !bg-[var(--text)] !text-[var(--bg)] hover:!opacity-90">
              {loading ? 'Connexion...' : 'Se connecter'}
            </Button>
            <Link to="/admin/forgot-password" className="text-sm text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
              Mot de passe oublié ?
            </Link>
            <p className="text-sm text-[var(--text-muted)]">
              Pas encore de compte ?{' '}
              <Link to="/admin/inscription" className="text-[var(--text)] hover:underline font-medium">
                S'inscrire
              </Link>
            </p>
          </div>
        </form>
      </Card>
    </AuthLayout>
  )
}
