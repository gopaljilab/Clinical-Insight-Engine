# PostgreSQL migrations

Run the migration journal with a migration role on a fresh database or a database already tracked by that journal.

```sh
DATABASE_URL=<database-for-migrations> npm run db:migrate
```

The command reads the ordered SQL files from `migrations/`. Run it before starting a release that requires new columns or policies. Use a separate restricted role for the running application. The role needs schema usage, table read/write privileges, and sequence usage. The deployment guide describes the patient portal upgrade.

Installations originally provisioned via `db:push` or standalone SQL need their existing schema and migration history checked before baselining. Compare the database with the historical migrations and apply the new release migration to the verified schema. Treat the migration journal as the source of truth for fresh installations.
