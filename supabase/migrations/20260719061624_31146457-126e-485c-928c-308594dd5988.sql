
CREATE POLICY "cert_assets_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'certificate-assets'
    AND has_permission_in_tenant(
      'training.certificate.read'::text,
      ((storage.foldername(name))[1])::uuid
    )
  );

CREATE POLICY "cert_assets_ins" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'certificate-assets'
    AND has_permission_in_tenant(
      'training.certificate.issue'::text,
      ((storage.foldername(name))[1])::uuid
    )
  );

CREATE POLICY "cert_assets_upd" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'certificate-assets'
    AND has_permission_in_tenant(
      'training.certificate.issue'::text,
      ((storage.foldername(name))[1])::uuid
    )
  );

CREATE POLICY "cert_assets_del" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'certificate-assets'
    AND has_permission_in_tenant(
      'training.certificate.issue'::text,
      ((storage.foldername(name))[1])::uuid
    )
  );
