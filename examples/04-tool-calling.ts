/**
 * Example 4: Bounded Tool Calling with Zod tools + IranRouter.
 *
 * Setup:
 *   npm install ai @ai-sdk/openai-compatible zod iranrouter-ai-sdk-provider
 *   export IRANROUTER_API_KEY="ir-..."
 *   export IRANROUTER_PLAN="paid"   # or "free" with a tool-capable model
 *   npx tsx examples/04-tool-calling.ts
 */

import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";
import { createIranRouter } from "iranrouter-ai-sdk-provider";

async function main() {
  const iranrouter = await createIranRouter({
    plan: (process.env.IRANROUTER_PLAN as "free" | "paid") || "free",
  });

  const { text, steps } = await generateText({
    model: iranrouter.reasoning(),
    stopWhen: stepCountIs(5),
    tools: {
      rialToToman: tool({
        description: "Convert an Iranian Rial integer amount to Toman",
        inputSchema: z.object({
          amountRial: z.number().int().nonnegative(),
        }),
        execute: async ({ amountRial }) => ({
          toman: Math.floor(amountRial / 10),
          formatted: `${Math.floor(amountRial / 10).toLocaleString("en-US")} تومان`,
        }),
      }),
      estimateMonthlyRequests: tool({
        description: "Calculate 30-day monthly request volume from daily requests",
        inputSchema: z.object({
          dailyRequests: z.number().int().nonnegative(),
        }),
        execute: async ({ dailyRequests }) => ({
          monthlyRequests: dailyRequests * 30,
        }),
      }),
    },
    prompt: "اگر روزانه ۱۲۰۰ درخواست داشته باشیم در ماه چند درخواست می‌شود و ۳٬۵۰۰٬۰۰۰ ریال چند تومان است؟",
  });

  console.log(`[Steps: ${steps.length}]`);
  console.log(text);
}

main().catch(console.error);
