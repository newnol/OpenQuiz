# Deployment notes

## Recommended production setup

- Run the Next.js app behind a reverse proxy or managed platform that terminates TLS.
- Use PostgreSQL with the `vector` extension enabled.
- Configure `OPENAI_API_KEY` for generation features.
- Configure S3-compatible storage if you want original files preserved.
- Set `APP_URL` to the public base URL of the deployment.

## Hardening checklist

- Add rate limiting per session and IP on mutation-heavy routes.
- Add email verification and reset-password flows.
- Add structured logging and request tracing.
- Add a background job runner for heavy document and AI jobs.
- Add alerting for failed extraction and model errors.
- Add daily database backups and object-storage lifecycle rules.
