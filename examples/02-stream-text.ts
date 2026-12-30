/**
 * Example 2: Streaming Persian responses with streamText + IranRouter.
 *
 * Setup:
 *   export IRANROUTER_API_KEY="ir-..."
 *   npx tsx examples/02-stream-text.ts
 */

import { streamText } from "ai";
import { createIranRouter } from "iranrouter-ai-sdk-provider";

async function main() {
  const iranrouter = await createIranRouter({
    plan: (process.env.IRANROUTER_PLAN as "free" | "paid") || "free",
  });

  const result = streamText({
    model: iranrouter.fast(),
    prompt: "در ۴ نکته کوتاه بگو چطور یک API چت استریم با Next.js App Router و Vercel AI SDK بسازیم.",
  });

  for await (const delta of result.textStream) {
    process.stdout.write(delta);
  }
  console.log("\n");
}

main().catch(console.error);
