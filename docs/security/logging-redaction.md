# Logging and sensitive fields

The [Node logger](../../server/logger.ts) writes structured Pino logs and masks recognized sensitive object keys. These include patient names, emails, passwords, tokens, and clinical fields such as diagnoses and symptoms. The [Python redaction middleware](../../app/middleware/phi_redaction.py) handles data passed through that middleware and is enabled by default.

Key-based masking has limited context when values are embedded in free text, URLs, error messages, or stack traces. Log event names, request IDs, and safe record identifiers. Keep credentials, contact details, file contents, and patient values out of messages and diagnostic examples. When you add a field that can hold sensitive data, review how it reaches the logs and use a synthetic fixture to verify redaction.
