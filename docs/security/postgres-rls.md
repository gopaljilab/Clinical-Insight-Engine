# PostgreSQL row-level security

Migration `0007_patient_portal_access.sql` enables and forces row-level security on `assessments`. The server uses an application database role without `SUPERUSER` or `BYPASSRLS`. Production startup checks that PostgreSQL applies RLS to that role.

## Production database setup

Use the migration role to apply the journal on a journal-managed database. On an existing database provisioned outside the journal, verify the existing schema before applying `migrations/0007_patient_portal_access.sql` in a transaction. The [migration guide](../database/drizzle-migrations.md) describes both paths.

Create the backend login separately from the migration role. In a `psql` session authenticated as the migration role, set its password with the interactive prompt.

```sql
CREATE ROLE cie_app LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE NOREPLICATION;
\password cie_app
```

Apply [the backend grants](../../script/grant-app-database-access.sql) with the migration role after the migration. The grants cover the app's own tables and sequences. For installations that enable RLS on every table, the script adds role-specific policies needed for sessions, authentication, and other server operations. The assessment policies continue to use the authenticated request scope.

```sh
psql "$CIE_MIGRATION_URL" -v ON_ERROR_STOP=1 --single-transaction -f script/grant-app-database-access.sql
```

Set the backend service's `DATABASE_URL` to the `cie_app` login and verify the connection before redeploying. On Supabase's shared session pooler, use the session-mode endpoint on port 5432 and `cie_app.<project-ref>` as the connection username. Set `DB_SSL=true` for the hosted connection. Keep the migration credentials separate from the backend's environment.

```sql
SELECT current_user, row_security_active('public.assessments'::regclass);
```

The runtime connection should return `cie_app` and `true`. If startup reports inactive row-level security, use this check against the same connection the app uses. Verify migration `0007` and that the effective role has neither `SUPERUSER` nor `BYPASSRLS`.

On Supabase, apply [the Data API grant restrictions](../../script/restrict-supabase-data-api-access.sql) with the database owner after the schema and runtime grants are in place. This removes direct access to the application's tables and sequences from the `anon` and `authenticated` roles. Browser requests reach these resources through Express.

```sh
psql "$CIE_MIGRATION_URL" -v ON_ERROR_STOP=1 --single-transaction -f script/restrict-supabase-data-api-access.sql
```

## Request and worker scope

The application places the authenticated account ID, email, and role in transaction-local PostgreSQL settings. The Express request and its repository operations share that transaction through AsyncLocalStorage. A successful response waits for the commit. An unsuccessful response or disconnected request rolls back. Queue workers establish the assessment owner's scope when they save a result.

Providers can access assessments they created or own. The application admin role receives broader scope through policy. A verified patient account can read only assessments with its UUID in `patient_user_id`. Patient names remain display data. Older assessments start with an empty portal link.

## Patient enrollment and sharing

1. The patient creates a portal account and verifies their email with the one-time code.
2. In Assessment History, the authorized clinician opens **Share to portal** on one assessment and confirms the patient's identity and verified portal email.
3. The patient can view the shared assessment and its trend entry. **Manage sharing** lets the clinician revoke the link. To correct a recipient, revoke the previous link before sharing again.

Sharing and revocation are recorded in the access audit log.

## Verification

The integration test creates a temporary database and a restricted role on an explicitly configured test server. It applies the migration journal, enrolls two synthetic patients with the same name, and exercises sharing, visibility, and revocation.

```sh
CIE_TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres \
  npm test -- tests/patient-portal.integration.test.ts
```
