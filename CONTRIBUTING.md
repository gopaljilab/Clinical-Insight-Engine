# Contributing to Clinical Insight Engine

Check the issue tracker and open pull requests before starting. Keep each pull request focused and follow the [code of conduct](CODE_OF_CONDUCT.md).

## Local development

Follow [local setup](README.md#local-setup) for the pinned runtimes, `npm ci`, development environment, and PostgreSQL migrations. Use a disposable database and synthetic records. Configure local mail delivery to exercise verification, sign-in, and password reset flows. To test the patient portal, create a separate verified portal account and share an assessment from History.

Create your branch from the latest `main`. Keep schema changes in the Drizzle migration journal and review the generated SQL. See the [migration guide](docs/database/drizzle-migrations.md).

## Validation

```sh
npm run lint
npm run check
npm test
npm run test:python
npm run build
```

Run the relevant Playwright flows with a local app and synthetic test accounts when changing sign-in, assessment, or History. Check narrow and wide layouts, keyboard navigation, dialog focus, long labels, loading and error states, and the supported themes. Confirm changed assessment workflows handle both immediate and queued results when applicable.

The PostgreSQL portal integration test requires a disposable test database server. See the [RLS verification command](docs/security/postgres-rls.md#verification). GitHub Actions run Node lint, type checks, unit tests, a production build, Python tests, and PostgreSQL portal integration.

## Documentation and review

- Update the relevant user, API, deployment, or model guide when behavior changes. Add a summary under **Unreleased** in the changelog.
- Run `npm run docs:generate` after changing documented TypeScript APIs. Review the generated diff under `docs/typedoc/`.
- Summarize the change and list the checks you ran. Link the relevant issue and include synthetic screenshots for visual changes.
- Keep environment files, credentials, private deployment details, and personal data out of commits and screenshots. Use the [security policy](SECURITY.md) to report vulnerabilities privately.
