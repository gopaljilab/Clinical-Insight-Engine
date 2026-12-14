# Centralized logging

Express writes structured JSON to standard output using [Pino](../../server/logger.ts). The host can collect that output in its deployment logs. Request identifiers can help correlate API errors with backend events. The [logging redaction guide](../security/logging-redaction.md) describes how the application prepares log fields.

Elasticsearch ingestion is an optional infrastructure integration. An operator can configure a log shipper, apply retention and access controls in the destination, and add alerts appropriate to the deployment's traffic and latency. The default Docker and Compose configurations ship only the application's logging output.
