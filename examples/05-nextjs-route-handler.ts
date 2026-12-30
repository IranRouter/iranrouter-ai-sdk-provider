/**
 * Example 5: Next.js App Router Route Handler (app/api/chat/route.ts)
 *
 * Uses createIranRouterSync() with explicit createOpenAICompatible import so it works
 * cleanly in both Node.js and Edge runtimes without dynamic imports.
 *
 * Environment (.env.local):
 *   IRANROUTER_API_KEY=ir-...
 *   IRANROUTER_PLAN=free
 */

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createIranRouterSync, explainHttpError } from "iranrouter-ai-sdk-provider";

export const maxDuration = 30;

const iranrouter = createIranRouterSync({
  providerFactory: createOpenAICompatible,
  plan: (process.env.IRANROUTER_PLAN as "free" | "paid") || "free",
});

export async function POST(req: Request) {
  try {
    const { messages }: { messages: UIMessage[] } = await req.json();

    const result = streamText({
      model: iranrouter.fast(),
      system: "تو دستیار هوشمند فارسی روی درگاه ایران روتر هستی. کوتاه، دقیق و محترمانه پاسخ بده.",
      messages: await convertToModelMessages(messages),
    });

    return result.toUIMessageStreamResponse();
  } catch (err: unknown) {
    const status = typeof (err as { statusCode?: number })?.statusCode === "number"
      ? (err as { statusCode: number }).statusCode
      : 500;
    const message = explainHttpError(status, null, process.env.IRANROUTER_API_KEY);
    return Response.json({ error: message }, { status });
  }
}
