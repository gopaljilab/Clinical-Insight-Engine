-- Run as the database owner after applying the schema and backend grants.
-- Express is the only browser-facing API for these application tables.
REVOKE ALL PRIVILEGES ON TABLE
  public.assessment_notes,
  public.assessments,
  public.dead_letter_jobs,
  public.email_verification_tokens,
  public.login_audit_logs,
  public.model_versions,
  public.password_reset_tokens,
  public.patient_access_audit_logs,
  public.patient_email_verification_tokens,
  public.patient_users,
  public.session,
  public.user_terms_acceptance,
  public.users
FROM anon, authenticated;

REVOKE ALL PRIVILEGES ON SEQUENCE
  public.assessment_notes_id_seq,
  public.assessments_id_seq,
  public.dead_letter_jobs_id_seq,
  public.model_versions_id_seq
FROM anon, authenticated;
