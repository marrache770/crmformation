import { Outlet, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { Button } from '../../components/ui/Button'
import { LogOut, LayoutDashboard, UserCircle } from 'lucide-react'

export function AdminLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/admin/login')
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg)]">
      <header className="border-b border-[var(--border)] bg-white dark:bg-slate-900 px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <Link to="/admin" className="flex items-center gap-1.5 sm:gap-2 text-base sm:text-lg font-medium text-[var(--text)] truncate">
            <LayoutDashboard size={20} className="shrink-0 sm:w-6 sm:h-6" />
            <span className="hidden sm:inline">Dashboard RH</span>
          </Link>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <span className="hidden sm:inline text-sm text-[var(--text-muted)] truncate max-w-[140px] md:max-w-none" title={user?.email}>
            {user?.email}
          </span>
          <Button variant="outline" size="sm" onClick={handleSignOut} className="px-2 sm:px-3">
            <LogOut size={18} className="sm:hidden" />
            <span className="hidden sm:inline">Déconnexion</span>
          </Button>
        </div>
      </header>
      <main className="flex-1 p-3 sm:p-4 md:p-6 overflow-auto relative overflow-x-hidden">
        <Outlet />
      </main>
      <footer className="border-t border-[var(--border)] px-3 sm:px-4 py-2 flex justify-end">
        <Link
          to="/candidat"
          className="flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--color-primary)]"
          title="Accès candidats"
        >
          <UserCircle size={18} />
          Candidats
        </Link>
      </footer>
    </div>
  )
}
