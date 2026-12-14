# Replit development workspace

Use this configuration for a development workspace with synthetic data. See [local setup](README.md#local-setup) for Node.js, Python, and dependency versions.

1. Configure PostgreSQL and set `DATABASE_URL` in the workspace secrets. Apply the migration journal with `npm run db:migrate`.
2. Set `APP_URL` to the workspace's browser origin and configure `API_URL` and `PORT` for the forwarded Express server. Keep `VITE_API_BASE` unset for same-origin API calls.
3. Configure session and JWT secrets, and configure mail delivery to exercise account verification and password reset.
4. Install the Python requirements in `.venv` and follow the [model guide](ANALYSIS_README.md#local-cli) to prepare a local model. Set its matching signing configuration in the workspace.
5. Run `npm run dev`. Express serves the React frontend and API from the same port. Check `/health` and `/api/health` from the workspace to see service status.

Use the [user guide](docs/user-guide.md) to exercise the application and the [production deployment guide](docs/production-deployment.md) for hosted releases.
