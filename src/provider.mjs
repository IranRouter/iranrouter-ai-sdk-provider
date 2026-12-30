/**
 * Plan-aware model profiles and Vercel AI SDK provider factories for IranRouter.
 */

import {
  DEFAULT_EMBEDDING_MODEL,
  DEFAULT_FAST_MODEL_FREE,
  DEFAULT_FAST_MODEL_PAID,
  DEFAULT_REASONING_MODEL_PAID,
  IranRouterConfigError,
  normalizeBaseUrl,
  validateApiKey,
  validateModelId,
} from "./config.mjs";

const PROTECTED_EXTRA_KEYS = new Set(["apiKey", "baseURL", "baseUrl", "name"]);

export function resolvePlanModels(plan = "free", overrides = {}) {
  if (typeof plan !== "string") {
    throw new IranRouterConfigError("plan must be 'free' or 'paid'.");
  }
  const normalized = plan.trim().toLowerCase();
  const isFree = normalized === "free";
  const isPaid = normalized === "paid" || normalized === "payg" || normalized === "pay-as-you-go";

  if (!isFree && !isPaid) {
    throw new IranRouterConfigError("plan must be 'free' or 'paid'.");
  }

  const profile = {
    plan: isFree ? "free" : "paid",
    fast: validateModelId(
      overrides.fast ?? (isFree ? DEFAULT_FAST_MODEL_FREE : DEFAULT_FAST_MODEL_PAID),
      "fast model"
    ),
    reasoning: validateModelId(
      overrides.reasoning ?? (isFree ? DEFAULT_FAST_MODEL_FREE : DEFAULT_REASONING_MODEL_PAID),
      "reasoning model"
    ),
    fallback: validateModelId(
      overrides.fallback ?? (isFree ? DEFAULT_FAST_MODEL_FREE : DEFAULT_FAST_MODEL_PAID),
      "fallback model"
    ),
    embedding: validateModelId(overrides.embedding ?? DEFAULT_EMBEDDING_MODEL, "embedding model"),
  };

  if (isPaid) {
    for (const role of ["fast", "reasoning", "fallback"]) {
      if (profile[role].endsWith(":free")) {
        throw new IranRouterConfigError(
          `${role} model '${profile[role]}' uses ':free' on a pay-as-you-go profile (causes HTTP 403 model_plan_only). Drop ':free'.`
        );
      }
    }
  }

  return Object.freeze(profile);
}

export function buildOpenAICompatibleOptions({
  apiKey,
  baseUrl,
  name = "iranrouter",
  headers,
  includeUsage = true,
  extra = {},
} = {}) {
  const resolvedKey = validateApiKey(apiKey !== undefined ? apiKey : process.env.IRANROUTER_API_KEY);
  const resolvedUrl = normalizeBaseUrl(baseUrl !== undefined ? baseUrl : process.env.IRANROUTER_BASE_URL);
  const resolvedName = validateModelId(name, "provider name");

  if (extra && typeof extra === "object") {
    for (const key of Object.keys(extra)) {
      if (PROTECTED_EXTRA_KEYS.has(key)) {
        throw new IranRouterConfigError(`Pass '${key}' via explicit parameters, not extra options.`);
      }
    }
  }

  const options = {
    name: resolvedName,
    apiKey: resolvedKey,
    baseURL: resolvedUrl,
    includeUsage: Boolean(includeUsage),
  };

  if (headers && typeof headers === "object") {
    for (const [hk, hv] of Object.entries(headers)) {
      if (hk.toLowerCase() === "authorization") {
        throw new IranRouterConfigError("Do not override Authorization header; pass apiKey instead.");
      }
      if (typeof hv !== "string") {
        throw new IranRouterConfigError(`Header '${hk}' value must be a string.`);
      }
    }
    options.headers = { ...headers };
  }

  if (extra && typeof extra === "object") {
    Object.assign(options, extra);
  }
  return options;
}

function attachHelpers(provider, profile) {
  const wrapped = (modelId, settings) => {
    const validId = validateModelId(modelId, "modelId");
    if (profile.plan === "paid" && validId.endsWith(":free")) {
      throw new IranRouterConfigError(
        `Model '${validId}' uses ':free' on a paid IranRouter provider (causes HTTP 403 model_plan_only). Drop ':free'.`
      );
    }
    return provider(validId, settings);
  };

  wrapped.provider = provider;
  wrapped.profile = profile;
  wrapped.chat = (modelId = profile.fast, settings) => {
    const validId = validateModelId(modelId, "modelId");
    if (profile.plan === "paid" && validId.endsWith(":free")) {
      throw new IranRouterConfigError(
        `Model '${validId}' uses ':free' on a paid IranRouter provider (causes HTTP 403 model_plan_only). Drop ':free'.`
      );
    }
    return typeof provider.chatModel === "function"
      ? provider.chatModel(validId, settings)
      : provider(validId, settings);
  };
  wrapped.fast = (settings) => wrapped.chat(profile.fast, settings);
  wrapped.reasoning = (settings) => wrapped.chat(profile.reasoning, settings);
  wrapped.fallback = (settings) => wrapped.chat(profile.fallback, settings);
  wrapped.embedding = (modelId = profile.embedding, settings) => {
    const validId = validateModelId(modelId, "embedding modelId");
    if (typeof provider.textEmbeddingModel === "function") {
      return provider.textEmbeddingModel(validId, settings);
    }
    if (typeof provider.embeddingModel === "function") {
      return provider.embeddingModel(validId, settings);
    }
    throw new IranRouterConfigError("Underlying provider does not expose an embedding model method.");
  };

  return wrapped;
}

export function createIranRouterSync({
  providerFactory,
  plan = process.env.IRANROUTER_PLAN || "free",
  models = {},
  apiKey,
  baseUrl,
  name = "iranrouter",
  headers,
  includeUsage = true,
  extra = {},
} = {}) {
  if (typeof providerFactory !== "function") {
    throw new IranRouterConfigError(
      "createIranRouterSync requires providerFactory (pass createOpenAICompatible from '@ai-sdk/openai-compatible')."
    );
  }
  const profile = resolvePlanModels(plan, models);
  const options = buildOpenAICompatibleOptions({
    apiKey,
    baseUrl,
    name,
    headers,
    includeUsage,
    extra,
  });
  const provider = providerFactory(options);
  return attachHelpers(provider, profile);
}

export async function createIranRouter(options = {}) {
  if (typeof options.providerFactory === "function") {
    return createIranRouterSync(options);
  }
  let factory;
  try {
    const mod = await import("@ai-sdk/openai-compatible");
    factory = mod.createOpenAICompatible;
  } catch (err) {
    throw new IranRouterConfigError(
      "Install '@ai-sdk/openai-compatible' and 'ai' to use createIranRouter(), or pass a custom providerFactory."
    );
  }
  return createIranRouterSync({ ...options, providerFactory: factory });
}
