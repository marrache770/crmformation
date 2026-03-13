-- Types enum
CREATE TYPE module_type AS ENUM ('cloudflare', 'youtube', 'texte', 'pdf');
CREATE TYPE statut_progression AS ENUM ('non_commence', 'en_cours', 'termine');

-- Table rh_users (profil admin, auth via auth.users)
CREATE TABLE IF NOT EXISTS rh_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table candidats
CREATE TABLE candidats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom TEXT NOT NULL,
  code_unique TEXT NOT NULL UNIQUE,
  email TEXT,
  date_creation TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_candidats_code ON candidats(code_unique);

-- Table modules
CREATE TABLE modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titre TEXT NOT NULL,
  description TEXT,
  type module_type NOT NULL,
  video_id TEXT,
  lien_youtube TEXT,
  contenu_texte TEXT,
  fichier_pdf_url TEXT,
  duree_estimee INTEGER,
  ordre INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_modules_ordre ON modules(ordre);

-- Table progression
CREATE TABLE progression (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidat_id UUID NOT NULL REFERENCES candidats(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  statut statut_progression NOT NULL DEFAULT 'non_commence',
  position_video INTEGER,
  date_debut TIMESTAMPTZ,
  date_fin TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(candidat_id, module_id)
);

CREATE INDEX idx_progression_candidat ON progression(candidat_id);
CREATE INDEX idx_progression_module ON progression(module_id);

-- Table parametres_module
CREATE TABLE parametres_module (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  candidat_id UUID NOT NULL REFERENCES candidats(id) ON DELETE CASCADE,
  autorise_saut BOOLEAN NOT NULL DEFAULT false,
  notes_admin TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(candidat_id, module_id)
);

CREATE INDEX idx_parametres_candidat ON parametres_module(candidat_id);
CREATE INDEX idx_parametres_module ON parametres_module(module_id);

-- Fonction pour créer rh_user à l'inscription
CREATE OR REPLACE FUNCTION public.handle_new_admin()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.rh_users (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger sur auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_admin();

-- RLS
ALTER TABLE rh_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidats ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE progression ENABLE ROW LEVEL SECURITY;
ALTER TABLE parametres_module ENABLE ROW LEVEL SECURITY;

-- rh_users: seul l'admin connecté peut lire/écrire son profil
CREATE POLICY "rh_users_select_own" ON rh_users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "rh_users_update_own" ON rh_users
  FOR UPDATE USING (auth.uid() = id);

-- candidats, modules, parametres: CRUD pour admin authentifié
CREATE POLICY "candidats_all" ON candidats
  FOR ALL USING (auth.uid() IN (SELECT id FROM rh_users));

CREATE POLICY "modules_all" ON modules
  FOR ALL USING (auth.uid() IN (SELECT id FROM rh_users));

CREATE POLICY "progression_all" ON progression
  FOR ALL USING (auth.uid() IN (SELECT id FROM rh_users));

CREATE POLICY "parametres_module_all" ON parametres_module
  FOR ALL USING (auth.uid() IN (SELECT id FROM rh_users));

-- Storage bucket pour PDF (public pour lecture via URL)
INSERT INTO storage.buckets (id, name, public)
VALUES ('pdf-modules', 'pdf-modules', true)
ON CONFLICT (id) DO UPDATE SET public = true;
