export type ModuleType = 'cloudflare' | 'youtube' | 'texte' | 'pdf'
export type StatutProgression = 'non_commence' | 'en_cours' | 'termine'

export interface RhUser {
  id: string
  email: string
  created_at: string
}

export interface Candidat {
  id: string
  nom: string
  code_unique: string
  email: string | null
  date_creation: string
}

export interface Module {
  id: string
  titre: string
  description: string | null
  type: ModuleType
  video_id: string | null
  lien_youtube: string | null
  contenu_texte: string | null
  fichier_pdf_url: string | null
  duree_estimee: number | null
  ordre: number
}

export interface Progression {
  id: string
  candidat_id: string
  module_id: string
  statut: StatutProgression
  position_video: number | null
  date_debut: string | null
  date_fin: string | null
}

export interface ParametresModule {
  id: string
  module_id: string
  candidat_id: string
  autorise_saut: boolean
  notes_admin: string | null
}

export interface ModuleWithProgression extends Module {
  progression: Progression | null
  est_debloque: boolean
}

export interface Database {
  public: {
    Tables: {
      rh_users: { Row: RhUser; Insert: Omit<RhUser, 'id'>; Update: Partial<RhUser> }
      candidats: { Row: Candidat; Insert: Omit<Candidat, 'id'>; Update: Partial<Candidat> }
      modules: { Row: Module; Insert: Omit<Module, 'id'>; Update: Partial<Module> }
      progression: { Row: Progression; Insert: Omit<Progression, 'id'>; Update: Partial<Progression> }
      parametres_module: { Row: ParametresModule; Insert: Omit<ParametresModule, 'id'>; Update: Partial<ParametresModule> }
    }
  }
}
