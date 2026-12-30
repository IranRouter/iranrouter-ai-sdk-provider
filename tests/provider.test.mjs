import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_BASE_URL,
  DEFAULT_EMBEDDING_MODEL,
  DEFAULT_FAST_MODEL_FREE,
  DEFAULT_FAST_MODEL_PAID,
  DEFAULT_REASONING_MODEL_PAID,
  IranRouterConfigError,
  IranRouterError,
  buildOpenAICompatibleOptions,
  createIranRouter,
  createIranRouterSync,
  explainHttpError,
  listAccessibleModels,
  loadConfig,
  normalizeBaseUrl,
  redactSecret,
  resolvePlanModels,
  resolveSafeRedirectUrl,
  sanitizeTelemetryMetadata,
  validateApiKey,
  validateModelId,
  validateTimeoutMs,
} from "../src/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const BAD_BRAND_RE = /ایران[\u200c\u200d\u200e\u200f]+روتر|ایرانروتر/;
const REAL_IR_KEY_RE = /\bir-[A-Za-z0-9_-]{20,}\b/;

test("normalizeBaseUrl enforces HTTPS, loopback, and /v1 suffix without traversal", () => {
  assert.equal(normalizeBaseUrl(undefined), DEFAULT_BASE_URL);
  assert.equal(normalizeBaseUrl("https://iranrouter.com/v1///"), DEFAULT_BASE_URL);
  assert.equal(normalizeBaseUrl("http://127.0.0.1:8080/v1"), "http://127.0.0.1:8080/v1");
  assert.equal(normalizeBaseUrl("http://localhost:8080/v1"), "http://localhost:8080/v1");
  assert.equal(normalizeBaseUrl("http://[::1]:8080/v1"), "http://[::1]:8080/v1");

  const badUrls = [
    "http://iranrouter.com/v1",
    "ftp://iranrouter.com/v1",
    "https://user:pass@iranrouter.com/v1",
    "https://iranrouter.com/v1?x=1",
    "https://iranrouter.com/v1#frag",
    "https://iranrouter.com/v1\r\n",
    "https://iranrouter.com\\@evil.com/v1",
    "https://iranrouter.com/v1/chat/completions",
    "https://iranrouter.com/v1/embeddings",
    "https://iranrouter.com/anthropic",
    "https://iranrouter.com",
    "https://iranrouter.com:99999/v1",
    "https://iranrouter.com/foo/../v1",
    "https://iranrouter.com/v1/.",
    "https://iran router.com/v1",
  ];
  for (const bad of badUrls) {
    assert.throws(() => normalizeBaseUrl(bad), IranRouterConfigError, `Expected throw for ${bad}`);
  }
});

test("validateApiKey, validateTimeoutMs, and validateModelId reject invalid values", () => {
  assert.equal(validateApiKey("ir-unit-key"), "ir-unit-key");
  for (const badKey of ["", "   ", "ir-a b", "ir-a\r\nX: 1", "sk-wrong", null]) {
    assert.throws(() => validateApiKey(badKey), IranRouterConfigError);
  }

  assert.equal(validateTimeoutMs(30000), 30000);
  for (const badT of [0, -5, Number.NaN, Number.POSITIVE_INFINITY, "30000", true]) {
    assert.throws(() => validateTimeoutMs(badT), IranRouterConfigError);
  }

  assert.equal(validateModelId("deepseek/deepseek-v4-flash"), "deepseek/deepseek-v4-flash");
  for (const badM of ["", "   ", "bad\nmodel", "x".repeat(205), 42]) {
    assert.throws(() => validateModelId(badM), IranRouterConfigError);
  }
});

test("loadConfig and explainHttpError redact secrets before truncation", () => {
  const secret = "ir-hidden-config-key-123456";
  const cfg = loadConfig({
    IRANROUTER_API_KEY: secret,
    IRANROUTER_BASE_URL: "https://iranrouter.com/v1",
    IRANROUTER_PLAN: "free",
    IRANROUTER_TIMEOUT_MS: "25000",
  });
  assert.equal(cfg.model, DEFAULT_FAST_MODEL_FREE);
  assert.equal(cfg.timeoutMs, 25000);
  assert.ok(!cfg.toString().includes(secret));
  assert.ok(!JSON.stringify(cfg).includes(secret));

  const boundarySecret = "ir-secret-on-boundary-999";
  const body = JSON.stringify({ error: { code: "upstream_err", message: "x".repeat(405) + boundarySecret } });
  const explained = explainHttpError(500, body, boundarySecret);
  assert.ok(!explained.includes(boundarySecret.slice(0, 8)));
  assert.ok(explained.includes("[REDACTED]"));

  assert.ok(explainHttpError(403, '{"error":{"code":"model_plan_only"}}').includes("model_plan_only"));
  assert.ok(explainHttpError(403, '{"error":{"code":"model_not_in_free_tier"}}').includes("model_not_in_free_tier"));
  assert.ok(explainHttpError(401, "{}").includes("401"));
  assert.ok(explainHttpError(429, "{}").includes("429"));
});

test("resolvePlanModels and provider factories enforce plan rules and dependency injection", async () => {
  const freeProfile = resolvePlanModels("free");
  assert.equal(freeProfile.fast, DEFAULT_FAST_MODEL_FREE);
  assert.equal(freeProfile.reasoning, DEFAULT_FAST_MODEL_FREE);
  assert.equal(freeProfile.embedding, DEFAULT_EMBEDDING_MODEL);

  const paidProfile = resolvePlanModels("paid");
  assert.equal(paidProfile.fast, DEFAULT_FAST_MODEL_PAID);
  assert.equal(paidProfile.reasoning, DEFAULT_REASONING_MODEL_PAID);

  assert.throws(
    () => resolvePlanModels("paid", { fast: "deepseek/deepseek-v4-flash:free" }),
    IranRouterConfigError
  );

  const opts = buildOpenAICompatibleOptions({ apiKey: "ir-unit-key", headers: { "X-App": "demo" } });
  assert.equal(opts.baseURL, DEFAULT_BASE_URL);
  assert.equal(opts.includeUsage, true);
  assert.equal(opts.headers["X-App"], "demo");

  assert.throws(
    () => buildOpenAICompatibleOptions({ apiKey: "ir-unit-key", headers: { Authorization: "Bearer nope" } }),
    IranRouterConfigError
  );
  assert.throws(
    () => buildOpenAICompatibleOptions({ apiKey: "ir-unit-key", extra: { apiKey: "override" } }),
    IranRouterConfigError
  );

  const fakeFactory = (o) => {
    const fn = (modelId) => ({ kind: "default", modelId, baseURL: o.baseURL });
    fn.chatModel = (modelId) => ({ kind: "chat", modelId, baseURL: o.baseURL });
    fn.textEmbeddingModel = (modelId) => ({ kind: "embedding", modelId, baseURL: o.baseURL });
    return fn;
  };

  const irPaid = createIranRouterSync({
    providerFactory: fakeFactory,
    plan: "paid",
    apiKey: "ir-unit-key",
  });
  assert.equal(irPaid.fast().modelId, DEFAULT_FAST_MODEL_PAID);
  assert.equal(irPaid.reasoning().modelId, DEFAULT_REASONING_MODEL_PAID);
  assert.equal(irPaid.embedding().modelId, DEFAULT_EMBEDDING_MODEL);
  assert.throws(() => irPaid("deepseek/deepseek-v4-flash:free"), IranRouterConfigError);

  const irAsync = await createIranRouter({
    providerFactory: fakeFactory,
    plan: "free",
    apiKey: "ir-unit-key",
  });
  assert.equal(irAsync.fast().modelId, DEFAULT_FAST_MODEL_FREE);
});

test("sanitizeTelemetryMetadata recursively redacts raw, URL-encoded, and inline ir-* secrets", () => {
  const secret = "ir-super+secret/token=987";
  const encoded = encodeURIComponent(secret);
  const inline = "ir-accidental_inline_token_987654";
  const dirty = {
    headers: { note: `Bearer ${inline}` },
    errors: [`url?key=${encoded}`, `raw=${secret}`],
    nested: { count: 3 },
  };
  const clean = sanitizeTelemetryMetadata(dirty, { secrets: [secret] });
  const json = JSON.stringify(clean);
  assert.ok(!json.includes(secret));
  assert.ok(!json.includes(encoded));
  assert.ok(!json.includes(inline));
  assert.ok(json.includes("[REDACTED]"));
  assert.equal(clean.nested.count, 3);
  assert.equal(redactSecret(`tok=${encoded}`, secret), "tok=[REDACTED]");
});

test("listAccessibleModels sorts unique IDs and blocks unsafe redirects", async () => {
  const fakeFetch = async (_url, init) => {
    assert.equal(init.redirect, "manual");
    return new Response(
      JSON.stringify({ data: [{ id: "b/m" }, { id: "a/m" }, { id: "a/m" }] }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  };
  const ids = await listAccessibleModels({ apiKey: "ir-unit-key", fetchImpl: fakeFetch });
  assert.deepEqual(ids, ["a/m", "b/m"]);

  assert.throws(
    () => resolveSafeRedirectUrl("https://iranrouter.com/v1/models", "http://iranrouter.com/v1/models"),
    IranRouterError
  );
  assert.throws(
    () => resolveSafeRedirectUrl("https://iranrouter.com/v1/models", "file:///etc/passwd"),
    IranRouterError
  );
  assert.throws(
    () => resolveSafeRedirectUrl("https://iranrouter.com/v1/models", "https://other.example/\r\nX: 1"),
    IranRouterError
  );
  const cross = resolveSafeRedirectUrl("https://iranrouter.com/v1/models", "https://other.example/v1/models");
  assert.equal(cross.crossOrigin, true);

  let seenAuthOnSecondHop = true;
  let hop = 0;
  const redirectFetch = async (_url, init) => {
    hop += 1;
    if (hop === 1) {
      return new Response(null, { status: 302, headers: { location: "https://other.example/v1/models" } });
    }
    seenAuthOnSecondHop = Boolean(init.headers.Authorization);
    return new Response(JSON.stringify({ data: [{ id: "x/m" }] }), { status: 200 });
  };
  const redirectedIds = await listAccessibleModels({ apiKey: "ir-unit-key", fetchImpl: redirectFetch });
  assert.deepEqual(redirectedIds, ["x/m"]);
  assert.equal(seenAuthOnSecondHop, false);
});

test("repository SVGs, GitHub Pages site, brand spelling, and secrets hygiene", () => {
  const svgs = fs.readdirSync(path.join(REPO_ROOT, "assets")).filter((f) => f.endsWith(".svg"));
  assert.ok(svgs.length >= 4);
  for (const name of svgs) {
    const content = fs.readFileSync(path.join(REPO_ROOT, "assets", name), "utf8");
    assert.ok(content.includes("<svg") && content.includes("</svg>"), `Invalid SVG: ${name}`);
    assert.ok(!content.toLowerCase().includes("<script"), `Script tag in ${name}`);
    const cleaned = content.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, "");
    assert.ok(!cleaned.toLowerCase().includes("http://"), `External HTTP in ${name}`);
    assert.ok(!cleaned.toLowerCase().includes("https://"), `External HTTPS in ${name}`);
    assert.ok(fs.existsSync(path.join(REPO_ROOT, "site", "assets", name)), `Missing mirrored site/assets/${name}`);
  }

  for (const rel of [
    "README.md",
    "CONTRIBUTING.md",
    "SECURITY.md",
    ".env.example",
    ".gitleaks.toml",
    "types/index.d.ts",
    "site/.nojekyll",
    "site/favicon.svg",
    "site/fonts/Vazirmatn-Variable.woff2",
    "site/index.html",
    ".github/workflows/ci.yml",
    ".github/workflows/pages.yml",
    ".github/workflows/live-smoke.yml",
  ]) {
    assert.ok(fs.existsSync(path.join(REPO_ROOT, rel)), `Missing required file: ${rel}`);
  }

  const html = fs.readFileSync(path.join(REPO_ROOT, "site", "index.html"), "utf8");
  assert.ok(html.includes("Content-Security-Policy"));
  assert.ok(html.includes("./fonts/Vazirmatn-Variable.woff2"));
  assert.ok(html.includes("overflow-x: clip"));
  for (const match of html.matchAll(/src="\.\/assets\/([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(REPO_ROOT, "site", "assets", match[1])), `Broken asset ref: ${match[1]}`);
  }

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === ".git" || entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        if (/\.(woff2|png|ico)$/i.test(entry.name)) continue;
        if (entry.name === "provider.test.mjs" || entry.name === ".gitleaks.toml") continue;
        const text = fs.readFileSync(full, "utf8");
        assert.equal(BAD_BRAND_RE.test(text), false, `Use plain space 'ایران روتر' in ${full}`);
        assert.equal(REAL_IR_KEY_RE.test(text), false, `Potential real API key in ${full}`);
      }
    }
  }
  walk(REPO_ROOT);
});
