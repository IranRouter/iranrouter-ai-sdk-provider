/**
 * Example 1: Basic text generation with Vercel AI SDK + IranRouter.
 *
 * Setup:
 *   npm install ai @ai-sdk/openai-compatible iranrouter-ai-sdk-provider
 *   export IRANROUTER_API_KEY="ir-..."
 *   export IRANROUTER_PLAN="free"   # or "paid" for pay-as-you-go keys
 *   npx tsx examples/01-generate-text.ts
 */

import { generateText } from "ai";
import { createIranRouter } from "iranrouter-ai-sdk-provider";

async function main() {
  const iranrouter = await createIranRouter({
    plan: (process.env.IRANROUTER_PLAN as "free" | "paid") || "free",
  });

  const { text, usage } = await generateText({
    model: iranrouter.fast(),
    system: "پاسخ‌ها را کوتاه، دقیق و به زبان فارسی بنویس.",
    prompt: "ایران روتر چیست و چه مزیتی برای توسعه‌دهندگان TypeScript دارد؟",
    maxOutputTokens: 300,
  });

  console.log(text);
  console.log("Usage:", usage);
}

main().catch(console.error);
