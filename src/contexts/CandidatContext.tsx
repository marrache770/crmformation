import { createContext, useContext, useState } from 'react'

type CandidatInfo = {
  id: string
  nom: string
}

type CandidatContextType = {
  candidat: CandidatInfo | null
  setCandidat: (c: CandidatInfo | null) => void
}

const CandidatContext = createContext<CandidatContextType | null>(null)

const STORAGE_KEY = 'formation_candidat'

export function CandidatProvider({ children }: { children: React.ReactNode }) {
  const [candidat, setCandidatState] = useState<CandidatInfo | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) return JSON.parse(stored) as CandidatInfo
    } catch {
      /* ignore */
    }
    return null
  })

  const setCandidat = (c: CandidatInfo | null) => {
    setCandidatState(c)
    if (c) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(c))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  return (
    <CandidatContext.Provider value={{ candidat, setCandidat }}> {children}
    </CandidatContext.Provider>
  )
}

export function useCandidat() {
  const ctx = useContext(CandidatContext)
  if (!ctx) throw new Error('useCandidat must be used within CandidatProvider')
  return ctx
}
