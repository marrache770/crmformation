-- Ajouter la colonne assigne pour cocher/décocher les modules par candidat
-- assigne = true : module visible dans la formation du candidat
-- assigne = false : module masqué
ALTER TABLE parametres_module ADD COLUMN IF NOT EXISTS assigne BOOLEAN NOT NULL DEFAULT true;

-- Les lignes existantes restent assignées (true par défaut)
