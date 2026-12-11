# PostgreSQL row-level security

Migration `0007_patient_portal_access.sql` enables and forces row-level security on `assessments`. The server uses an application database role without `SUPERUSER` or `BYPASSRLS`. Production startup checks that PostgreSQL applies RLS to that role.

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
