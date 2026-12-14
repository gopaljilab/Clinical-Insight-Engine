# Production deployment

Deploy the backend from the repository's Dockerfile. The container runs the Express API, serves the compiled React app, and starts the Python inference process. A Vercel frontend can serve `dist/public` and proxy browser API calls to the backend over HTTPS.

## Build and host the backend

Build from the repository root so the model, signature, manifest, and dataset are in the build context. The image installs Node and Python and verifies the release artifact at runtime. Its default container port is `5000`. When the host injects `PORT`, route traffic to that port.

```sh
docker build --pull -t clinical-insight-engine:release .
docker run --rm --env-file backend.production.env -p 5000:5000 clinical-insight-engine:release
```

Keep the local environment file outside version control or configure its values directly in the host's secret settings. On Render, select the Docker runtime. On Railway, deploy with the Dockerfile and keep the service's root directory at the repository root. Generate a public HTTPS domain in Railway if an external frontend or browser must reach the backend directly. Configure the target port to match the actual listener. See [Railway public networking](https://docs.railway.com/networking/public-networking) and [the Docker stages](deployment/docker-multi-stage.md).

## Prepare the database

Apply the journal with a dedicated migration role before starting a release that depends on those changes. For a legacy database that predates the migration journal, verify the schema and migration history first. See [database migrations](database/drizzle-migrations.md).

Set the backend's `DATABASE_URL` to the restricted application role, which requires the app grants and active row-level security on `assessments`. Hosted database connections may require TLS. For Supabase's shared session pooler, use its session-mode endpoint and the custom role's qualified username. See [Supabase PostgreSQL connections](https://supabase.com/docs/guides/database/connecting-to-postgres) and [PostgreSQL row-level security](security/postgres-rls.md).

## Backend environment

| Setting | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | The listener port assigned by the host, or the image default `5000` |
| `APP_URL` | Public frontend origin used for emailed links |
| `API_URL` | Public backend origin used for server callbacks |
| `CORS_ORIGINS` | Comma-separated list of approved exact origins, including the browser frontend |
| `TRUST_PROXY_HOPS` | Number of trusted proxy hops for the actual network path. Without an override, the app defaults to one hop on Render or Vercel and zero elsewhere. |
| `DATABASE_URL`, `DB_SSL` | Restricted backend connection and the provider's TLS settings |
| `SESSION_SECRET`, `JWT_SECRET` | Independent random values. The JWT secret must be at least 32 characters. |
| `SESSION_COOKIE_SECURE` | `true` for public HTTPS. The production `false` override applies only to loopback HTTP. |
| `MODEL_SIGNING_KEY` | Matching release HMAC key, at least 32 characters. Keep `ALLOW_DEV_MODEL_SIGNING` unset or `0`. |
| `PREDICTION_MODE` | `ml`, the default |
| `REDIS_URL` | Private Redis connection for queued assessments. On Railway, use `${{Redis.REDIS_URL}}` and verify `/api/health` reports Redis connected. |
| Mail provider | Set `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, and `EMAILJS_PUBLIC_KEY` for EmailJS, `RESEND_API_KEY` for Resend, or `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` for SMTP. Configure any provider-specific sender or authentication settings as needed. |

The Dockerfile sets `EXPECTED_MODEL_SHA256` to the reviewed artifact hash. Update that pin together with the approved artifact and its supporting files. The inference daemon checks the hash, HMAC signature, manifest, and dataset digest before loading the release. The production rule-based mode is restricted to demos configured with `ALLOW_RULE_BASED_DEMO=true`.

## Vercel frontend

Use `npm run build` and the output directory `dist/public`. Leave `VITE_API_BASE` unset so API requests and session cookies use the frontend origin. The checked-in configuration forwards `/api/:path*` and `/health` to `https://clinical-insight-engine-production.up.railway.app`. If the backend moves, update both rewrite targets and redeploy the frontend. [Vercel configuration](../vercel.json) · [Vercel rewrites](https://vercel.com/docs/routing/rewrites)

For Google sign-in, set `GOOGLE_REDIRECT_URI` on Railway to `https://clinical-insight-engine.vercel.app/api/auth/oauth2/google/callback` and register the same URL with the Google OAuth client. The sign-in request and callback both use the Vercel origin so the browser sends the same session cookie. [Google OAuth redirect URI configuration](https://developers.google.com/identity/protocols/oauth2/web-server#creatingcred)

## Deployment checks

1. Confirm the production backend starts with the restricted database role. If it reports inactive assessment RLS, verify migration `0007` and the effective role before retrying.
2. Request `/health` on the backend and via the frontend proxy. Confirm `api_available: true`, `model_loaded: true`, and `prediction_method: "ml_model"`.
3. Compare the reported `training_manifest` against the [release manifest](../diabetes_model.pkl.manifest.json). The reported model version is the first 16 characters of the verified artifact digest when the daemon reports it.
4. Verify sign-in, opening a bookmarked workspace route, previewing, and saving a synthetic assessment. Verify that ML-backed results report the intended model and `fallback_used: false` (serialized as `fallbackUsed` on saved assessment rows).
5. For a portal release, share one synthetic assessment with a verified account, open it in **My Health**, then revoke the share and confirm it disappears.

`GET /health` can return HTTP 200 while the model is unavailable. ML assessment requests return `503` when inference is unavailable. Originless `GET` and `HEAD` can reach health checks, registered SPA routes and assets, and API routes. Route-level authentication still applies. Production writes require an approved request origin.

## Patient portal upgrade

Migration `0007_patient_portal_access.sql` adds portal account access and forces RLS for assessments. Apply it and verify the app role before releasing. Historical assessments remain unlinked until an authorized clinician shares them. See [portal enrollment and sharing](security/postgres-rls.md#patient-enrollment-and-sharing).
