# PostgreSQL migrations

Use the ordered Drizzle journal in [migrations](../../migrations) for fresh databases and databases already tracked by that journal. Review schema changes and the SQL produced by `npx drizzle-kit generate` before adding a migration.

## Apply the journal

Run from the repository root with the migration role before releasing application code that needs the new schema. Set `CIE_MIGRATION_URL` in your shell from the database secret store.

```sh
DATABASE_URL="$CIE_MIGRATION_URL" npm run db:migrate
```

Apply the [runtime grants](../../script/grant-app-database-access.sql) with the migration role, then run the backend with its separate restricted connection. See [runtime role verification](../security/postgres-rls.md#production-database-setup).

## Upgrade a legacy database

For a database originally provisioned by `db:push` or standalone SQL, compare the existing schema and migration history with the ordered journal before applying changes. When the verified schema already matches the prerequisites for migration `0007` and that migration is the only missing change, apply it in a transaction with the migration role.

```sh
psql "$CIE_MIGRATION_URL" -v ON_ERROR_STOP=1 --single-transaction \
  -f migrations/0007_patient_portal_access.sql
```

Record the migration in the deployment's schema history. A direct SQL execution does not update the Drizzle journal. Reconcile the baseline before using the journal on that database. Keep legacy baselining and upgrades separate from the backend's runtime startup.
