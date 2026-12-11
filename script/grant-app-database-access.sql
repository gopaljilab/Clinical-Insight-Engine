-- Run as the migration role after applying the patient portal migration.
-- Provision cie_app separately so credentials stay out of SQL files.
DO $$
DECLARE
  app_table text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'cie_app' AND rolcanlogin
      AND NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication)
  ) THEN
    RAISE EXCEPTION 'Create a restricted cie_app login role before applying application grants';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_class
    WHERE oid = 'public.assessments'::regclass AND relrowsecurity AND relforcerowsecurity
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_policy
    WHERE polrelid = 'public.assessments'::regclass AND polname = 'assessments_write_policy'
  ) THEN
    RAISE EXCEPTION 'Apply 0007_patient_portal_access.sql before applying application grants';
  END IF;

  GRANT USAGE ON SCHEMA public TO cie_app;
  GRANT SELECT, INSERT, UPDATE, DELETE ON public.assessments TO cie_app;
  GRANT USAGE ON SEQUENCE public.assessments_id_seq, public.assessment_notes_id_seq,
    public.model_versions_id_seq, public.dead_letter_jobs_id_seq TO cie_app;

  -- Supabase installations can enable RLS on every app table. These tables
  -- use authorization in Express and must be available only to the service role.
  FOREACH app_table IN ARRAY ARRAY[
    'assessment_notes', 'dead_letter_jobs', 'email_verification_tokens',
    'login_audit_logs', 'model_versions', 'password_reset_tokens',
    'patient_access_audit_logs', 'patient_email_verification_tokens',
    'patient_users', 'session', 'user_terms_acceptance', 'users'
  ] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO cie_app', app_table);
    IF EXISTS (
      SELECT 1 FROM pg_class
      WHERE oid = to_regclass(format('public.%I', app_table)) AND relrowsecurity
    ) THEN
      EXECUTE format('DROP POLICY IF EXISTS cie_app_access ON public.%I', app_table);
      EXECUTE format(
        'CREATE POLICY cie_app_access ON public.%I TO cie_app USING (true) WITH CHECK (true)',
        app_table
      );
    END IF;
  END LOOP;
END $$;
