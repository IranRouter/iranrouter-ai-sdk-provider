# Contributing to `iranrouter-ai-sdk-provider`

Thank you for helping improve the open-source Vercel AI SDK integration for **IranRouter (ایران روتر)**.

## Rules & Conventions

1. **Test-Driven Changes:** Add offline unit tests in `tests/provider.test.mjs` for every bug fix or feature. Tests must never call paid API endpoints.
2. **Zero Runtime Dependencies:** Keep the core `iranrouter-ai-sdk-provider` package zero-dependency (Node.js standard APIs only). `@ai-sdk/openai-compatible` and `ai` remain optional peer dependencies.
3. **Security Hygiene:**
   - Never commit real `ir-` API keys or `.env` / `.env.local` files.
   - Always validate URLs (`normalizeBaseUrl`), keys (`validateApiKey`), model IDs (`validateModelId`), and timeouts (`validateTimeoutMs`).
   - Redact raw and URL-encoded secrets before truncating error strings or logging telemetry.
4. **Persian Spelling:** Always write **«ایران روتر»** with a regular space (never a ZWNJ).
5. **Visual Assets:** Keep all SVGs valid XML with no `<script>` tags and no external `http://` or `https://` URLs, and mirror diagrams into `site/assets/` for GitHub Pages.

## Local Checks

```bash
npm test
```
