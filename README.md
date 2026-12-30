<p align="center">
  <img src="./assets/icon.svg" width="60" height="60" alt="IranRouter Vercel AI SDK icon">
</p>

<h1 align="center">iranrouter-ai-sdk-provider</h1>

<p align="center">
  <strong>پروایدر رسمی TypeScript/ESM برای اتصال امن Vercel AI SDK و Next.js به درگاه ایران روتر (<a href="https://iranrouter.com/fa?utm_source=github&utm_medium=readme&utm_campaign=iranrouter-ai-sdk-provider">iranrouter.com</a>)</strong><br>
  Zero-core-dependency Vercel AI SDK provider helpers, plan-aware model profiles, security guards, and Next.js App Router templates for <a href="https://iranrouter.com/en?utm_source=github&utm_medium=readme&utm_campaign=iranrouter-ai-sdk-provider">IranRouter</a>.
</p>

<p align="center">
  <a href="https://iranrouter.github.io/iranrouter-ai-sdk-provider/"><img alt="Interactive Docs" src="https://img.shields.io/badge/Docs-iranrouter.github.io-27457f?style=flat-square"></a>
  <a href="https://iranrouter.com/fa?utm_source=github&utm_medium=readme&utm_campaign=iranrouter-ai-sdk-provider"><img alt="Official Site" src="https://img.shields.io/badge/Official-iranrouter.com-c7682b?style=flat-square"></a>
  <img alt="Node 20+" src="https://img.shields.io/badge/Node-20%2B-101829?style=flat-square">
  <img alt="Zero Core Dependencies" src="https://img.shields.io/badge/Core_Deps-Zero-176b43?style=flat-square">
  <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-465268?style=flat-square">
</p>

<p align="center">
  <a href="#فارسی">راهنمای فارسی</a> ·
  <a href="#english">English Guide</a> ·
  <a href="https://iranrouter.github.io/iranrouter-ai-sdk-provider/">کدساز تعاملی (GitHub Pages)</a>
</p>

<p align="center">
  <img src="./assets/banner.svg" alt="iranrouter-ai-sdk-provider banner" width="100%">
</p>

---

<div dir="rtl" id="فارسی">

## راهنمای فارسی

پکیج **`iranrouter-ai-sdk-provider`** یک هسته صفر-وابستگی TypeScript/ESM برای اتصال **Vercel AI SDK** (`generateText`، `streamText`، `generateObject`، Tool Calling و **Next.js App Router**) به درگاه رسمی **ایران روتر** ([iranrouter.com](https://iranrouter.com/fa?utm_source=github&utm_medium=readme&utm_campaign=iranrouter-ai-sdk-provider)) با یک کلید `ir-` و پرداخت ریالی است.

> تنها وب‌سایت رسمی برند ایران روتر [iranrouter.com](https://iranrouter.com/fa?utm_source=github&utm_medium=readme&utm_campaign=iranrouter-ai-sdk-provider) است.

### چرا `iranrouter-ai-sdk-provider`؟

| ویژگی | توضیح |
| --- | --- |
| **هسته صفر-وابستگی + تایپ کامل TypeScript** | بدون هیچ وابستگی اجباری در هسته؛ همراه با فایل `types/index.d.ts` برای IntelliSense کامل در TypeScript و Next.js. |
| **آگاه به پلن (`resolvePlanModels`)** | تفکیک نقش‌های `fast`، `reasoning`، `fallback` و `embedding`؛ روی کلید پرداخت به ازای مصرف (`paid`) از ارسال اشتباهی پسوند `:free` (خطای `403 model_plan_only`) پیش از ارسال درخواست جلوگیری می‌کند. |
| **سازگار با Node.js و Edge Runtime** | تابع `createIranRouterSync()` بدون `import()` پویا، مستقیم در Next.js App Router و Edge Runtime کار می‌کند. |
| **گاردهای امنیتی پیش‌فرض** | الزام HTTPS (به‌جز loopback)، مسدودسازی CRLF و مسیر `/anthropic`، جلوگیری از بازنویسی `Authorization` و سانسور کلید خام و URL-encoded در خطاها و متادیتای Telemetry. |
| **تست آفلاین صفر-هزینه** | تمام تست‌های CI با `node --test` داخلی Node.js و بدون مصرف توکن اجرا می‌شوند. |

### مثال‌های آماده در `examples/`

| فایل | سناریو |
| --- | --- |
| [`examples/01-generate-text.ts`](./examples/01-generate-text.ts) | تولید متن ساده با `generateText` و `iranrouter.fast()` |
| [`examples/02-stream-text.ts`](./examples/02-stream-text.ts) | استریم زنده پاسخ فارسی با `streamText` |
| [`examples/03-structured-output.ts`](./examples/03-structured-output.ts) | خروجی ساختاریافته JSON با `generateObject` و `Zod` |
| [`examples/04-tool-calling.ts`](./examples/04-tool-calling.ts) | فراخوانی ابزار (`tool`) با سقف گام `stepCountIs(5)` |
| [`examples/05-nextjs-route-handler.ts`](./examples/05-nextjs-route-handler.ts) | Route Handler آماده برای Next.js App Router (`app/api/chat/route.ts`) |

### نصب و شروع سریع

```bash
npm install ai @ai-sdk/openai-compatible github:IranRouter/iranrouter-ai-sdk-provider
```

```ts
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { streamText } from "ai";
import { createIranRouterSync } from "iranrouter-ai-sdk-provider";

const iranrouter = createIranRouterSync({
  providerFactory: createOpenAICompatible,
  plan: "free", // برای کلید شارژشده روی "paid" بگذارید
});

const result = streamText({
  model: iranrouter.fast(),
  prompt: "سلام! یک معرفی کوتاه از ایران روتر بنویس.",
});
```

### صفحه تعاملی و کدساز آنلاین

برای ساخت کد آماده TypeScript / Next.js بر اساس سناریو و نوع پلن، مشاهده نمودارهای معماری و راهنمای رفع خطاها:
**[https://iranrouter.github.io/iranrouter-ai-sdk-provider/](https://iranrouter.github.io/iranrouter-ai-sdk-provider/)**

</div>

---

<div id="english">

## English Guide

**`iranrouter-ai-sdk-provider`** is a zero-core-dependency ESM + TypeScript helper package for connecting the **Vercel AI SDK** (`ai` + `@ai-sdk/openai-compatible`) and **Next.js App Router** to **[IranRouter](https://iranrouter.com/en?utm_source=github&utm_medium=readme&utm_campaign=iranrouter-ai-sdk-provider)** (`iranrouter.com`).

> `https://iranrouter.com` is the sole official IranRouter website.

### Architecture & Next.js Streaming Flow

<p align="center">
  <img src="./assets/architecture.svg" alt="iranrouter-ai-sdk-provider Architecture" width="100%">
</p>

<p align="center">
  <img src="./assets/nextjs-stream-flow.svg" alt="Next.js App Router Streaming Flow" width="100%">
</p>

### Offline Verification (Zero API Cost)

```bash
npm test
npm pack --dry-run
```

### Related IranRouter Open-Source Projects

- [IranRouter Portal](https://iranrouter.github.io/) — Browse all open-source repositories
- [IranRouter/langchain-iranrouter](https://iranrouter.github.io/langchain-iranrouter/) — Drop-in LangChain helpers & minimal Persian RAG
- [IranRouter/langgraph-iranrouter](https://iranrouter.github.io/langgraph-iranrouter/) — Stateful LangGraph multi-model routers, StepBudget & CRAG
- [IranRouter/examples](https://github.com/IranRouter/examples) — Python, Node.js, and Go SDK examples
- [IranRouter/ai-coding-setup](https://iranrouter.github.io/ai-coding-setup/) — Cursor, Claude Code, opencode, Codex & Cline configs
- [IranRouter/awesome-ai-iran](https://iranrouter.github.io/awesome-ai-iran/) — Curated list of Persian & Iranian AI resources

### License

[MIT](./LICENSE) — © 2026 IranRouter | ایران روتر ([iranrouter.com](https://iranrouter.com))

</div>
