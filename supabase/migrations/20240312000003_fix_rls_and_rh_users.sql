-- Corriger RLS : ajouter WITH CHECK pour INSERT
-- et ajouter les utilisateurs existants à rh_users (inscrits avant le trigger)

-- Ajouter tous les auth.users existants à rh_users
INSERT INTO public.rh_users (id, email)
SELECT id, email FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- Recréer les policies avec WITH CHECK explicite pour INSERT
DROP POLICY IF EXISTS "candidats_all" ON candidats;
CREATE POLICY "candidats_all" ON candidats
  FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.rh_users))
  WITH CHECK (auth.uid() IN (SELECT id FROM public.rh_users));

DROP POLICY IF EXISTS "modules_all" ON modules;
CREATE POLICY "modules_all" ON modules
  FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.rh_users))
  WITH CHECK (auth.uid() IN (SELECT id FROM public.rh_users));

DROP POLICY IF EXISTS "progression_all" ON progression;
CREATE POLICY "progression_all" ON progression
  FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.rh_users))
  WITH CHECK (auth.uid() IN (SELECT id FROM public.rh_users));

DROP POLICY IF EXISTS "parametres_module_all" ON parametres_module;
CREATE POLICY "parametres_module_all" ON parametres_module
  FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.rh_users))
  WITH CHECK (auth.uid() IN (SELECT id FROM public.rh_users));
