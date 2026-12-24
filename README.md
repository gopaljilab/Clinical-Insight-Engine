<div align="center">

<img src="./clinical_insight_banner_v2.jpg" alt="Clinical Insight Engine — Preventive Diabetes Risk Assessment" width="100%" />

# 🩺 Clinical Insight Engine

### Explainable diabetes risk estimates for research and education

**Enter a synthetic record → Inspect the score → Change one input → Compare results**

<p>
  <img src="https://img.shields.io/badge/React-18.3-087EA4?style=flat-square&logo=react&logoColor=white" alt="React 18.3" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.6" />
  <img src="https://img.shields.io/badge/Vite-7.3-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 7.3" />
  <img src="https://img.shields.io/badge/Node.js-22-417E38?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 22" />
  <img src="https://img.shields.io/badge/Express-5-222222?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/scikit--learn-1.9-F7931E?style=flat-square&logo=scikitlearn&logoColor=white" alt="scikit-learn 1.9" />
  <br />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis 7" />
  <img src="https://img.shields.io/badge/SMART_on_FHIR-R4-007B83?style=flat-square" alt="SMART on FHIR R4 sandbox" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Compose" />
  <a href="https://github.com/gopaljilab/Clinical-Insight-Engine/actions/workflows/node-tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/gopaljilab/Clinical-Insight-Engine/node-tests.yml?branch=main&style=flat-square&label=Node%20CI" alt="Node CI on main" /></a>
  <a href="https://github.com/gopaljilab/Clinical-Insight-Engine/actions/workflows/python-tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/gopaljilab/Clinical-Insight-Engine/python-tests.yml?branch=main&style=flat-square&label=Python%20CI" alt="Python CI on main" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-15803D?style=flat-square" alt="MIT license" /></a>
</p>

**[Open the live demo](https://clinical-insight-engine.vercel.app/) · [See the gallery](#-visual-walkthrough--ui-gallery) · [Run locally](#local-setup) · [Browse the docs](docs/README.md)**

</div>

What makes a model score move from **18.4** to **37.2**? In the [worked example](#-inside-the-model), changing one input does it. Clinical Insight Engine lets you follow that change from a React form to a Python logistic regression model, inspect the contributing factors, and see the same result in clinician and patient views.

> [!WARNING]
> **Use synthetic data only.** The model was trained on 1,000 generated records. Its scores have no established clinical time horizon or calibration against patient outcomes. Do not use the app for diagnosis or patient care.

---

## 📑 Table of Contents

| Explore the app | Understand the system | Run and maintain it |
| --- | --- | --- |
| [Why Clinical Insight Engine?](#-why-clinical-insight-engine) | [Inside the model](#-inside-the-model) | [Getting started](#-getting-started) |
| [Key features](#-key-features) | [Architecture](#-architecture) | [Production deployment](#-production-deployment) |
| [Visual walkthrough](#-visual-walkthrough--ui-gallery) | [Tech stack](#-tech-stack) | [Verification](#-verification) |
| [Accounts and access](#-accounts-and-access) | [Project structure](#-project-structure) | [Troubleshooting](#-troubleshooting) |
| [User guide](docs/user-guide.md) | [API reference](#-api-reference) | [Contributing](#-contributing) |

---

## 💡 Why Clinical Insight Engine?

A score alone leaves a reader guessing how the model reached it. This project gives students, researchers, and developers a way to investigate the calculation and the software around it.

| Question | Where to look |
| --- | --- |
| Which inputs pushed this score up or down? | **Clinician View** shows the contributing factors and the model version behind the result. |
| What changes if I vary one measurement? | **Counterfactual Analysis** ranks hypothetical changes while keeping the saved assessment intact. |
| How do two observations compare? | **Patient History** compares saved entries side by side. **Progress Tracking** plots measurements over time. |
| How does the score distribution change across groups? | **Provider Analytics** summarizes the workspace. **Cohort Discovery** filters records by demographics, measurements, and history. |
| Who can see a shared result? | **My Health** shows the assessments linked to the signed-in portal account. |

---

## ✨ Key Features

### 1. Interactive assessments and reports

- **Live preview** updates the score as required fields become valid. Select **Run Risk Assessment** to save a result.
- **Two reading modes** pair a technical breakdown with a plain-language summary. Switch views or export a single assessment as a PDF.
- **History tools** support search, date and score filters, clinical notes, and CSV or PDF exports of the current filtered page.

### 2. Spreadsheet imports and SMART on FHIR

- **Bulk Import** accepts `.csv`, `.xlsx`, and `.xls` files up to 5 MB. Review invalid rows and duplicate-name warnings before confirming a batch.
- **Queued jobs** let the browser track a batch by ID. If polling receives HTTP 429, the client waits before checking the same job again.
- **Connect SMART on FHIR sandbox** opens the SMART Health IT R4 sample patient chooser. The app maps available fields into a new assessment. Review the imported values and enter any missing measurements before saving.

### 3. Patient portal and access management

**Patient View** changes the presentation of a result. To grant access, find the assessment in **Patient History**, select **Share to portal**, and confirm the recipient's verified portal email. The recipient can then open **My Health**. Use **Manage sharing** to revoke access.

---

## 📸 Visual Walkthrough & UI Gallery

Captured in Chromium against a local instance with synthetic accounts and records. The desktop screens follow one example from data entry through comparison.

### 1. New assessment and live preview

Sign in as a clinician and open **New Assessment**. Enter `Synthetic Example`, age 45, female, never smoked, with hypertension and heart disease both set to No. Set BMI to 24.5 kg/m², HbA1c to 5.8%, and glucose to 95 mg/dL. Leave the optional fields blank.

![Assessment form and live panel showing a 37.2 score with three contributing factors](docs/screenshots/01-assessment.png)

### 2. One saved result, two ways to read it

Select **Run Risk Assessment**. The clinician summary includes the model version and input values. Patient View keeps the same score and presents it in simpler language. Select either image to enlarge it.

| Clinician View | Patient View |
| --- | --- |
| [![Clinician summary with measurements and model version](docs/screenshots/02-clinician.png)](docs/screenshots/02-clinician.png) | [![Patient summary with the same 37.2 score and a plain-language explanation](docs/screenshots/03-patient.png)](docs/screenshots/03-patient.png) |

### 3. Counterfactual analysis

With the other inputs held fixed, changing the example BMI from 24.5 to 22 moves the model score from 37.2 to 32.2. The bars rank changes in model output. They cannot establish what would happen to a person's health.

![Counterfactual chart ranking the model response to three hypothetical input changes](docs/screenshots/04-what-if.png)

### 4. Provider analytics

The workspace contains 37 assessments, including repeated examples. The chart counts assessments, so one synthetic person can contribute several entries.

![Provider analytics with a score distribution chart and a list of synthetic assessments](docs/screenshots/05-analytics.png)

### 5. Mobile workspace

<p align="center">
  <img src="docs/screenshots/06-mobile-assessment.png" width="31%" alt="New assessment on a narrow screen" />
  <img src="docs/screenshots/07-mobile-history.png" width="31%" alt="Mobile history search, filters, and exports" />
  <img src="docs/screenshots/08-mobile-analytics.png" width="31%" alt="Mobile analytics summary and score distribution" />
</p>

---

## 🧠 Inside the Model

### A reproducible experiment

Use the [gallery record](#-visual-walkthrough--ui-gallery) and vary only HbA1c. These responses came from the local preview API with model version `146f09587948dbc5` and `fallback_used: false`.

| HbA1c input | Score out of 100 | Model tier | Change from the first preview |
| ---: | ---: | :--- | ---: |
| 5.2% | 18.4 | 🟢 Low | Baseline |
| 5.8% | 37.2 | 🟠 Moderate | +18.8 points |
| 6.2% | 53.0 | 🔴 High | +34.6 points |

These tiers belong to the software. The ML model labels scores below 20 **low**, 20 to below 50 **moderate**, and 50 or above **high**. The optional heuristic demo uses [different thresholds](docs/prediction-metrics.md).

### From inputs to a score

1. **Collect eight core inputs** — age, gender, smoking history, hypertension, heart disease, BMI, HbA1c, and blood glucose. The name identifies the displayed record and stays outside the model.
2. **Prepare twelve features** — use inference defaults of 80 for insulin and 20 for skin thickness when omitted, encode categorical values, and apply the fitted standard scaler.
3. **Calculate the score** — a class-weighted logistic regression maps the standardized vector $x$ to the positive-class score, rounded to one decimal place.

$$
s(x) = \frac{100}{1 + \exp\left[-\left(\beta_0 + \sum_{j=1}^{12} \beta_j x_j\right)\right]}
$$

Each $\beta_j x_j$ contributes to the model's log-odds. The explanation groups the smoking indicators together. These contributions describe the fitted model and cannot establish causation.

[Model guide](ANALYSIS_README.md) · [Training code](analyze.py) · [Release manifest](diabetes_model.pkl.manifest.json) · [Validation limits](docs/clinical-validation.md)

---

## 🏗 Architecture

```mermaid
flowchart TD
    Browser["React workspace and patient portal"]
    Vercel["Vercel · static assets and rewrites"]
    API["Railway · Express API"]
    ML["Python inference process"]
    DB[("Supabase PostgreSQL")]
    Redis[("Private Redis")]
    Worker["BullMQ worker"]
    Sandbox["SMART Health IT R4 sandbox"]

    Browser <-->|HTTPS| Vercel
    Browser <-->|Sample patient and observations| Sandbox
    Vercel -->|API and health requests| API
    API <-->|Sessions and scoped records| DB
    API <-->|Preview and synchronous inference| ML
    API -->|Queued submissions| Redis
    Redis --> Worker
    Worker -->|Inference| ML
    Worker -->|Save results| DB
```

Locally, Express serves both the Vite frontend and the API on one port. The queue worker runs in the backend process when Redis is available. Preview requests go directly to the inference service.

## 🛠 Tech Stack

| Layer | Technologies | Responsibility |
| --- | --- | --- |
| Workspace | React 18, TypeScript, Vite, Tailwind CSS, Radix UI | Forms, navigation, responsive layouts, and themes |
| Data and charts | TanStack Query, Recharts | Server state, trends, and comparison charts |
| Backend | Node.js 22, Express 5, Zod, OpenAPI 3 | Sessions, validation, API routes, and documentation |
| Storage | PostgreSQL, Drizzle ORM | Assessments, users, sessions, migrations, and access policies |
| Inference | Python 3.12, pandas, NumPy, scikit-learn | Training, preprocessing, scoring, and explanations |
| Integrations | SMART on FHIR R4, BullMQ, Redis | Sample imports and background jobs |
| Delivery | Docker, GitHub Actions, Vercel, Railway | Builds, checks, and hosting |

---

## 🚀 Getting Started

### Local setup

Use [Node.js 22](.nvmrc), Python 3.12, and PostgreSQL 16. Redis is optional for background processing. The commands below use a macOS or Linux shell.

#### 1. Install dependencies

Use a fresh clone for this walkthrough. Local training replaces the model, signature, and manifest in that clone. Keep those generated files out of commits.

```sh
git clone https://github.com/gopaljilab/Clinical-Insight-Engine.git
cd Clinical-Insight-Engine
npm ci
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cp .env.example .env
```

#### 2. Configure the database and secrets

Create an empty local PostgreSQL database named `clinical_insight_engine`. Alternatively, run `docker compose up -d db redis` to start both services with the [Compose defaults](docker-compose.yml).

Edit the existing entries in `.env`. Keep this file private.

| Setting | Local value |
| --- | --- |
| `DATABASE_URL` | Uncomment the local PostgreSQL URL and match your credentials. Compose defaults to `postgresql://postgres:postgres@localhost:5432/clinical_insight_engine`. |
| `SESSION_SECRET`, `JWT_SECRET`, `MODEL_SIGNING_KEY` | Replace each placeholder with a different random value. Run `openssl rand -hex 32` once per value. |
| `APP_URL`, `API_URL` | Keep both at `http://localhost:5001` for the default development server. |
| `REDIS_URL` | Use `redis://localhost:6379` for local Redis. If Redis is unreachable, the server disables the queue and can process assessments synchronously. |

#### 3. Train a local model and start the app

The Python CLI reads the signing key from the shell. The first command below loads the key from `.env` for this session. Leave `EXPECTED_MODEL_SHA256` unset for local training.

If you have the matching release signing key, use it with the original release files and skip the `train` command. See the [model guide](ANALYSIS_README.md) for details.

```sh
export MODEL_SIGNING_KEY="$(node --env-file=.env -p 'process.env.MODEL_SIGNING_KEY')"
.venv/bin/python analyze.py train
.venv/bin/python analyze.py verify
npm run db:migrate
npm run dev
```

#### 4. Register a local clinician

Open [local registration](http://localhost:5001/login?mode=register). Use synthetic details such as `clinician@example.test` and license number `DEMO-001`. Enter the six-digit code from the terminal running `npm run dev`. Development mode simulates email delivery, so no mail provider is needed. Then [try the sample assessment](#-visual-walkthrough--ui-gallery).

For the admin dashboard, optionally set `SEED_DB=true`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` before starting the development server against an empty local database. This creates an administrator and sample records.

<details>
<summary>Windows PowerShell and Docker Compose</summary>

In PowerShell, use `py -3.12 -m venv .venv`, `Copy-Item .env.example .env`, and `.venv\Scripts\python.exe` in place of `.venv/bin/python`. Load the key with `$env:MODEL_SIGNING_KEY = node --env-file=.env -p "process.env.MODEL_SIGNING_KEY"`.

To run the full stack with `docker compose up --build`, use the original release files and matching signing key. The image pins the release artifact hash. In the app container, use `PORT=5000`, database host `db`, and Redis host `redis`. Open `http://localhost:5001` on the host. The app container runs migrations at startup.

</details>

### Check your setup

| Local endpoint | What to check |
| --- | --- |
| [`/health`](http://localhost:5001/health) | For ML inference, look for `model_loaded: true` and `prediction_method: "ml_model"`. HTTP 200 alone only confirms the endpoint responded. |
| [`/api/health`](http://localhost:5001/api/health) | Expect `db: "connected"` and `python: "available"`. Queued jobs also need `redis: "connected"`. |
| [`/api-docs`](http://localhost:5001/api-docs) | Browse the OpenAPI UI or download the [JSON specification](http://localhost:5001/api-docs/openapi.json). |

---

## 👥 Accounts and Access

| Account | How to try it | Access |
| --- | --- | --- |
| Clinician | [Register locally](http://localhost:5001/login?mode=register) and complete verification | Create assessments, inspect results, import records, and manage sharing within the account's scope. |
| Patient | Use the separate [patient portal](http://localhost:5001/patient-login) and verify a different synthetic email | Read individual assessments shared with that account and view trends in **My Health**. |
| Administrator | Configure the optional development seed before startup | Inspect user management, audit logs, queue status, and model monitoring. |

### 🛡️ Data and model safeguards

- **Row-level access** — The hosted app uses a restricted PostgreSQL role. Requests and background workers set the account context for assessment operations. [Database policies](docs/security/postgres-rls.md)
- **Portal sharing** — Each share links an assessment to a verified account ID. Matching names grant no access. Sharing and revocation are logged. Downloaded reports remain outside the portal's control. [Privacy guide](docs/data-privacy.md)
- **Model integrity** — The release image pins the model digest. The loader checks the signature, manifest, and dataset digest before using the packaged model. [Release verification](ANALYSIS_README.md#release-verification)

---

## 📁 Project Structure

```text
Clinical-Insight-Engine/
├── client/src/         React pages, forms, charts, and query hooks
├── server/             Express API, authentication, workers, and reporting
├── shared/             Assessment schemas, routes, and SMART configuration
├── migrations/         Drizzle journal and PostgreSQL policies
├── analyze.py          Training, verification, and inference commands
├── app/                Python model loading and input utilities
├── services/           Python data readers and supporting services
├── script/             Build, migrations, and database grants
├── tests/              Integration, browser, and model tests
├── docs/               User, API, deployment, and validation guides
└── .github/workflows/  Automated checks
```

## 📡 API Reference

Open [Swagger UI](http://localhost:5001/api-docs) on a running local backend. The [assessment API guide](docs/api/diabetes-prediction-api.md) describes request bodies, authorization, and error responses.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/csrf-token` | Issue a CSRF token and cookie for protected requests. |
| `POST` | `/api/assessments/preview` | Calculate a score without saving the record. |
| `POST` | `/api/assessments` | Save immediately or return a queued job ID. |
| `POST` | `/api/assessments/bulk` | Submit a batch of validated records. |
| `GET` | `/api/assessments/jobs/:id` | Check job progress and retrieve the result. |
| `GET` | `/api/assessments` | Search, filter, sort, and page through accessible records. |
| `POST` | `/api/assessments/what-if` | Simulate a change to assessment inputs. |
| `POST` | `/api/ingest/fhir/parse` | Map a FHIR R4 bundle into form fields for review. |
| `PUT` | `/api/assessments/:id/portal-access` | Share with a verified email or revoke with `null`. |
| `GET` | `/api/patient/assessments` | List records shared with the current portal account. |

### Reproduce the gallery preview

Send this JSON to `POST /api/assessments/preview` with a verified clinician session. Fetch `/api/csrf-token` in that session first. Keep both cookies and pass the returned `token` in the `X-CSRF-Token` header.

```json
{
  "patientName": "Synthetic Example",
  "age": 45,
  "gender": "Female",
  "smokingHistory": "never",
  "hypertension": false,
  "heartDisease": false,
  "bmi": 24.5,
  "hba1cLevel": 5.8,
  "bloodGlucoseLevel": 95
}
```

Selected fields from the local response for this example are shown below.

```json
{
  "riskScore": 37.2,
  "riskCategory": "MODERATE",
  "prediction_method": "ml_model",
  "model_version": "146f09587948dbc5",
  "fallback_used": false
}
```

---

## 🌐 Production Deployment

| Service | Role in the hosted demo | Check when deploying a fork |
| --- | --- | --- |
| **Vercel** | Serves `dist/public` and proxies `/api/*` and `/health` | Replace both destinations in [vercel.json](vercel.json) with your own backend. Leave `VITE_API_BASE` unset for same-origin routing. |
| **Railway** | Builds the [Dockerfile](Dockerfile) and runs Express and Python | Match the listener port, application origins, and release signing key. Register the same Google callback URL on Railway and in the OAuth client. |
| **Supabase** | Hosts PostgreSQL | Apply [migrations](docs/database/drizzle-migrations.md) with a migration role. Verify row-level security with the restricted runtime role. |
| **Redis** | Holds queued jobs on the private network | Set `REDIS_URL` on the backend and check `/api/health` after startup. |

> [!IMPORTANT]
> The checked-in rewrites point to the project's hosted demo. Update them **before publishing a fork** so requests reach your deployment. Follow the [production guide](docs/production-deployment.md) for the callback path, environment settings, and release checks.

## 🧪 Verification

Local results for [revision `1a88a0d8`](https://github.com/gopaljilab/Clinical-Insight-Engine/commit/1a88a0d8104d41eb4a120117a34288b5253b9f32) with Node.js 22, Python 3.12, and a disposable PostgreSQL 16 instance.

| Check | Observed result | Coverage |
| --- | --- | --- |
| Vitest | **903 passed** across 88 files | React components, API handlers, job tracking, and PostgreSQL portal integration |
| pytest | **180 passed** plus 34 subtests | Python preprocessing, model behavior, and supporting utilities |
| Local walkthrough | **Registration, preview, and save succeeded** | OTP verification, ML inference, a 36-row batch, and a single saved result |

Run the standard checks from the repository root.

```sh
npm run lint
npm run check
npm test
npm run test:python
npm run build
```

- **PostgreSQL integration** runs during `npm test` when `CIE_TEST_DATABASE_URL` points to a disposable instance with permission to create databases and roles. See the [portal test](tests/patient-portal.integration.test.ts).
- **Browser tests** run separately. The [Playwright configuration](playwright.config.ts) expects port 5000. Stop the development server, install Chromium with `npx playwright install chromium`, and run `PORT=5000 CORS_ORIGINS=http://localhost:5000 npm run test:e2e` in a macOS or Linux shell.

## ❓ Troubleshooting

<details>
<summary><strong>Where is my local sign-in code?</strong></summary>

Look in the terminal running `npm run dev` for the latest six-digit code for your test email. Development mode simulates mail. The hosted app uses the configured mail provider.

</details>

<details>
<summary><strong>Why does the API respond while the preview is unavailable?</strong></summary>

Check `/health` for `model_loaded: true`. For a local model, verify that the CLI and server use the same signing key and Python environment. For a packaged model, check the release hash and matching signature. See [model verification](ANALYSIS_README.md#release-verification).

</details>

<details>
<summary><strong>Why did startup report a database or Redis error?</strong></summary>

PostgreSQL is required. Check `DATABASE_URL`, ensure the database exists, and run `npm run db:migrate`. A Redis connection failure disables the background queue. Start Redis, check `REDIS_URL`, restart the backend, and inspect `/api/health`.

</details>

<details>
<summary><strong>Why is the page blank or sign-in returning 404?</strong></summary>

Locally, use the same hostname and port in the browser, `APP_URL`, `API_URL`, and `CORS_ORIGINS`. For a hosted frontend, check that the API rewrite precedes the single-page app fallback. Verify the backend URL and Google callback in the [deployment guide](docs/production-deployment.md).

</details>

<details>
<summary><strong>Why are some fields blank after a SMART import?</strong></summary>

The selected sandbox record may lack a supported observation. Check the imported values, fill any missing required fields with synthetic measurements, and review the preview before saving.

</details>

---

## 🤝 Contributing

1. Check the [issue tracker](https://github.com/gopaljilab/Clinical-Insight-Engine/issues) and start a focused branch from `main`.
2. Use synthetic fixtures, add tests for changed behavior, and update the relevant guide.
3. Run the [verification checks](#-verification) and include the results in your pull request. For UI changes, add desktop and mobile screenshots.

[Contribution guide](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security policy](SECURITY.md) · [Changelog](CHANGELOG.md)

## 👤 Author and Contributors

**Gopal Gupta** · [@gopaljilab](https://github.com/gopaljilab)

<a href="https://github.com/gopaljilab/Clinical-Insight-Engine/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=gopaljilab/Clinical-Insight-Engine" alt="Project contributors" />
</a>

## ⚖️ License

Released under the [MIT License](LICENSE).

<div align="center">

**[Open the demo](https://clinical-insight-engine.vercel.app/) · [Documentation](docs/README.md) · [Back to top](#-clinical-insight-engine)**

</div>
