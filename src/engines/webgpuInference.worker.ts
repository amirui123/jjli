/// <reference lib="webworker" />
/**
 * Zero-bloat WebGPU / ONNX browser inference worker.
 * Dynamically imports `@huggingface/transformers` v3 from jsDelivr CDN using `/* @vite-ignore * /`
 * so zero kB are added to Vite's main or studio bundles.
 */

export type WebGpuModelId =
  | "onnx-community/Qwen2.5-Coder-0.5B-Instruct"
  | "onnx-community/Qwen2.5-Coder-1.5B-Instruct"
  | "onnx-community/Qwen3-0.6B-ONNX";

export type WorkerRequest =
  | { type: "probe"; requestId: string }
  | {
      type: "generate";
      requestId: string;
      modelId: WebGpuModelId;
      systemPrompt: string;
      userPrompt: string;
      maxNewTokens?: number;
      temperature?: number;
    }
  | { type: "abort"; requestId: string };

export type WorkerEvent =
  | {
      type: "probe-result";
      requestId: string;
      supported: boolean;
      device: "webgpu" | "wasm";
      adapterInfo: string;
    }
  | {
      type: "status";
      requestId: string;
      phase: "loading-runtime" | "downloading-model" | "generating";
      message: string;
    }
  | {
      type: "progress";
      requestId: string;
      file?: string;
      progress: number;
    }
  | { type: "token"; requestId: string; token: string }
  | { type: "done"; requestId: string; fullText: string }
  | { type: "error"; requestId: string; error: string };

interface ProgressPayload {
  status?: string;
  file?: string;
  progress?: number;
}

type PipelineFn = (
  messages: Array<{ role: string; content: string }>,
  options: Record<string, unknown>
) => Promise<Array<{ generated_text?: Array<{ role: string; content: string }> | string }>>;

interface TransformersRuntime {
  env?: { allowLocalModels?: boolean; useBrowserCache?: boolean };
  pipeline: (
    task: string,
    model: string,
    options?: Record<string, unknown>
  ) => Promise<PipelineFn & { tokenizer?: unknown }>;
  TextStreamer: new (
    tokenizer: unknown,
    options: {
      skip_prompt?: boolean;
      skip_special_tokens?: boolean;
      callback_function?: (text: string) => void;
    }
  ) => unknown;
}

const CDN_TRANSFORMERS_URL = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3";

let cachedKey = "";
let cachedGenerator: (PipelineFn & { tokenizer?: unknown }) | null = null;
let cachedRuntime: TransformersRuntime | null = null;
const abortedRequests = new Set<string>();

async function probeAdapter(): Promise<{
  supported: boolean;
  device: "webgpu" | "wasm";
  adapterInfo: string;
}> {
  const nav = self.navigator as Navigator & {
    gpu?: {
      requestAdapter: () => Promise<{
        info?: { vendor?: string; architecture?: string; description?: string };
      } | null>;
    };
  };
  if (!nav || !nav.gpu || typeof nav.gpu.requestAdapter !== "function") {
    return {
      supported: false,
      device: "wasm",
      adapterInfo: "مرورگر فاقد WebGPU است؛ مسیر WASM یا موتور آفلاین/Ollama پیشنهاد می‌شود.",
    };
  }
  try {
    const adapter = await nav.gpu.requestAdapter();
    if (!adapter) {
      return {
        supported: false,
        device: "wasm",
        adapterInfo: "آداپتور WebGPU در دسترس نیست (GPU غیرفعال یا درایور ناسازگار).",
      };
    }
    const info = adapter.info;
    const desc = [info?.vendor, info?.architecture, info?.description].filter(Boolean).join(" · ");
    return {
      supported: true,
      device: "webgpu",
      adapterInfo: desc || "WebGPU Adapter Ready",
    };
  } catch {
    return {
      supported: false,
      device: "wasm",
      adapterInfo: "خطا در بررسی آداپتور WebGPU.",
    };
  }
}

async function loadTransformers(): Promise<TransformersRuntime> {
  if (cachedRuntime) return cachedRuntime;
  const mod = (await import(/* @vite-ignore */ CDN_TRANSFORMERS_URL)) as TransformersRuntime;
  if (mod.env) {
    mod.env.allowLocalModels = false;
    mod.env.useBrowserCache = true;
  }
  cachedRuntime = mod;
  return mod;
}

function post(evt: WorkerEvent) {
  self.postMessage(evt);
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === "abort") {
    abortedRequests.add(msg.requestId);
    return;
  }

  if (msg.type === "probe") {
    const res = await probeAdapter();
    post({ type: "probe-result", requestId: msg.requestId, ...res });
    return;
  }

  if (msg.type === "generate") {
    const {
      requestId,
      modelId,
      systemPrompt,
      userPrompt,
      maxNewTokens = 512,
      temperature = 0.2,
    } = msg;
    abortedRequests.delete(requestId);

    try {
      const probe = await probeAdapter();
      const device = probe.supported ? "webgpu" : "wasm";
      const dtype = modelId.includes("1.5B") ? "q4" : "q4f16";

      post({
        type: "status",
        requestId,
        phase: "loading-runtime",
        message: `در حال بارگذاری هسته Transformers.js از CDN (${device.toUpperCase()})…`,
      });

      const runtime = await loadTransformers();
      const key = `${modelId}::${device}::${dtype}`;

      if (!cachedGenerator || cachedKey !== key) {
        post({
          type: "status",
          requestId,
          phase: "downloading-model",
          message: `در حال دریافت و کش وزن‌های ONNX مدل ${modelId}…`,
        });

        cachedGenerator = await runtime.pipeline("text-generation", modelId, {
          device,
          dtype,
          progress_callback: (p: ProgressPayload) => {
            if (abortedRequests.has(requestId)) return;
            if (typeof p?.progress === "number") {
              post({
                type: "progress",
                requestId,
                file: p.file,
                progress: Math.min(100, Math.max(0, Math.round(p.progress))),
              });
            }
          },
        });
        cachedKey = key;
      }

      if (abortedRequests.has(requestId)) {
        abortedRequests.delete(requestId);
        post({ type: "error", requestId, error: "تولید توسط کاربر متوقف شد." });
        return;
      }

      post({
        type: "status",
        requestId,
        phase: "generating",
        message: `در حال تولید زنده روی ${device === "webgpu" ? "WebGPU" : "WASM"}…`,
      });

      let accumulated = "";
      const streamer = cachedGenerator.tokenizer
        ? new runtime.TextStreamer(cachedGenerator.tokenizer, {
            skip_prompt: true,
            skip_special_tokens: true,
            callback_function: (token: string) => {
              if (abortedRequests.has(requestId)) return;
              accumulated += token;
              post({ type: "token", requestId, token });
            },
          })
        : undefined;

      const output = await cachedGenerator(
        [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        {
          max_new_tokens: maxNewTokens,
          temperature,
          do_sample: temperature > 0,
          ...(streamer ? { streamer } : {}),
        }
      );

      if (abortedRequests.has(requestId)) {
        abortedRequests.delete(requestId);
        post({ type: "error", requestId, error: "تولید توسط کاربر متوقف شد." });
        return;
      }

      if (!accumulated) {
        const gen = output?.[0]?.generated_text;
        if (Array.isArray(gen)) {
          const last = gen[gen.length - 1];
          accumulated = typeof last?.content === "string" ? last.content : "";
        } else if (typeof gen === "string") {
          accumulated = gen;
        }
        if (accumulated) post({ type: "token", requestId, token: accumulated });
      }

      abortedRequests.delete(requestId);
      post({ type: "done", requestId, fullText: accumulated });
    } catch (err) {
      abortedRequests.delete(requestId);
      const message = err instanceof Error ? err.message : String(err);
      post({
        type: "error",
        requestId,
        error: `خطای اجرای WebGPU: ${message}`,
      });
    }
  }
};
