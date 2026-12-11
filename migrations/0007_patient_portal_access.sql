CREATE TABLE IF NOT EXISTS "patient_email_verification_tokens" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "patient_user_id" uuid NOT NULL REFERENCES "patient_users" ("id"),
  "verification_code" varchar(6) NOT NULL,
  "expires_at" timestamp NOT NULL,
  "used" boolean DEFAULT false,
  "attempt_count" integer DEFAULT 0,
  "created_at" timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "session" (
  "sid" varchar PRIMARY KEY,
  "sess" json NOT NULL,
  "expire" timestamp(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");
--> statement-breakpoint
ALTER TABLE "patient_users" DROP CONSTRAINT IF EXISTS "patient_users_patient_name_unique";
ALTER TABLE "patient_users" DROP CONSTRAINT IF EXISTS "patient_users_patient_name_key";
ALTER TABLE "assessments" ADD COLUMN IF NOT EXISTS "patient_user_id" uuid;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "assessments" ADD CONSTRAINT "assessments_patient_user_id_patient_users_id_fk"
    FOREIGN KEY ("patient_user_id") REFERENCES "patient_users" ("id");
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "assessments_patient_user_id_idx" ON "assessments" ("patient_user_id");
CREATE INDEX IF NOT EXISTS "assessments_patient_name_idx" ON "assessments" ("patient_name");
CREATE INDEX IF NOT EXISTS "assessments_risk_category_idx" ON "assessments" ("risk_category");
CREATE INDEX IF NOT EXISTS "assessments_created_at_idx" ON "assessments" ("created_at" DESC);
CREATE INDEX IF NOT EXISTS "assessments_created_by_idx" ON "assessments" ("created_by");
--> statement-breakpoint
ALTER TABLE "assessments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "assessments" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "assessments_select_policy" ON "assessments";
DROP POLICY IF EXISTS "assessments_insert_policy" ON "assessments";
DROP POLICY IF EXISTS "assessments_update_policy" ON "assessments";
DROP POLICY IF EXISTS "assessments_delete_policy" ON "assessments";
--> statement-breakpoint
CREATE POLICY "assessments_select_policy" ON "assessments"
  FOR SELECT USING (
    (current_setting('app.current_user_role', true) = 'PATIENT'
      AND patient_user_id::text = current_setting('app.current_user_id', true))
    OR (
      NULLIF(current_setting('app.current_user_role', true), '') <> 'PATIENT'
      AND (
        current_setting('app.current_user_role', true) = 'ADMIN'
        OR owner_id::text = current_setting('app.current_user_id', true)
        OR user_id = NULLIF(current_setting('app.current_user_id', true), '')
        OR lower(created_by) = lower(NULLIF(current_setting('app.current_user_email', true), ''))
      )
    )
  );
--> statement-breakpoint
CREATE POLICY "assessments_write_policy" ON "assessments"
  FOR ALL USING (
    NULLIF(current_setting('app.current_user_role', true), '') <> 'PATIENT'
    AND (
      current_setting('app.current_user_role', true) = 'ADMIN'
      OR owner_id::text = current_setting('app.current_user_id', true)
      OR user_id = NULLIF(current_setting('app.current_user_id', true), '')
      OR lower(created_by) = lower(NULLIF(current_setting('app.current_user_email', true), ''))
    )
  ) WITH CHECK (
    NULLIF(current_setting('app.current_user_role', true), '') <> 'PATIENT'
    AND (
      current_setting('app.current_user_role', true) = 'ADMIN'
      OR owner_id::text = current_setting('app.current_user_id', true)
      OR user_id = NULLIF(current_setting('app.current_user_id', true), '')
      OR lower(created_by) = lower(NULLIF(current_setting('app.current_user_email', true), ''))
    )
  );
