export declare const DEFAULT_BASE_URL: "https://iranrouter.com/v1";
export declare const DEFAULT_FAST_MODEL_FREE: "deepseek/deepseek-v4-flash:free";
export declare const DEFAULT_FAST_MODEL_PAID: "deepseek/deepseek-v4-flash";
export declare const DEFAULT_REASONING_MODEL_PAID: "anthropic/claude-sonnet-4.6";
export declare const DEFAULT_EMBEDDING_MODEL: "openai/text-embedding-3-small";
export declare const DEFAULT_TIMEOUT_MS: 45000;
export declare const MAX_ERROR_MESSAGE_LEN: 420;
export declare const MAX_SANITIZE_DEPTH: 24;
export declare const MAX_RESPONSE_BYTES: 2097152;

export type IranRouterPlan = "free" | "paid" | "payg" | "pay-as-you-go";

export declare class IranRouterConfigError extends Error {
  constructor(message: string);
}

export declare class IranRouterError extends Error {
  statusCode: number | null;
  code: string;
  constructor(message: string, options?: { statusCode?: number | null; code?: string });
}

export interface IranRouterConfig {
  readonly apiKey: string;
  readonly baseUrl: string;
  readonly plan: "free" | "paid";
  readonly model: string;
  readonly timeoutMs: number;
  toJSON(): {
    apiKey: "[REDACTED]";
    baseUrl: string;
    plan: "free" | "paid";
    model: string;
    timeoutMs: number;
  };
  toString(): string;
}

export interface PlanModelProfile {
  readonly plan: "free" | "paid";
  readonly fast: string;
  readonly reasoning: string;
  readonly fallback: string;
  readonly embedding: string;
}

export interface PlanModelOverrides {
  fast?: string;
  reasoning?: string;
  fallback?: string;
  embedding?: string;
}

export interface OpenAICompatibleOptions {
  name: string;
  apiKey: string;
  baseURL: string;
  includeUsage: boolean;
  headers?: Record<string, string>;
  [key: string]: unknown;
}

export interface CreateIranRouterOptions<TProvider = any> {
  providerFactory?: (options: OpenAICompatibleOptions) => TProvider;
  plan?: IranRouterPlan;
  models?: PlanModelOverrides;
  apiKey?: string;
  baseUrl?: string;
  name?: string;
  headers?: Record<string, string>;
  includeUsage?: boolean;
  extra?: Record<string, unknown>;
}

export interface IranRouterProvider<TProvider = any, TModel = any> {
  (modelId: string, settings?: Record<string, unknown>): TModel;
  readonly provider: TProvider;
  readonly profile: PlanModelProfile;
  chat(modelId?: string, settings?: Record<string, unknown>): TModel;
  fast(settings?: Record<string, unknown>): TModel;
  reasoning(settings?: Record<string, unknown>): TModel;
  fallback(settings?: Record<string, unknown>): TModel;
  embedding(modelId?: string, settings?: Record<string, unknown>): TModel;
}

export declare function normalizeBaseUrl(raw?: string | null): string;
export declare function validateApiKey(raw?: string | null): string;
export declare function validateTimeoutMs(timeoutMs: number): number;
export declare function validateModelId(raw: string, field?: string): string;
export declare function redactSecret(
  text: string,
  secret?: string | null,
  options?: { redactPatterns?: boolean }
): string;
export declare function explainHttpError(
  statusCode: number,
  body: string | Uint8Array | Record<string, unknown> | null,
  apiKey?: string | null
): string;
export declare function loadConfig(env?: Record<string, string | undefined>): IranRouterConfig;
export declare function sanitizeTelemetryMetadata<T>(
  value: T,
  options?: { secrets?: readonly string[] }
): T;

export declare function resolveSafeRedirectUrl(
  currentUrl: string,
  locationHeader: string | null | undefined
): { url: string; crossOrigin: boolean };

export declare function listAccessibleModels(options?: {
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<string[]>;

export declare function resolvePlanModels(
  plan?: IranRouterPlan,
  overrides?: PlanModelOverrides
): PlanModelProfile;

export declare function buildOpenAICompatibleOptions(options?: {
  apiKey?: string;
  baseUrl?: string;
  name?: string;
  headers?: Record<string, string>;
  includeUsage?: boolean;
  extra?: Record<string, unknown>;
}): OpenAICompatibleOptions;

export declare function createIranRouterSync<TProvider = any, TModel = any>(
  options: CreateIranRouterOptions<TProvider> & {
    providerFactory: (options: OpenAICompatibleOptions) => TProvider;
  }
): IranRouterProvider<TProvider, TModel>;

export declare function createIranRouter<TProvider = any, TModel = any>(
  options?: CreateIranRouterOptions<TProvider>
): Promise<IranRouterProvider<TProvider, TModel>>;
