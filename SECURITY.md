# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in `iranrouter-ai-sdk-provider`, please **do not** open a public GitHub issue with exploit details or real credentials.

Report it responsibly through one of:
- GitHub Private Vulnerability Reporting (Security tab of this repository), or
- The official contact page on [iranrouter.com](https://iranrouter.com/fa/contact).

Please include steps to reproduce and the affected version or commit.

## Security Design Summary

- Enforces HTTPS for non-loopback `IRANROUTER_BASE_URL` values and rejects embedded credentials, query strings, fragments, backslashes, path traversal, and CRLF/control characters.
- Validates `IRANROUTER_API_KEY` (`ir-` prefix, no whitespace/control characters) and redacts both raw and URL-encoded forms before truncating error strings.
- Blocks `:free` model IDs on `paid` (pay-as-you-go) profiles up front to prevent accidental `HTTP 403 model_plan_only` failures.
- Uses manual redirect validation in `listAccessibleModels()` to block HTTPS-to-HTTP downgrades, non-HTTP(S) schemes, and cross-origin `Authorization`/`Cookie` header leakage, with a 2 MiB response size cap.
- Recursively strips `ir-*` keys and explicit secrets from telemetry/log metadata via `sanitizeTelemetryMetadata()`.
- Keeps CI completely offline with zero-cost `node --test` unit tests and SHA256-verified `gitleaks` secret scanning.
