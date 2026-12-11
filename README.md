<p align="center">
  <img src="./clinical_insight_banner_v2.jpg" alt="Clinical Insight Engine — Preventive Diabetes Risk Assessment" width="100%" />
</p>

# Clinical Insight Engine

Clinical Insight Engine is an open-source research prototype for exploring interpretable diabetes risk estimates with synthetic data. A React workspace presents the results of a Python logistic regression model in clinician and patient views.

> [!WARNING]
> Use synthetic patient data only. The application is intended for education and research. It must not be used for diagnosis or to guide patient care.

## What you can do

- Run an assessment with eight core model inputs and optional insulin and skin thickness measurements. Review a live preview before saving.
- Inspect score drivers and model provenance in Clinician View, switch to plain-language Patient View, or download a PDF report.
- Filter and page through Assessment History, compare records, track progress, and export the visible page.
- Preview and import synthetic CSV or Excel records, explore cohorts, and model hypothetical input changes.
- Import supported FHIR R4 data for review or connect to a configured SMART on FHIR environment.
- Share an individual assessment with a verified patient portal account. Clinicians can later revoke access.

See the [user guide](docs/user-guide.md) for workflows and the [documentation index](docs/README.md) for technical references.

## Local setup

Use Node.js 22 from [.nvmrc](.nvmrc), Python 3.12, and PostgreSQL. Redis is optional for queued inference. For local experiments that train a model, use a disposable checkout because training writes the model files beside `analyze.py`.

```sh
git clone https://github.com/gopaljilab/Clinical-Insight-Engine.git
cd Clinical-Insight-Engine
npm ci
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cp .env.example .env
```

Create a local PostgreSQL database. In `.env`, set `DATABASE_URL`, set both `APP_URL` and `API_URL` to `http://localhost:5001`, and replace the sample application secrets. Set email credentials if you need to exercise email verification or password reset. For local inference, follow the [model guide](ANALYSIS_README.md#local-cli) in a disposable checkout and put the same signing configuration in its `.env`. If you have the reviewed model's matching signing key, you can use that artifact directly.

```sh
npm run db:migrate
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env`, `py -3.12 -m venv .venv`, and `.venv\Scripts\python.exe -m pip install -r requirements.txt` for the corresponding setup commands.

Open **http://localhost:5001**. The development Express server serves both the Vite frontend and the API. Check `/health` for inference readiness and `/api/health` for database, Redis, and Python availability.

For a containerized development setup, `docker compose up --build` runs the app, PostgreSQL, and Redis. Open **http://localhost:5001** with the default Compose port mapping. If a local `.env` exists, ensure its database connection resolves from inside the app container and keep its internal `PORT` at `5000` with the default mapping. The Compose image pins the reviewed model artifact and needs its matching signing key for inference.

### Troubleshooting

- If PostgreSQL is unreachable, check the service and confirm the database in `DATABASE_URL` exists. Apply migrations before running the application.
- If `/health` returns `model_loaded: false`, check the Python version, installed requirements, and artifact signing configuration.
- If port 5001 is occupied, choose a free `PORT` and update the local URLs and allowed origins to match.

## Architecture

| Path | Responsibility |
| --- | --- |
| `client/src/` | React 18, Vite, Tailwind, Radix UI, and TanStack Query |
| `server/` | Express 5 routes, authentication, reporting, and inference orchestration |
| `shared/` | Drizzle schemas, Zod validation, and shared API types |
| `migrations/` | PostgreSQL schema and row-level access policies |
| `analyze.py`, `app/` | Training, model verification, inference daemon, and Python utilities |
| `tests/` | TypeScript, Python, database integration, and browser test coverage |

The backend uses PostgreSQL for sessions and assessments. It calls a persistent Python inference process for model-backed predictions. Redis enables queuing. Hosted backends require a restricted database login and the HMAC key for the signed release model. See the [deployment guide](docs/production-deployment.md) and [PostgreSQL row-level security guide](docs/security/postgres-rls.md).

## API and model

- [Assessment API](docs/api/diabetes-prediction-api.md) for payloads, status codes, and integration endpoints. Open `/api-docs` on the local backend for the OpenAPI reference.
- [Model guide](ANALYSIS_README.md) for the training pipeline, CLI commands, and release artifacts.
- [Clinical validation](docs/clinical-validation.md) and [prediction metrics](docs/prediction-metrics.md) for evaluation scope and interpretation.
- [Data privacy](docs/data-privacy.md) for synthetic-data handling and portal sharing.

## Contributing

Read the [contribution guide](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md), [security policy](SECURITY.md), and [changelog](CHANGELOG.md). The project is maintained by [Gopal Gupta](https://github.com/gopaljilab) and released under the [MIT license](LICENSE).

<a href="https://github.com/gopaljilab/Clinical-Insight-Engine/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=gopaljilab/Clinical-Insight-Engine" alt="Project contributors" />
</a>
