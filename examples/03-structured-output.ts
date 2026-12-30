/**
 * Example 3: Structured JSON output with generateObject + Zod + IranRouter.
 *
 * Setup:
 *   npm install ai @ai-sdk/openai-compatible zod iranrouter-ai-sdk-provider
 *   export IRANROUTER_API_KEY="ir-..."
 *   npx tsx examples/03-structured-output.ts
 */

import { generateObject } from "ai";
import { z } from "zod";
import { createIranRouter } from "iranrouter-ai-sdk-provider";

const SupportTicketSchema = z.object({
  category: z.enum(["billing", "technical", "docs"]),
  priority: z.enum(["low", "medium", "high"]),
  summaryFa: z.string().describe("خلاصه یک‌خطی فارسی"),
  suggestedAction: z.string().describe("اقدام پیشنهادی پشتیبانی"),
});

async function main() {
  const iranrouter = await createIranRouter({
    plan: (process.env.IRANROUTER_PLAN as "free" | "paid") || "free",
  });

  const { object } = await generateObject({
    model: iranrouter.fast(),
    schema: SupportTicketSchema,
    prompt: "کیف پولم را ریالی شارژ کردم اما هنگام صدا زدن مدل deepseek:free خطای 403 می‌گیرم.",
  });

  console.log(JSON.stringify(object, null, 2));
}

main().catch(console.error);
