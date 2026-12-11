# Frontend development

The client is React 18 with Vite and TypeScript. Tailwind and Radix UI provide styling and accessible primitives. TanStack Query manages server state, React Hook Form and Zod validate forms, Recharts renders data visualizations, and i18next provides translations.

Run [local setup](../README.md#local-setup) from the repository root. Express serves the frontend and API during development. Keep `VITE_API_BASE` unset for same-origin requests. Deployed static frontends should use the configured API rewrites described in the [deployment guide](../docs/production-deployment.md).

Check clinician, patient portal, and admin routes in the supported themes. Test keyboard navigation, dialog focus, narrow layouts, record filters, and loading and failure states. See the [user guide](../docs/user-guide.md) for expected workflows and the [contribution guide](../CONTRIBUTING.md#validation) for checks.
