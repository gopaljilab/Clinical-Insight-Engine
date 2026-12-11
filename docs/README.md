# Documentation

| Topic | Guide |
| --- | --- |
| Install and run locally | [Project README](../README.md) |
| Clinician workspace and patient portal | [User guide](user-guide.md) |
| API requests, imports, jobs, and FHIR | [Assessment API](api/diabetes-prediction-api.md) |
| Model experiments and release artifacts | [Model guide](../ANALYSIS_README.md) and [clinical validation](clinical-validation.md) |
| Deployment | [Production deployment](production-deployment.md) and [Docker build stages](deployment/docker-multi-stage.md) |
| Database | [Migration workflow](database/drizzle-migrations.md) and [row-level security](security/postgres-rls.md) |
| Privacy and safety | [Data privacy](data-privacy.md), [logging redaction](security/logging-redaction.md), and [security policy](../SECURITY.md) |
| API errors and headers | [Error handling](api-error-handling.md) and [Helmet configuration](security/helmet-configuration.md) |
| Operations | [Centralized logging](architecture/elasticsearch-logging.md) |
| Contribution and releases | [Contributing](../CONTRIBUTING.md), [ESLint and TypeScript checks](formatting/eslint-standards.md), and [changelog](../CHANGELOG.md) |
| Generated TypeScript reference | [TypeDoc](typedoc/index.html), generated with `npm run docs:generate` |

The backend serves the OpenAPI UI at `/api-docs` and the specification at `/api-docs/openapi.json` during local development.
