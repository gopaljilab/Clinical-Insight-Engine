# Diabetes assessment API

Use synthetic data with these endpoints. Start the backend and open `/api-docs` for its interactive OpenAPI reference or `/api-docs/openapi.json` for the specification. The shared assessment inputs are defined in [shared/schema.ts](../../shared/schema.ts).

## Authentication and errors

Most assessment endpoints require a verified clinician session. Keep the session cookie returned by the auth flow and send cookies with API calls. For endpoints that require CSRF protection, fetch `GET /api/csrf-token`, keep its cookie, and send the returned `token` as the `X-CSRF-Token` header. This applies to preview and portal sharing. Production writes must include an allowed browser origin. Patient portal endpoints use the separate portal session.

Common responses include `400` for invalid input, `401` for missing authentication, `403` for blocked credentials, origin, or CSRF checks, `404` for an unavailable record, `429` for rate limits, and `503` for unavailable model inference. Use the [error handling guide](../api-error-handling.md) for error envelopes.

## Create or preview an assessment

`POST /api/assessments` saves an assessment. `POST /api/assessments/preview` returns an estimate without creating a record.

```json
{
  "patientName": "Synthetic Example",
  "age": 45,
  "gender": "Female",
  "hypertension": false,
  "heartDisease": false,
  "smokingHistory": "never",
  "bmi": 24.5,
  "hba1cLevel": 5.2,
  "bloodGlucoseLevel": 95
}
```

`gender` accepts `Male` or `Female`. `smokingHistory` accepts `never`, `former`, `current`, or `No Info`. The two comorbidity fields are booleans and default to `false` when omitted. BMI is in kg/m², HbA1c is a percentage, and blood glucose is in mg/dL. `insulin` and `skinThickness` accept optional numeric values.

Preview returns `200` with `riskScore`, `riskCategory`, `factors`, and inference provenance fields `prediction_method`, `model_version`, and `fallback_used`. A saved result returns `201`, or `202` with `jobId` when queued. Poll `GET /api/assessments/jobs/:id` as the submitting user. Look for `status: "completed"` and its `result`, or `status: "failed"` and its `error`.

## History and cohorts

| Endpoint | Behavior |
| --- | --- |
| `GET /api/assessments` | Lists accessible assessments. Supports `page`, `limit`, `cursor`, `searchTerm`, `riskCategory`, `gender`, `minAge`, `maxAge`, `startDate`, `endDate`, `sortBy`, and `order`. Use `YYYY-MM-DD` for dates. |
| `GET /api/assessments/search` | Search by `q`, optional `riskCategory`, `limit`, and `cursor`. |
| `GET /api/assessments/:id` | Retrieves a single accessible assessment. |
| `PATCH /api/assessments/:id/note` | Updates the assessment's `clinicalNote`. |
| `GET /api/assessments/export.csv` | Downloads scoped records matching the supplied list filters. History's CSV and PDF actions use its current filtered page. |
| `GET /api/assessments/patient/:patientName/trends` | Returns accessible records matching the URL-encoded patient name. |
| `POST /api/assessments/what-if` | Runs a what-if simulation for the supplied inputs. |
| `GET /api/assessments/cohort` | Returns summaries for accessible records matching the cohort filters. |

For cohort filtering, use `minAge`/`maxAge`, `minBmi`/`maxBmi`, `minHba1c`/`maxHba1c`, `minGlucose`/`maxGlucose`, and optional `gender`, `riskCategory`, and `smokingHistory` (`Never`, `Former`, `Current`). Pass `hypertension=true` or `hypertension=false` and `heartDisease=true` or `heartDisease=false` for either status. Omit a condition to include both statuses.

## Imports and integrations

- `POST /api/assessments/bulk` takes `{"assessments": [...]}`, where each item follows the assessment input schema. A synchronous run returns `201` with `assessments` and `count`. A queued run returns `202` with `jobId` and `batchId`. Poll the jobs endpoint for the completed result.
- Bulk Import in the browser parses CSV and Excel locally and sends validated JSON rows after confirmation. The separate `POST /api/upload/lab-results` endpoint accepts a multipart CSV `file` up to 5 MB and 100 rows.
- `POST /api/ingest/fhir/parse` maps a supported FHIR R4 Bundle to the internal input shape for review. `POST /api/ingest/fhir` maps the bundle, runs inference, and persists an assessment. The parser reads `Patient`, `Observation`, and supported `DocumentReference` entries. Review mapped values and source snippets when available, especially when notes contributed to the extracted inputs. See the [FHIR parser](../../server/services/fhirParser.ts) for the exact mappings.

## Portal and health

- `PUT /api/assessments/:id/portal-access` takes `{"email":"patient@example.test"}` to share or `{"email":null}` to revoke. The clinician must be authorized for the assessment, and the recipient account must be active and verified. Revoke an existing link before sharing to a different account.
- `/api/patient/auth` contains portal registration, email verification, sign-in, sign-out, and current-account endpoints. The patient session can read shared records at `GET /api/patient/assessments` and trends at `GET /api/patient/trends`.
- `GET /health` reports `api_available`, `model_loaded`, the prediction method, and any verified model manifest. `GET /api/health` reports connectivity and runtime checks. For ML readiness, inspect the model fields as well as the HTTP status.
