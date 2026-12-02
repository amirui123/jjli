/**
 * 5-Tier Hybrid Inference Client for AI Studio:
 *   1. offline       — Deterministic multi-pattern architectural synthesizer (default)
 *   2. ollama        — Local Ollama OpenAI-compatible SSE stream + CORS guidance
 *   3. openai-local  — Configurable LM Studio / llama-server / vLLM SSE stream
 *   4. hf-router     — HuggingFace Inference Providers Router (ephemeral token only)
 *   5. webgpu-worker — Lazy Web Worker importing @huggingface/transformers@3 from CDN (0 kB Vite bloat)
 */

import { getRecipeById, TARGET_MODELS, type CompilePromptOptions } from "./aiPromptRecipes";
import type { WebGpuModelId, WorkerEvent, WorkerRequest } from "./webgpuInference.worker";

export type InferenceTier = "offline" | "ollama" | "openai-local" | "hf-router" | "webgpu-worker";

export interface InferenceTierMeta {
  id: InferenceTier;
  labelFa: string;
  badge: string;
  descFa: string;
}

export const INFERENCE_TIERS: InferenceTierMeta[] = [
  {
    id: "offline",
    labelFa: "موتور معماری آفلاین",
    badge: "Always-On",
    descFa: "سنتز قطعی و بدون نیاز به شبکه یا GPU از روی قرارداد ۱۰ الگو",
  },
  {
    id: "ollama",
    labelFa: "Ollama محلی",
    badge: ":11434",
    descFa: "استریم مستقیم از qwen2.5-coder:7b یا qwen3:8b روی سیستم شما",
  },
  {
    id: "openai-local",
    labelFa: "سرور OpenAI-Compat",
    badge: "LM Studio / llama.cpp",
    descFa: "اتصال به LM Studio (:1234)، llama-server (:8080) یا vLLM",
  },
  {
    id: "hf-router",
    labelFa: "HuggingFace Router",
    badge: "Cloud API",
    descFa: "استنتاج ابری با توکن موقت نشست (بدون ذخیره در حافظه دائمی)",
  },
  {
    id: "webgpu-worker",
    labelFa: "WebGPU درون مرورگر",
    badge: "CDN · 0 kB",
    descFa: "اجرای ONNX در Web Worker با دریافت تنبل @huggingface/transformers",
  },
];

export const WEBGPU_MODELS: { id: WebGpuModelId; label: string; vram: string; license: string }[] =
  [
    {
      id: "onnx-community/Qwen2.5-Coder-0.5B-Instruct",
      label: "Qwen2.5-Coder-0.5B (q4f16)",
      vram: "~0.5 GB",
      license: "apache-2.0",
    },
    {
      id: "onnx-community/Qwen2.5-Coder-1.5B-Instruct",
      label: "Qwen2.5-Coder-1.5B (q4)",
      vram: "~1.2 GB",
      license: "apache-2.0",
    },
    {
      id: "onnx-community/Qwen3-0.6B-ONNX",
      label: "Qwen3-0.6B-ONNX (q4f16)",
      vram: "~0.6 GB",
      license: "apache-2.0",
    },
  ];

export const OLLAMA_CORS_COMMAND =
  'OLLAMA_ORIGINS="http://127.0.0.1:5173,http://localhost:5173" ollama serve';

export interface InferenceRequest {
  tier: InferenceTier;
  compiledPrompt: string;
  systemPrompt: string;
  recipeOptions: CompilePromptOptions;
  ollamaUrl?: string;
  ollamaModel?: string;
  openaiLocalUrl?: string;
  openaiLocalModel?: string;
  openaiLocalKey?: string;
  hfModel?: string;
  hfToken?: string;
  webgpuModel?: WebGpuModelId;
  maxTokens?: number;
  temperature?: number;
  signal?: AbortSignal;
  onStatus?: (message: string) => void;
  onProgress?: (percent: number, file?: string) => void;
  onToken: (token: string) => void;
}

export interface InferenceResult {
  tier: InferenceTier;
  text: string;
  elapsedMs: number;
  modelUsed: string;
  corsHint?: string;
}

export interface WebGpuProbeResult {
  supported: boolean;
  device: "webgpu" | "wasm";
  adapterInfo: string;
}

let sharedWorker: Worker | null = null;

function getOrCreateWebGpuWorker(): Worker {
  if (typeof Worker === "undefined") {
    throw new Error("Web Worker در این محیط پشتیبانی نمی‌شود.");
  }
  if (!sharedWorker) {
    sharedWorker = new Worker(new URL("./webgpuInference.worker.ts", import.meta.url), {
      type: "module",
    });
  }
  return sharedWorker;
}

export function terminateWebGpuWorker(): void {
  if (sharedWorker) {
    sharedWorker.terminate();
    sharedWorker = null;
  }
}

export async function probeWebGpuCapability(): Promise<WebGpuProbeResult> {
  if (typeof navigator === "undefined" || typeof Worker === "undefined") {
    return {
      supported: false,
      device: "wasm",
      adapterInfo: "محیط فاقد مرورگر یا Web Worker است.",
    };
  }
  const worker = getOrCreateWebGpuWorker();
  const requestId = `probe-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return new Promise<WebGpuProbeResult>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      worker.removeEventListener("message", onMessage);
      reject(new Error("پاسخ بررسی WebGPU زمان‌بر شد."));
    }, 6000);

    const onMessage = (e: MessageEvent<WorkerEvent>) => {
      const evt = e.data;
      if (!evt || evt.requestId !== requestId) return;
      if (evt.type === "probe-result") {
        window.clearTimeout(timer);
        worker.removeEventListener("message", onMessage);
        resolve({
          supported: evt.supported,
          device: evt.device,
          adapterInfo: evt.adapterInfo,
        });
      }
    };
    worker.addEventListener("message", onMessage);
    const req: WorkerRequest = { type: "probe", requestId };
    worker.postMessage(req);
  });
}

function normalizeChatCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, "");
  if (trimmed.endsWith("/chat/completions")) return trimmed;
  if (trimmed.endsWith("/v1")) return `${trimmed}/chat/completions`;
  return `${trimmed}/v1/chat/completions`;
}

async function readOpenAiSseStream(
  response: Response,
  onToken: (chunk: string) => void,
  signal?: AbortSignal
): Promise<string> {
  if (!response.body) {
    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content ?? "";
    if (content) onToken(content);
    return content;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let fullText = "";

  while (true) {
    if (signal?.aborted) {
      await reader.cancel().catch(() => {});
      throw new DOMException("Aborted", "AbortError");
    }
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || !line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") return fullText;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string }; message?: { content?: string } }>;
        };
        const delta =
          parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.message?.content ?? "";
        if (delta) {
          fullText += delta;
          onToken(delta);
        }
      } catch {
        /* ignore keep-alive or partial SSE comment lines */
      }
    }
  }
  return fullText;
}

async function runOfflineSynthesis(req: InferenceRequest): Promise<InferenceResult> {
  const started = performance.now();
  const recipe = getRecipeById(req.recipeOptions.recipeId);
  const modelMeta =
    TARGET_MODELS.find((m) => m.id === req.recipeOptions.targetModel) ?? TARGET_MODELS[0];

  const customNote = req.recipeOptions.customTask.trim()
    ? `- **انطباق با نیاز اختصاصی شما:** ${req.recipeOptions.customTask.trim()}`
    : null;

  const togglesSummary = [
    req.recipeOptions.enforceIranFintech ? "فین‌تک ایران (شتاب/شبا/جلالی)" : null,
    req.recipeOptions.enforceZeroCls ? "تضمین ۰ CLS تایپوگرافی" : null,
    req.recipeOptions.enforceOledSafe ? "پالت OLED #05060A" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const output = [
    `### خروجی سنتز معماری آفلاین — ${recipe.label}`,
    `مدل قالب‌بندی‌شده: **${modelMeta.label}** (${modelMeta.syntaxBadge}) · سطح: **${
      req.recipeOptions.outputLevel === "production-tests"
        ? "کد تولیدی + تست واحد"
        : "معماری + کد کامل"
    }**`,
    togglesSummary ? `قیود فعال: ${togglesSummary}` : null,
    customNote,
    "",
    "#### ۱. جریان ماشین حالت (State Machine)",
    ...recipe.stateMachine.map((step, idx) => `${idx + 1}. ${step}`),
    "",
    "#### ۲. قرارداد فنی و RTL",
    ...recipe.architectureContract.map((rule) => `- ${rule}`),
    ...recipe.rtlCssRules.map((rule) => `- ${rule}`),
    "",
    "#### ۳. پیاده‌سازی مرجع (TypeScript / React)",
    "```tsx",
    recipe.starterCode,
    "```",
    "",
    "#### ۴. چک‌لیست پذیرش و ضدالگوها",
    ...recipe.acceptanceCriteria.map((c) => `- [x] ${c}`),
    ...recipe.antiPatterns.map((a) => `- ⚠️ ${a}`),
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const chunks = output.match(/[\s\S]{1,42}/g) ?? [output];
  for (const chunk of chunks) {
    if (req.signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    req.onToken(chunk);
    await new Promise((r) => globalThis.setTimeout(r, 10));
  }

  return {
    tier: "offline",
    text: output,
    elapsedMs: Math.round(performance.now() - started),
    modelUsed: "offline-architect-v2",
  };
}

async function runOpenAiCompatibleStream(
  req: InferenceRequest,
  endpoint: string,
  model: string,
  token?: string
): Promise<InferenceResult> {
  const started = performance.now();
  req.onStatus?.(`در حال اتصال به ${endpoint}…`);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      signal: req.signal,
      body: JSON.stringify({
        model,
        stream: true,
        temperature: req.temperature ?? 0.25,
        max_tokens: req.maxTokens ?? 1200,
        messages: [
          {
            role: "system",
            content:
              req.systemPrompt ||
              "You are a senior Persian RTL-first React + TypeScript + Tailwind v4 engineer.",
          },
          { role: "user", content: req.compiledPrompt },
        ],
      }),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    if (req.tier === "ollama") {
      throw Object.assign(
        new Error(
          `اتصال به Ollama در ${endpoint} برقرار نشد. اگر Ollama روشن است، متغیر CORS را پیش از اجرا تنظیم کنید.`
        ),
        { corsHint: OLLAMA_CORS_COMMAND }
      );
    }
    throw new Error(
      `اتصال به سرور استنتاج (${endpoint}) ناموفق بود: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    if (req.tier === "ollama" && (response.status === 403 || response.status === 0)) {
      throw Object.assign(new Error(`خطای دسترسی/CORS از Ollama (کد ${response.status}).`), {
        corsHint: OLLAMA_CORS_COMMAND,
      });
    }
    throw new Error(
      `پاسخ ناموفق از سرور (${response.status}): ${errBody.slice(0, 180) || response.statusText}`
    );
  }

  req.onStatus?.(`در حال استریم پاسخ از ${model}…`);
  const text = await readOpenAiSseStream(response, req.onToken, req.signal);
  return {
    tier: req.tier,
    text,
    elapsedMs: Math.round(performance.now() - started),
    modelUsed: model,
  };
}

async function runWebGpuWorkerInference(req: InferenceRequest): Promise<InferenceResult> {
  const started = performance.now();
  const worker = getOrCreateWebGpuWorker();
  const modelId: WebGpuModelId = req.webgpuModel ?? "onnx-community/Qwen2.5-Coder-0.5B-Instruct";
  const requestId = `gen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return new Promise<InferenceResult>((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      worker.removeEventListener("message", onMessage);
      worker.removeEventListener("error", onError);
      req.signal?.removeEventListener("abort", onAbort);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      worker.postMessage({ type: "abort", requestId } satisfies WorkerRequest);
      cleanup();
      reject(new DOMException("Aborted", "AbortError"));
    };

    const onError = (err: ErrorEvent) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(err.message || "خطای داخلی WebGPU Worker"));
    };

    const onMessage = (e: MessageEvent<WorkerEvent>) => {
      const evt = e.data;
      if (!evt || evt.requestId !== requestId) return;

      if (evt.type === "status") {
        req.onStatus?.(evt.message);
      } else if (evt.type === "progress") {
        req.onProgress?.(evt.progress, evt.file);
      } else if (evt.type === "token") {
        req.onToken(evt.token);
      } else if (evt.type === "done") {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({
          tier: "webgpu-worker",
          text: evt.fullText,
          elapsedMs: Math.round(performance.now() - started),
          modelUsed: modelId,
        });
      } else if (evt.type === "error") {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error(evt.error));
      }
    };

    if (req.signal?.aborted) {
      onAbort();
      return;
    }

    req.signal?.addEventListener("abort", onAbort, { once: true });
    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);

    worker.postMessage({
      type: "generate",
      requestId,
      modelId,
      systemPrompt:
        req.systemPrompt ||
        "You are a senior Persian RTL-first React + TypeScript + Tailwind v4 engineer.",
      userPrompt: req.compiledPrompt,
      maxNewTokens: req.maxTokens ?? 512,
      temperature: req.temperature ?? 0.2,
    } satisfies WorkerRequest);
  });
}

export async function runHybridInference(req: InferenceRequest): Promise<InferenceResult> {
  switch (req.tier) {
    case "offline":
      return runOfflineSynthesis(req);
    case "ollama": {
      const endpoint = normalizeChatCompletionsUrl(req.ollamaUrl || "http://localhost:11434");
      const model = req.ollamaModel?.trim() || "qwen2.5-coder:7b";
      return runOpenAiCompatibleStream(req, endpoint, model);
    }
    case "openai-local": {
      const endpoint = normalizeChatCompletionsUrl(
        req.openaiLocalUrl || "http://localhost:1234/v1"
      );
      const model = req.openaiLocalModel?.trim() || "local-model";
      return runOpenAiCompatibleStream(req, endpoint, model, req.openaiLocalKey);
    }
    case "hf-router": {
      const token = req.hfToken?.trim();
      if (!token) {
        throw new Error("برای اتصال به HuggingFace Router لطفاً توکن موقت نشست را وارد کنید.");
      }
      const model = req.hfModel?.trim() || "Qwen/Qwen2.5-Coder-32B-Instruct:fastest";
      return runOpenAiCompatibleStream(
        req,
        "https://router.huggingface.co/v1/chat/completions",
        model,
        token
      );
    }
    case "webgpu-worker":
      return runWebGpuWorkerInference(req);
  }
}
