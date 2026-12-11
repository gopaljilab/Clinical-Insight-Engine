# Helmet configuration

The [Express entry point](../../server/index.ts) configures Helmet. Production script policy permits scripts from the app's origin and script tags carrying the per-request nonce. The [static frontend handler](../../server/static.ts) injects that nonce into the served React document. Development permits the inline scripts and evaluation needed by the Vite tooling.

The policy allows styles and fonts from the configured Google Fonts origins and images from the app origin and data URLs. The connection policy permits same-origin requests and loopback WebSockets. Frames and plugin objects are disallowed. The backend also sets HSTS and disables Cross-Origin Embedder Policy.

If you introduce an external asset or connect to another service from the browser, check the affected directive on the host that actually serves the page. A frontend served separately from Express receives headers from that frontend host. Test the production build after changing either configuration.
