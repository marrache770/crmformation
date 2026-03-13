import { Link } from 'react-router-dom'

export function Landing() {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg)]">
      <header className="flex justify-between items-center px-6 py-5 max-w-5xl mx-auto w-full">
        <span className="text-lg font-semibold tracking-tight text-[var(--text)]">Formation</span>
        <nav className="flex items-center gap-4">
          <Link
            to="/admin/login"
            className="text-sm text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
          >
            Connexion
          </Link>
          <Link
            to="/admin/inscription"
            className="text-sm px-4 py-2 rounded-lg bg-[var(--text)] text-[var(--bg)] hover:opacity-90 transition-opacity"
          >
            S'inscrire
          </Link>
        </nav>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 pb-20">
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--text)] text-center max-w-2xl">
          Formation
        </h1>
        <p className="mt-3 text-[var(--text-muted)] text-base sm:text-lg text-center max-w-md">
          Plateforme de formation et suivi
        </p>
        <div className="mt-12 flex flex-col sm:flex-row gap-3">
          <Link
            to="/admin/login"
            className="px-6 py-3 rounded-lg bg-[var(--text)] text-[var(--bg)] font-medium hover:opacity-90 transition-opacity text-center"
          >
            Se connecter
          </Link>
          <Link
            to="/admin/inscription"
            className="px-6 py-3 rounded-lg border border-[var(--border)] text-[var(--text)] font-medium hover:bg-[var(--border)]/50 transition-colors text-center"
          >
            Créer un compte
          </Link>
        </div>
        <Link
          to="/candidat"
          className="mt-10 text-sm text-[var(--text-muted)] hover:text-[var(--text)] transition-colors underline underline-offset-2"
        >
          Accès candidats
        </Link>
      </main>
    </div>
  )
}
