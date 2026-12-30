/**
 * Zero-dependency read-only helper for listing accessible IranRouter models (GET /v1/models).
 */

import {
  DEFAULT_TIMEOUT_MS,
  IranRouterError,
  explainHttpError,
  normalizeBaseUrl,
  redactSecret,
  validateApiKey,
  validateTimeoutMs,
} from "./config.mjs";

export const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MiB
const MAX_REDIRECTS = 3;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;

export function resolveSafeRedirectUrl(currentUrl, locationHeader) {
  if (typeof locationHeader !== "string" || !locationHeader.trim()) {
    throw new IranRouterError("Redirect response missing Location header.");
  }
  if (CONTROL_CHAR_RE.test(locationHeader)) {
    throw new IranRouterError("Refusing redirect URL with control characters.");
  }
  let oldParsed;
  let newParsed;
  try {
    oldParsed = new URL(currentUrl);
    newParsed = new URL(locationHeader, currentUrl);
  } catch {
    throw new IranRouterError("Refusing invalid redirect URL.");
  }
  const newScheme = newParsed.protocol.toLowerCase();
  if (newScheme !== "http:" && newScheme !== "https:") {
    throw new IranRouterError("Refusing redirect to unsupported URL scheme.");
  }
  if (oldParsed.protocol.toLowerCase() === "https:" && newScheme !== "https:") {
    throw new IranRouterError("Refusing insecure HTTPS-to-HTTP redirect.");
  }
  const crossOrigin = oldParsed.origin.toLowerCase() !== newParsed.origin.toLowerCase();
  return { url: newParsed.toString(), crossOrigin };
}

async function readBoundedText(response, maxBytes) {
  if (!response.body || typeof response.body.getReader !== "function") {
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > maxBytes) {
      throw new IranRouterError("API response exceeded maximum allowed size.");
    }
    return text;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new IranRouterError("API response exceeded maximum allowed size.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf8");
}

export async function listAccessibleModels({
  apiKey,
  baseUrl,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetchImpl = globalThis.fetch,
} = {}) {
  const resolvedKey = validateApiKey(apiKey !== undefined ? apiKey : process.env.IRANROUTER_API_KEY);
  const resolvedUrl = normalizeBaseUrl(baseUrl !== undefined ? baseUrl : process.env.IRANROUTER_BASE_URL);
  const resolvedTimeout = validateTimeoutMs(timeoutMs);

  if (typeof fetchImpl !== "function") {
    throw new IranRouterError("No fetch implementation available.");
  }

  let currentUrl = `${resolvedUrl}/models`;
  let headers = {
    Authorization: `Bearer ${resolvedKey}`,
    Accept: "application/json",
  };

  let response;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    try {
      const signal =
        typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
          ? AbortSignal.timeout(resolvedTimeout)
          : undefined;
      response = await fetchImpl(currentUrl, {
        method: "GET",
        headers,
        redirect: "manual",
        signal,
      });
    } catch (err) {
      throw new IranRouterError(redactSecret(err?.message || String(err), resolvedKey, { redactPatterns: true }));
    }

    if (REDIRECT_STATUSES.has(response.status)) {
      if (hop === MAX_REDIRECTS) {
        throw new IranRouterError("Too many redirects while contacting /models.");
      }
      const location = response.headers?.get?.("location");
      const { url: nextUrl, crossOrigin } = resolveSafeRedirectUrl(currentUrl, location);
      currentUrl = nextUrl;
      if (crossOrigin) {
        headers = { Accept: "application/json" };
      }
      continue;
    }
    break;
  }

  if (!response.ok) {
    let errText = "";
    try {
      errText = await readBoundedText(response, 8192);
    } catch {
      errText = "";
    }
    throw new IranRouterError(explainHttpError(response.status, errText, resolvedKey), {
      statusCode: response.status,
    });
  }

  const rawText = await readBoundedText(response, MAX_RESPONSE_BYTES);
  let payload;
  try {
    payload = JSON.parse(rawText);
  } catch {
    throw new IranRouterError("Invalid JSON response from /models.");
  }

  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)) {
    throw new IranRouterError("Unexpected /models response format.");
  }

  const ids = new Set();
  for (const item of payload.data) {
    if (item && typeof item === "object" && typeof item.id === "string" && item.id.trim()) {
      ids.add(item.id.trim());
    }
  }
  return Array.from(ids).sort();
}
