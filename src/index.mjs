/**
 * Zero-core-dependency Vercel AI SDK provider helpers & security guards for IranRouter.
 */

export {
  DEFAULT_BASE_URL,
  DEFAULT_EMBEDDING_MODEL,
  DEFAULT_FAST_MODEL_FREE,
  DEFAULT_FAST_MODEL_PAID,
  DEFAULT_REASONING_MODEL_PAID,
  DEFAULT_TIMEOUT_MS,
  IranRouterConfigError,
  IranRouterError,
  MAX_ERROR_MESSAGE_LEN,
  MAX_SANITIZE_DEPTH,
  explainHttpError,
  loadConfig,
  normalizeBaseUrl,
  redactSecret,
  sanitizeTelemetryMetadata,
  validateApiKey,
  validateModelId,
  validateTimeoutMs,
} from "./config.mjs";

export {
  MAX_RESPONSE_BYTES,
  listAccessibleModels,
  resolveSafeRedirectUrl,
} from "./client.mjs";

export {
  buildOpenAICompatibleOptions,
  createIranRouter,
  createIranRouterSync,
  resolvePlanModels,
} from "./provider.mjs";
