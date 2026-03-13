import { Link } from 'react-router-dom'

type AuthLayoutProps = {
  children: React.ReactNode
  /** Masquer la nav (ex: page success) */
  showNav?: boolean
}

export function AuthLayout({ children, showNav = true }: AuthLayoutProps) {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg)]">
      <header className="flex justify-between items-center px-6 py-5 max-w-5xl mx-auto w-full">
        <Link
          to="/"
          className="text-lg font-semibold tracking-tight text-[var(--text)] hover:opacity-80 transition-opacity"
        >
          Formation
        </Link>
        {showNav && (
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
        )}
      </header>
      <main className="flex-1 flex flex-col items-center justify-center px-6 pb-20">
        {children}
      </main>
    </div>
  )
}
