import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Toast } from '../../components/ui/Toast'
import { Plus, Trash2, GraduationCap, Copy, Mail, Loader2, ChevronUp, ChevronDown, FileDown, Search } from 'lucide-react'
import { sendCandidatCode } from '../../lib/api'
import type { Candidat, Module } from '../../types'

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fallback pour iOS / navigateurs sans Clipboard API */
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.cssText = 'position:fixed;top:0;left:0;width:2em;height:2em;padding:0;border:none;outline:none;opacity:0;z-index:9999'
  document.body.appendChild(ta)
  ta.focus()
  ta.select()
  ta.setSelectionRange(0, text.length)
  try {
    const ok = document.execCommand('copy')
    return ok
  } finally {
    document.body.removeChild(ta)
  }
}

type Tab = 'candidats' | 'modules'

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('candidats')
  const [showAddCandidat, setShowAddCandidat] = useState(false)
  const [newNom, setNewNom] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [sendingMailFor, setSendingMailFor] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  const { data: candidats = [], refetch: refetchCandidats } = useQuery({
    queryKey: ['candidats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('candidats')
        .select('*')
        .order('date_creation', { ascending: false })
      if (error) throw error
      return data as Candidat[]
    }
  })

  const { data: modules = [], refetch: refetchModules } = useQuery({
    queryKey: ['modules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('modules')
        .select('*')
        .order('ordre', { ascending: true })
      if (error) throw error
      return data as Module[]
    }
  })

  const searchLower = searchQuery.trim().toLowerCase()
  const filteredCandidats = searchLower
    ? candidats.filter(
        c =>
          c.nom?.toLowerCase().includes(searchLower) ||
          c.email?.toLowerCase().includes(searchLower) ||
          c.code_unique?.toLowerCase().includes(searchLower)
      )
    : candidats
  const filteredModules = searchLower
    ? modules.filter(
        m =>
          m.titre?.toLowerCase().includes(searchLower) ||
          (m.type && String(m.type).toLowerCase().includes(searchLower))
      )
    : modules

  const handleAddCandidat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newNom.trim()) return
    const { nanoid } = await import('nanoid')
    const code = nanoid(8).toUpperCase()
    const { error } = await supabase.from('candidats').insert({
      nom: newNom.trim(),
      email: newEmail.trim() || null,
      code_unique: code,
      date_creation: new Date().toISOString()
    } as Record<string, unknown>)
    if (error) throw error
    setNewNom('')
    setNewEmail('')
    setShowAddCandidat(false)
    refetchCandidats()
  }

  const handleDeleteCandidat = async (id: string) => {
    if (!confirm('Supprimer ce candidat ?')) return
    await supabase.from('progression').delete().eq('candidat_id', id)
    await supabase.from('parametres_module').delete().eq('candidat_id', id)
    await supabase.from('candidats').delete().eq('id', id)
    refetchCandidats()
  }

  const handleDeleteModule = async (id: string) => {
    if (!confirm('Supprimer ce module ?')) return
    await supabase.from('progression').delete().eq('module_id', id)
    await supabase.from('parametres_module').delete().eq('module_id', id)
    await supabase.from('modules').delete().eq('id', id)
    refetchModules()
  }

  const handleMoveModule = async (moduleId: string, direction: 'up' | 'down') => {
    const index = modules.findIndex(m => m.id === moduleId)
    if (index < 0) return
    const next = direction === 'up' ? index - 1 : index + 1
    if (next < 0 || next >= modules.length) return
    const a = modules[index]
    const b = modules[next]
    const ordreA = a.ordre ?? index
    const ordreB = b.ordre ?? next
    await supabase.from('modules').update({ ordre: ordreB }).eq('id', a.id)
    await supabase.from('modules').update({ ordre: ordreA }).eq('id', b.id)
    refetchModules()
  }

  const copyCodeToClipboard = async (code: string) => {
    const ok = await copyToClipboard(code)
    if (ok) {
      setToast({ message: 'Code copié dans le presse-papiers !', type: 'success' })
    } else {
      setToast({ message: 'Copie impossible sur ce navigateur', type: 'error' })
    }
  }

  const handleSendMail = async (c: Candidat) => {
    if (!c.email?.trim()) {
      setToast({ message: 'Ce candidat n\'a pas d\'email. Ajoutez-le lors de la création ou éditez le candidat.', type: 'error' })
      return
    }
    setSendingMailFor(c.id)
    try {
      await sendCandidatCode({
        nom: c.nom,
        email: c.email.trim(),
        code_unique: c.code_unique
      })
      setToast({ message: 'Code envoyé par email avec succès !', type: 'success' })
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Erreur lors de l\'envoi.', type: 'error' })
    } finally {
      setSendingMailFor(null)
    }
  }

  const exportCSV = () => {
    const headers = ['Nom', 'Email', 'Code', 'Date création']
    const rows = candidats.map(c => [
      c.nom,
      c.email ?? '',
      c.code_unique,
      new Date(c.date_creation).toLocaleDateString()
    ])
    const csv = [headers.join(','), ...rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(','))].join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'candidats.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const typeLabel = (m: Module) => {
    if (m.type === 'cloudflare' || m.type === 'youtube') return 'Vidéo'
    if (m.type === 'texte') return 'Texte'
    if (m.type === 'pdf') return 'PDF'
    return m.type
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6 relative">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl sm:text-2xl font-semibold text-[var(--text)]">Dashboard</h1>
      </div>

      <div className="flex gap-1 sm:gap-2 border-b border-[var(--border)] -mx-1 overflow-x-auto">
        {(['candidats', 'modules'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 sm:flex-initial min-w-0 px-3 sm:px-4 py-2 font-medium whitespace-nowrap text-sm sm:text-base ${activeTab === tab ? 'border-b-2 border-[var(--color-primary)] text-[var(--color-primary)]' : 'text-[var(--text-muted)]'}`}
          >
            {tab === 'candidats' ? 'Candidats' : 'Modules'}
          </button>
        ))}
      </div>

      {activeTab === 'candidats' && (
        <div key="candidats-panel">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="relative flex-1 min-w-0">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] shrink-0"
              />
              <input
                type="search"
                placeholder="Rechercher candidat (nom, email, code)..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--border)] bg-white dark:bg-slate-800 text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
            <Button onClick={() => setShowAddCandidat(!showAddCandidat)} className="shrink-0 w-full sm:w-auto">
              <Plus size={18} />
              Ajouter un candidat
            </Button>
          </div>
          {showAddCandidat && (
            <Card className="mb-4 p-4">
              <form onSubmit={handleAddCandidat} className="flex flex-col sm:flex-row flex-wrap gap-3">
                <div className="flex-1 min-w-0">
                  <Input
                    label="Nom"
                    value={newNom}
                    onChange={e => setNewNom(e.target.value)}
                    placeholder="Nom du candidat"
                    required
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <Input
                    label="Email (optionnel)"
                    type="email"
                    value={newEmail}
                    onChange={e => setNewEmail(e.target.value)}
                    placeholder="email@exemple.fr"
                  />
                </div>
                <div className="flex gap-2 self-end flex-wrap">
                  <Button type="submit">Créer</Button>
                  <Button type="button" variant="outline" onClick={() => setShowAddCandidat(false)}>
                    Annuler
                  </Button>
                </div>
              </form>
            </Card>
          )}
          {/* Cartes candidats sur mobile (iPhone) */}
          <div className="space-y-3 sm:hidden">
            {filteredCandidats.map((c, i) => (
              <Card key={c.id ?? `candidat-${i}`} className="p-4">
                <div className="flex flex-col gap-3">
                  <div>
                    <p className="font-medium truncate">{c.nom}</p>
                    <p className="text-sm text-[var(--text-muted)] truncate">{c.email ?? '-'}</p>
                    <p className="font-mono text-sm text-[var(--color-primary)] mt-0.5">{c.code_unique}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-1">{new Date(c.date_creation).toLocaleDateString()}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border)]">
                    <Button
                      variant="outline"
                      size="sm"
                      title="Copier le code"
                      onClick={() => copyCodeToClipboard(c.code_unique)}
                    >
                      <Copy size={16} />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      title={c.email ? 'Envoyer par email' : 'Ajoutez l\'email du candidat'}
                      disabled={!c.email?.trim() || !!sendingMailFor}
                      onClick={() => handleSendMail(c)}
                    >
                      {sendingMailFor === c.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Mail size={16} />
                      )}
                    </Button>
                    <Link to={`/admin/candidat/${c.id}`} className="contents">
                      <Button variant="outline" size="sm" title="Progression / étude">
                        <GraduationCap size={16} />
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-600"
                      onClick={() => handleDeleteCandidat(c.id)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
          {/* Tableau sur desktop */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border border-[var(--border)] rounded-lg overflow-hidden">
              <thead className="bg-slate-100 dark:bg-slate-800">
                <tr>
                  <th className="text-left p-3">Nom</th>
                  <th className="text-left p-3">Email</th>
                  <th className="text-left p-3">Code unique</th>
                  <th className="text-left p-3">Créé le</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {filteredCandidats.map((c, i) => (
                  <tr key={c.id ?? `candidat-${i}`} className="border-t border-[var(--border)]">
                    <td className="p-3">{c.nom}</td>
                    <td className="p-3">{c.email ?? '-'}</td>
                    <td className="p-3 font-mono text-[var(--color-primary)]">{c.code_unique}</td>
                    <td className="p-3 text-[var(--text-muted)]">
                      {new Date(c.date_creation).toLocaleDateString()}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          title="Copier le code"
                          onClick={() => copyCodeToClipboard(c.code_unique)}
                        >
                          <Copy size={16} />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          title={c.email ? 'Envoyer par email' : 'Ajoutez l\'email du candidat'}
                          disabled={!c.email?.trim() || !!sendingMailFor}
                          onClick={() => handleSendMail(c)}
                        >
                          {sendingMailFor === c.id ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Mail size={16} />
                          )}
                        </Button>
                        <Link to={`/admin/candidat/${c.id}`}>
                          <Button variant="outline" size="sm" title="Progression / étude">
                            <GraduationCap size={16} />
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600"
                          onClick={() => handleDeleteCandidat(c.id)}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'modules' && (
        <div key="modules-panel">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="relative flex-1 min-w-0">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] shrink-0"
              />
              <input
                type="search"
                placeholder="Rechercher un module..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--border)] bg-white dark:bg-slate-800 text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
            <Link to="/admin/module/new" className="shrink-0 w-full sm:w-auto">
              <Button className="w-full sm:w-auto">
                <Plus size={18} />
                Ajouter un module
              </Button>
            </Link>
          </div>
          <div className="space-y-2">
            {filteredModules.map((m, i) => (
              <Card key={m.id ?? `module-${i}`} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[var(--text-muted)] w-6 sm:w-8 shrink-0">{i + 1}.</span>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{m.titre}</p>
                    <p className="text-sm text-[var(--text-muted)]">{typeLabel(m)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 items-center shrink-0">
                  <div className="flex flex-col">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-1"
                      onClick={() => handleMoveModule(m.id, 'up')}
                      disabled={modules.findIndex(mo => mo.id === m.id) === 0}
                      title="Monter"
                    >
                      <ChevronUp size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-1"
                      onClick={() => handleMoveModule(m.id, 'down')}
                      disabled={modules.findIndex(mo => mo.id === m.id) === modules.length - 1}
                      title="Descendre"
                    >
                      <ChevronDown size={16} />
                    </Button>
                  </div>
                  <Link to={`/admin/module/${m.id}`}>
                    <Button variant="outline" size="sm">
                      Modifier
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-red-600"
                    onClick={() => handleDeleteModule(m.id)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div className="pt-8 pb-4 border-t border-[var(--border)] flex justify-end">
        <Button variant="ghost" size="sm" onClick={exportCSV} className="text-[var(--text-muted)]">
          <FileDown size={16} />
          Export CSV
        </Button>
      </div>
    </div>
  )
}
