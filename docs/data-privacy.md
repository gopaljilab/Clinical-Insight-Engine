# Data privacy

Use synthetic records, names, contact details, and measurements in the workspace. Use synthetic CSV, Excel, and FHIR files, and keep credentials and private deployment details out of the repository.

## Assessment and portal access

Production deployments enforce [PostgreSQL row-level security](security/postgres-rls.md) through a restricted database role. App sessions and queue workers establish the relevant account scope for database operations. Providers can access records they created or own, and applicable administrator access is governed by policy.

Portal access is granted per assessment to a verified patient account. The clinician confirms the intended recipient, and can revoke the share from History. Names are display values. Sharing and revocation are written to the access audit log.

Treat generated PDF and CSV files as copies outside the application's access controls. Revoking a portal share applies to subsequent portal access. See [logging redaction](security/logging-redaction.md) for handling sensitive values in diagnostic output.

## Retention settings

The [retention policy helper](../server/services/data-retention-policy.ts) determines cleanup eligibility. Actual deletion requires a cleanup process that uses the helper.

| Record type | Default | Environment setting |
| --- | --- | --- |
| Assessments | 7 years | `ASSESSMENT_RETENTION_DAYS` |
| Patient records | 7 years | `PATIENT_RETENTION_DAYS` |
| Export artifacts | 30 days | `EXPORT_RETENTION_DAYS` |
| Audit metadata | 10 years | `AUDIT_RETENTION_DAYS` |
