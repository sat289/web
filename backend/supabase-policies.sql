-- Supabase Storage RLS Policies
CREATE POLICY "Authenticated creator uploads" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'private-submissions');
CREATE POLICY "Public approved previews" ON storage.objects FOR SELECT TO public USING (bucket_id = 'public-previews');
