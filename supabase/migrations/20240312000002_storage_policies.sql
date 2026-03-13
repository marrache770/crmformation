-- Politiques de stockage pour le bucket pdf-modules
-- Permettre aux admins (rh_users) d'uploader et lire

CREATE POLICY "pdf-modules_admin_upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'pdf-modules'
  AND auth.uid() IN (SELECT id FROM public.rh_users)
);

-- Lecture des PDF : admins ou tout le monde (candidats sans auth)
CREATE POLICY "pdf-modules_select"
ON storage.objects FOR SELECT
USING (bucket_id = 'pdf-modules');
