# ESLint and TypeScript checks

Run `npm run lint` and `npm run check` from the repository root. GitHub Actions runs both commands before the test and build steps.

The [ESLint configuration](../../.eslintrc.json) extends the recommended JavaScript and React rules. The [TypeScript configuration](../../tsconfig.json) defines the files and compiler options used by `npm run check`. Prefer ordinary types and local narrowing, and keep diagnostics free of patient or credential values. See the [contribution guide](../../CONTRIBUTING.md#validation) for the remaining checks.
