import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  FileCode2,
  FlaskConical,
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import { ALL_SKILLS_MANIFEST } from "../data/skillsManifest";
import { ALL_AI_TRAINING_FILES } from "../data/engineFilesManifest";
import { loadAsset, usePersisted } from "../lib/store";
import { saveKit, saveText } from "../lib/download";
import { faNum } from "../lib/format";
import {
  Badge,
  CodeBlock,
  CopyButton,
  Panel,
  SearchField,
  Segmented,
  Slider,
  Spinner,
  Toggle,
  cn,
} from "../ui/kit";
import { DownloadButton } from "../ui/DownloadButton";
import { Markdown } from "../ui/Markdown";
import { soundEngine } from "../engines/soundEngine";
import { useToast } from "../ui/Toast";
import {
  compilePrompt,
  estimateTokensClient,
  getRecipeById,
  PROMPT_RECIPES,
  RECIPE_CATEGORY_LABELS,
  TARGET_MODELS,
  validateDatasetClient,
  type CompilePromptOptions,
  type DatasetPairRecord,
  type OutputLevel,
  type RecipeCategory,
  type RecipeId,
  type TargetModelId,
} from "../engines/aiPromptRecipes";
import {
  INFERENCE_TIERS,
  OLLAMA_CORS_COMMAND,
  probeWebGpuCapability,
  runHybridInference,
  terminateWebGpuWorker,
  WEBGPU_MODELS,
  type InferenceTier,
  type WebGpuProbeResult,
} from "../engines/aiInferenceClient";
import type { WebGpuModelId } from "../engines/webgpuInference.worker";

/* ------------------------------------------------------------------- types */

interface DatasetFile {
  total: number;
  registriesCount?: number;
  pairs: DatasetPairRecord[];
}

interface HfModelSpec {
  id: string;
  label: string;
  paramsB: number;
  activeB?: number;
  ctx: string;
  license: string;
  licenseTone: "success" | "accent";
  noteFa: string;
}

const HF_MODELS: HfModelSpec[] = [
  {
    id: "Qwen/Qwen2.5-Coder-7B-Instruct",
    label: "Qwen2.5-Coder-7B-Instruct",
    paramsB: 7.61,
    ctx: "128K",
    license: "apache-2.0",
    licenseTone: "success",
    noteFa: "نقطه تعادل طلایی برای تک‌کارت گرافیک",
  },
  {
    id: "Qwen/Qwen2.5-Coder-1.5B-Instruct",
    label: "Qwen2.5-Coder-1.5B-Instruct",
    paramsB: 1.54,
    ctx: "32K",
    license: "apache-2.0",
    licenseTone: "success",
    noteFa: "سبک و مناسب Colab رایگان / لپ‌تاپ",
  },
  {
    id: "Qwen/Qwen2.5-Coder-14B-Instruct",
    label: "Qwen2.5-Coder-14B-Instruct",
    paramsB: 14.7,
    ctx: "128K",
    license: "apache-2.0",
    licenseTone: "success",
    noteFa: "ظرفیت بالا برای معماری‌های پیچیده",
  },
  {
    id: "Qwen/Qwen3-8B",
    label: "Qwen3-8B",
    paramsB: 8.2,
    ctx: "128K",
    license: "apache-2.0",
    licenseTone: "success",
    noteFa: "نسل جدید چندزبانه قوی در فارسی و کد",
  },
  {
    id: "Qwen/Qwen3-Coder-30B-A3B-Instruct",
    label: "Qwen3-Coder-30B-A3B-Instruct",
    paramsB: 30.5,
    activeB: 3.3,
    ctx: "256K",
    license: "apache-2.0",
    licenseTone: "success",
    noteFa: "معماری MoE با ۳.۳B پارامتر فعال",
  },
  {
    id: "PartAI/Dorna2-Llama3.1-8B-Instruct",
    label: "PartAI/Dorna2-Llama3.1-8B-Instruct",
    paramsB: 8.0,
    ctx: "128K",
    license: "llama3.1",
    licenseTone: "accent",
    noteFa: "مدل بومی فارسی پارت بر پایه Llama 3.1",
  },
];

interface TuningSettings {
  baseModel: string;
  rank: number;
  alpha: number;
  lr: number;
  epochs: number;
  seqLen: number;
  dropout: number;
  batch: number;
  quantMode: "4bit-nf4" | "8bit-int8" | "bf16";
  useUnsloth: boolean;
}

const DEFAULT_TUNING: TuningSettings = {
  baseModel: "Qwen/Qwen2.5-Coder-7B-Instruct",
  rank: 16,
  alpha: 32,
  lr: 2e-4,
  epochs: 3,
  seqLen: 2048,
  dropout: 0.05,
  batch: 2,
  quantMode: "4bit-nf4",
  useUnsloth: false,
};

interface PromptStudioState {
  recipeId: RecipeId;
  targetModel: TargetModelId;
  outputLevel: OutputLevel;
  customTask: string;
  enforceIranFintech: boolean;
  enforceZeroCls: boolean;
  enforceOledSafe: boolean;
}

const DEFAULT_PROMPT_STATE: PromptStudioState = {
  recipeId: "kinetic-typography",
  targetModel: "claude-4-sonnet",
  outputLevel: "architecture-code",
  customTask: "",
  enforceIranFintech: true,
  enforceZeroCls: true,
  enforceOledSafe: true,
};

const RECIPE_CATEGORIES: (RecipeCategory | "all")[] = [
  "all",
  "typography-ui",
  "fintech-forms",
  "motion-nav",
  "webgl-audio",
  "ai-dialogs",
];

/* ----------------------------------------------------------- custom SVGs */

/** Bespoke animated Neural / Persian Calligraphy emblem for AI Studio header. */
const AiNeuralLogo: React.FC<{ active?: boolean }> = ({ active = false }) => {
  const reduced = useReducedMotion();
  return (
    <span
      aria-hidden="true"
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-gradient-to-b from-amber-400/15 via-violet-500/10 to-transparent shadow-[0_0_24px_-8px_rgba(232,179,58,0.8)]"
    >
      <svg viewBox="0 0 36 36" fill="none" className="h-6 w-6 overflow-visible">
        <motion.path
          d="M 6 24 C 11 24, 12 10, 18 10 C 24 10, 23 25, 30 16"
          stroke="var(--accent)"
          strokeWidth="2.1"
          strokeLinecap="round"
          animate={
            reduced
              ? undefined
              : active
                ? { pathLength: [0.65, 1, 0.85, 1], opacity: [0.8, 1, 0.9, 1] }
                : { pathLength: 1, opacity: 0.94 }
          }
          transition={{ duration: 1.5, repeat: active && !reduced ? Infinity : 0 }}
        />
        <motion.path
          d="M 8 13 Q 18 28 28 11"
          stroke="#A78BFA"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="2 3"
          animate={
            reduced ? undefined : active ? { strokeDashoffset: [0, -10] } : { strokeDashoffset: 0 }
          }
          transition={{ duration: 1.8, repeat: active && !reduced ? Infinity : 0, ease: "linear" }}
        />
        {[
          { cx: 8, cy: 13, fill: "#2DD4BF" },
          { cx: 18, cy: 10, fill: "#F5C542" },
          { cx: 30, cy: 16, fill: "#FB7185" },
        ].map((n, idx) => (
          <motion.circle
            key={idx}
            cx={n.cx}
            cy={n.cy}
            r="2.1"
            fill={n.fill}
            animate={reduced ? undefined : active ? { scale: [1, 1.35, 1] } : { scale: 1 }}
            transition={{
              duration: 0.9,
              delay: idx * 0.14,
              repeat: active && !reduced ? Infinity : 0,
            }}
          />
        ))}
      </svg>
    </span>
  );
};

/* ----------------------------------------------------------- dialog a11y */

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useDialogFocus(
  open: boolean,
  dialogRef: React.RefObject<HTMLElement | null>,
  onClose: () => void
) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      wasOpenRef.current = true;
      triggerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;

      const raf = requestAnimationFrame(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => !el.hasAttribute("hidden") && el.getAttribute("aria-hidden") !== "true");
        (focusables[0] ?? dialog).focus();
      });

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          onClose();
          return;
        }
        if (e.key === "Tab") {
          const dialog = dialogRef.current;
          if (!dialog) return;
          const list = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
            (el) => !el.hasAttribute("hidden") && el.getAttribute("aria-hidden") !== "true"
          );
          if (list.length === 0) {
            e.preventDefault();
            dialog.focus();
            return;
          }
          const first = list[0];
          const last = list[list.length - 1];
          if (e.shiftKey) {
            if (document.activeElement === first || !dialog.contains(document.activeElement)) {
              e.preventDefault();
              last.focus();
            }
          } else if (document.activeElement === last || !dialog.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      };

      window.addEventListener("keydown", onKeyDown, true);
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("keydown", onKeyDown, true);
      };
    }

    if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      const target = triggerRef.current;
      triggerRef.current = null;
      if (target && target.isConnected) {
        requestAnimationFrame(() => target.focus());
      }
    }
    return undefined;
  }, [open, dialogRef, onClose]);
}

/* ----------------------------------------------------- Python QLoRA builder */

function buildQloraPythonScript(tuning: TuningSettings): string {
  const quantLine =
    tuning.quantMode === "4bit-nf4"
      ? `BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_compute_dtype=COMPUTE_DTYPE, bnb_4bit_use_double_quant=True)`
      : tuning.quantMode === "8bit-int8"
        ? `BitsAndBytesConfig(load_in_8bit=True)`
        : "None";

  if (tuning.useUnsloth) {
    return `# Unsloth 4-bit QLoRA + SFTConfig + GGUF Export
# Install once: pip install "unsloth[colab-new]" trl datasets peft accelerate bitsandbytes
from datasets import load_dataset
from trl import SFTConfig, SFTTrainer
from unsloth import FastLanguageModel
import torch

BASE = "${tuning.baseModel}"
MAX_SEQ_LENGTH = ${tuning.seqLen}

model, tokenizer = FastLanguageModel.from_pretrained(
    model_name=BASE,
    max_seq_length=MAX_SEQ_LENGTH,
    dtype=None,
    load_in_4bit=${tuning.quantMode === "4bit-nf4" ? "True" : "False"},
)

model = FastLanguageModel.get_peft_model(
    model,
    r=${tuning.rank},
    lora_alpha=${tuning.alpha},
    lora_dropout=0,
    bias="none",
    use_gradient_checkpointing="unsloth",
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
)

raw_ds = load_dataset("json", data_files="rtl_motion_dataset.jsonl", split="train")
splits = raw_ds.train_test_split(test_size=0.1, seed=42)

sft_config = SFTConfig(
    output_dir="./rtl-motion-unsloth",
    max_length=MAX_SEQ_LENGTH,
    assistant_only_loss=True,
    packing=False,  # Unsloth handles unpadding natively
    num_train_epochs=${tuning.epochs},
    learning_rate=${tuning.lr},
    lr_scheduler_type="cosine",
    warmup_ratio=0.05,
    per_device_train_batch_size=${tuning.batch},
    gradient_accumulation_steps=4,
    optim="adamw_8bit",
    eval_strategy="steps",
    eval_steps=25,
    save_strategy="steps",
    save_steps=25,
    load_best_model_at_end=True,
    bf16=torch.cuda.is_bf16_supported(),
    fp16=not torch.cuda.is_bf16_supported(),
    logging_steps=5,
    report_to="none",
)

trainer = SFTTrainer(
    model=model,
    processing_class=tokenizer,
    args=sft_config,
    train_dataset=splits["train"],
    eval_dataset=splits["test"],
)
trainer.train()

# Export LoRA + GGUF Q4_K_M ready for Ollama / llama.cpp
model.save_pretrained("./rtl-motion-unsloth")
tokenizer.save_pretrained("./rtl-motion-unsloth")
model.save_pretrained_gguf("./rtl-motion-gguf", tokenizer, quantization_method="q4_k_m")
print("Training & GGUF export complete -> ./rtl-motion-gguf")`;
  }

  return `# TRL SFTConfig (assistant_only_loss=True, packing=True, All-Linear LoRA)
# Install once: pip install torch transformers datasets peft trl accelerate bitsandbytes
from datasets import load_dataset
from peft import LoraConfig
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from trl import SFTConfig, SFTTrainer
import torch

BASE = "${tuning.baseModel}"
QUANT_MODE = "${tuning.quantMode}"
MAX_SEQ_LENGTH = ${tuning.seqLen}
TRUST_REMOTE_CODE = False

if not torch.cuda.is_available() and QUANT_MODE in ("4bit-nf4", "8bit-int8"):
    raise RuntimeError("4-bit/8-bit bitsandbytes training requires a CUDA GPU.")

BF16_SUPPORTED = torch.cuda.is_available() and getattr(torch.cuda, "is_bf16_supported", lambda: False)()
COMPUTE_DTYPE = torch.bfloat16 if BF16_SUPPORTED else (torch.float16 if torch.cuda.is_available() else torch.float32)

quantization_config = ${quantLine}
model_kwargs = {"device_map": "auto", "trust_remote_code": TRUST_REMOTE_CODE, "torch_dtype": COMPUTE_DTYPE}
if quantization_config is not None:
    model_kwargs["quantization_config"] = quantization_config

tokenizer = AutoTokenizer.from_pretrained(BASE, trust_remote_code=TRUST_REMOTE_CODE)
if tokenizer.pad_token is None:
    tokenizer.pad_token = tokenizer.eos_token

model = AutoModelForCausalLM.from_pretrained(BASE, **model_kwargs)
model.config.use_cache = False

lora = LoraConfig(
    r=${tuning.rank},
    lora_alpha=${tuning.alpha},
    lora_dropout=${tuning.dropout},
    bias="none",
    task_type="CAUSAL_LM",
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
)

raw_ds = load_dataset("json", data_files="rtl_motion_dataset.jsonl", split="train")
if len(raw_ds) == 0:
    raise RuntimeError("The training dataset is empty.")
splits = raw_ds.train_test_split(test_size=0.1, seed=42)

sft_config = SFTConfig(
    output_dir="./rtl-motion-lora",
    max_length=MAX_SEQ_LENGTH,
    assistant_only_loss=True,
    packing=True,
    num_train_epochs=${tuning.epochs},
    learning_rate=${tuning.lr},
    lr_scheduler_type="cosine",
    warmup_ratio=0.05,
    per_device_train_batch_size=${tuning.batch},
    gradient_accumulation_steps=4,
    optim="adamw_8bit",
    eval_strategy="steps",
    eval_steps=25,
    save_strategy="steps",
    save_steps=25,
    load_best_model_at_end=True,
    bf16=BF16_SUPPORTED,
    fp16=torch.cuda.is_available() and not BF16_SUPPORTED,
    gradient_checkpointing=True,
    logging_steps=5,
    report_to="none",
)

trainer = SFTTrainer(
    model=model,
    processing_class=tokenizer,
    peft_config=lora,
    args=sft_config,
    train_dataset=splits["train"],
    eval_dataset=splits["test"],
)
trainer.train()
trainer.save_model("./rtl-motion-lora")
tokenizer.save_pretrained("./rtl-motion-lora")
print("Training complete. Adapter saved to ./rtl-motion-lora")`;
}

function buildOllamaModelfile(tuning: TuningSettings): string {
  const ggufPath = tuning.useUnsloth
    ? "./rtl-motion-gguf/unsloth.Q4_K_M.gguf"
    : "./rtl-motion-q4_k_m.gguf";
  return `# Modelfile for Ollama (RTL-Motion fine-tuned ${tuning.baseModel})
FROM ${ggufPath}

PARAMETER temperature 0.2
PARAMETER top_p 0.9
PARAMETER num_ctx ${tuning.seqLen}

SYSTEM """You are a senior Persian RTL-first React 18, TypeScript, Tailwind CSS v4, and Framer Motion engineer. Enforce logical CSS (ms/me/ps/pe/start/end), Vazirmatn typography, .font-numeric, OLED #05060A surfaces, and W3C ARIA APG accessibility."""`;
}

/* ------------------------------------------------------------------ studio */

export const AiStudio: React.FC = () => {
  const [promptState, setPromptState, resetPromptState] = usePersisted<PromptStudioState>(
    "studio-ai-prompt-v2",
    DEFAULT_PROMPT_STATE
  );
  const [tuning, setTuning, resetTuning] = usePersisted<TuningSettings>(
    "studio-ai",
    DEFAULT_TUNING
  );

  // Dataset & System Prompt (lazy-loaded)
  const [dataset, setDataset] = useState<DatasetFile | null>(null);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [loadingDataset, setLoadingDataset] = useState(false);
  const [datasetError, setDatasetError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Navigation, filter & modal states
  const [recipeCat, setRecipeCat] = useState<RecipeCategory | "all">("all");
  const [recipeQuery, setRecipeQuery] = useState("");
  const [mobileTab, setMobileTab] = useState<"stage" | "settings" | "list">("stage");
  const [headerHover, setHeaderHover] = useState(false);

  const [datasetOpen, setDatasetOpen] = useState(false);
  const [kitOpen, setKitOpen] = useState(false);
  const [kitTab, setKitTab] = useState<"qlora" | "inference">("qlora");

  // Dataset modal state
  const [registryFilter, setRegistryFilter] = useState<string>("all");
  const [pairQuery, setPairQuery] = useState("");
  const [pairIdx, setPairIdx] = useState(0);
  const [showChatMl, setShowChatMl] = useState(false);

  // Hybrid Inference state (HF token stays strictly ephemeral in React state!)
  const [tier, setTier] = useState<InferenceTier>("offline");
  const [ollamaUrl, setOllamaUrl] = useState("http://localhost:11434");
  const [ollamaModel, setOllamaModel] = useState("qwen2.5-coder:7b");
  const [openaiUrl, setOpenaiUrl] = useState("http://localhost:1234/v1");
  const [openaiModel, setOpenaiModel] = useState("qwen2.5-coder-7b-instruct");
  const [openaiKey, setOpenaiKey] = useState("");
  const [hfModel, setHfModel] = useState("Qwen/Qwen2.5-Coder-32B-Instruct:fastest");
  const [hfToken, setHfToken] = useState(""); // Ephemeral memory only — NEVER persisted
  const [webgpuModel, setWebgpuModel] = useState<WebGpuModelId>(
    "onnx-community/Qwen2.5-Coder-0.5B-Instruct"
  );
  const [webgpuProbe, setWebgpuProbe] = useState<WebGpuProbeResult | null>(null);
  const [probingGpu, setProbingGpu] = useState(false);

  const [inferRunning, setInferRunning] = useState(false);
  const [inferPanelOpen, setInferPanelOpen] = useState(false);
  const [inferStatus, setInferStatus] = useState("");
  const [inferProgress, setInferProgress] = useState<number | null>(null);
  const [inferOutput, setInferOutput] = useState("");
  const [inferError, setInferError] = useState<string | null>(null);
  const [inferCorsHint, setInferCorsHint] = useState<string | null>(null);
  const [inferMeta, setInferMeta] = useState<{ elapsedMs: number; modelUsed: string } | null>(null);

  const toast = useToast();
  const reduced = useReducedMotion();
  const abortRef = useRef<AbortController | null>(null);
  const backgroundRef = useRef<HTMLDivElement | null>(null);
  const datasetDialogRef = useRef<HTMLElement | null>(null);
  const kitDialogRef = useRef<HTMLElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const closeDataset = useCallback(() => setDatasetOpen(false), []);
  const closeKit = useCallback(() => setKitOpen(false), []);
  useDialogFocus(datasetOpen, datasetDialogRef, closeDataset);
  useDialogFocus(kitOpen, kitDialogRef, closeKit);

  useEffect(() => {
    const bg = backgroundRef.current;
    if (!bg || !("inert" in bg)) return;
    bg.inert = datasetOpen || kitOpen;
    return () => {
      bg.inert = false;
    };
  }, [datasetOpen, kitOpen]);

  // Lazy load /ai/dataset.json and /ai/system-prompt.md
  useEffect(() => {
    if (dataset) return;
    let alive = true;
    setLoadingDataset(true);
    setDatasetError(false);
    Promise.all([
      loadAsset<DatasetFile>("/ai/dataset.json"),
      loadAsset<string>("/ai/system-prompt.md").catch(() => ""),
    ])
      .then(([d, sp]) => {
        if (!alive) return;
        setDataset(d);
        setSystemPrompt(sp);
      })
      .catch(() => {
        if (alive) setDatasetError(true);
      })
      .finally(() => {
        if (alive) setLoadingDataset(false);
      });
    return () => {
      alive = false;
    };
  }, [dataset, retryCount]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      terminateWebGpuWorker();
    },
    []
  );

  const activeRecipe = useMemo(() => getRecipeById(promptState.recipeId), [promptState.recipeId]);
  const activeModelMeta = useMemo(
    () => TARGET_MODELS.find((m) => m.id === promptState.targetModel) ?? TARGET_MODELS[0],
    [promptState.targetModel]
  );

  const compileOptions = useMemo<CompilePromptOptions>(() => {
    const matchedSkill =
      ALL_SKILLS_MANIFEST.find((s) => s.slug.includes(activeRecipe.skillSlug)) ??
      ALL_SKILLS_MANIFEST[0];
    return {
      recipeId: activeRecipe.id,
      targetModel: promptState.targetModel,
      outputLevel: promptState.outputLevel,
      customTask: promptState.customTask,
      enforceIranFintech: promptState.enforceIranFintech,
      enforceZeroCls: promptState.enforceZeroCls,
      enforceOledSafe: promptState.enforceOledSafe,
      skillTitle: matchedSkill?.title,
      skillSummary: matchedSkill?.summary,
    };
  }, [activeRecipe, promptState]);

  const compiledPrompt = useMemo(() => compilePrompt(compileOptions), [compileOptions]);
  const promptTokens = useMemo(() => estimateTokensClient(compiledPrompt), [compiledPrompt]);

  const filteredRecipes = useMemo(() => {
    const term = recipeQuery.trim().toLowerCase();
    return PROMPT_RECIPES.filter((r) => {
      const catMatch = recipeCat === "all" || r.category === recipeCat;
      const hay = `${r.label} ${r.subtitle} ${r.id}`.toLowerCase();
      return catMatch && (!term || hay.includes(term));
    });
  }, [recipeCat, recipeQuery]);

  const countForRecipeCategory = useCallback(
    (c: RecipeCategory | "all") =>
      c === "all" ? PROMPT_RECIPES.length : PROMPT_RECIPES.filter((r) => r.category === c).length,
    []
  );

  const pythonSnippet = useMemo(() => buildQloraPythonScript(tuning), [tuning]);
  const selectedHfModel = useMemo(
    () => HF_MODELS.find((m) => m.id === tuning.baseModel) ?? HF_MODELS[0],
    [tuning.baseModel]
  );

  const vramEstimateGb = useMemo(() => {
    const baseB = selectedHfModel.activeB
      ? selectedHfModel.paramsB * 0.55
      : selectedHfModel.paramsB;
    const quantMul =
      tuning.quantMode === "8bit-int8" ? 1.85 : tuning.quantMode === "bf16" ? 4.4 : 1.25;
    const unslothFactor = tuning.useUnsloth ? 0.68 : 1;
    const overhead = tuning.quantMode === "4bit-nf4" ? 1.8 : 2.8;
    return Math.max(2, Math.ceil((baseB * quantMul + overhead) * unslothFactor));
  }, [selectedHfModel, tuning.quantMode, tuning.useUnsloth]);

  // Dataset filtering & live validation
  const datasetRegistries = useMemo(() => {
    if (!dataset?.pairs) return [];
    return Array.from(new Set(dataset.pairs.map((p) => p.registry))).sort();
  }, [dataset]);

  const filteredPairs = useMemo(() => {
    if (!dataset?.pairs) return [];
    const term = pairQuery.trim().toLowerCase();
    return dataset.pairs
      .map((pair, originalIndex) => ({ pair, originalIndex }))
      .filter(({ pair }) => {
        const regOk = registryFilter === "all" || pair.registry === registryFilter;
        const hay =
          `${pair.registry} ${pair.component} ${pair.category ?? ""} ${pair.user}`.toLowerCase();
        return regOk && (!term || hay.includes(term));
      });
  }, [dataset, registryFilter, pairQuery]);

  const activePairEntry = useMemo(() => {
    if (!filteredPairs.length) return undefined;
    return filteredPairs.find((entry) => entry.originalIndex === pairIdx) ?? filteredPairs[0];
  }, [filteredPairs, pairIdx]);

  const currentPair = activePairEntry?.pair;

  const validationReport = useMemo(() => {
    if (!dataset?.pairs) return null;
    return validateDatasetClient(dataset.pairs, tuning.seqLen);
  }, [dataset, tuning.seqLen]);

  /* ------------------------------------------------------ actions & runners */

  const stopInference = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setInferRunning(false);
    setInferStatus("متوقف شد");
  }, []);

  const runLiveInference = useCallback(
    async (overrideTier?: InferenceTier) => {
      const effectiveTier = overrideTier ?? tier;
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      setInferPanelOpen(true);
      setInferRunning(true);
      setInferError(null);
      setInferCorsHint(null);
      setInferOutput("");
      setInferProgress(null);
      setInferMeta(null);
      setInferStatus("در حال آماده‌سازی موتور استنتاج…");
      soundEngine.playTick(1.1);

      try {
        const res = await runHybridInference({
          tier: effectiveTier,
          compiledPrompt,
          systemPrompt,
          recipeOptions: compileOptions,
          ollamaUrl,
          ollamaModel,
          openaiLocalUrl: openaiUrl,
          openaiLocalModel: openaiModel,
          openaiLocalKey: openaiKey,
          hfModel,
          hfToken,
          webgpuModel,
          signal: ctrl.signal,
          onStatus: (msg) => setInferStatus(msg),
          onProgress: (pct) => setInferProgress(pct),
          onToken: (tok) => setInferOutput((prev) => prev + tok),
        });
        setInferMeta({ elapsedMs: res.elapsedMs, modelUsed: res.modelUsed });
        setInferStatus("تکمیل شد");
        setInferProgress(null);
        soundEngine.playSuccess();
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setInferStatus("لغو شد");
        } else {
          const message = err instanceof Error ? err.message : String(err);
          const corsHint =
            typeof err === "object" && err !== null && "corsHint" in err
              ? String((err as { corsHint?: string }).corsHint ?? "")
              : "";
          setInferError(message);
          setInferCorsHint(corsHint || null);
          setInferStatus("خطا در اتصال");
        }
      } finally {
        setInferRunning(false);
      }
    },
    [
      tier,
      compiledPrompt,
      systemPrompt,
      compileOptions,
      ollamaUrl,
      ollamaModel,
      openaiUrl,
      openaiModel,
      openaiKey,
      hfModel,
      hfToken,
      webgpuModel,
    ]
  );

  const handleProbeWebGpu = useCallback(async () => {
    setProbingGpu(true);
    try {
      const result = await probeWebGpuCapability();
      setWebgpuProbe(result);
    } catch (err) {
      setWebgpuProbe({
        supported: false,
        device: "wasm",
        adapterInfo: err instanceof Error ? err.message : "خطا در بررسی WebGPU",
      });
    } finally {
      setProbingGpu(false);
    }
  }, []);

  const downloadDatasetKit = useCallback(() => {
    if (!dataset) {
      toast.push("دیتاست هنوز بارگذاری نشده است", { tone: "error" });
      return false;
    }
    return saveKit("rtl-motion-dataset", [
      {
        name: "rtl_motion_dataset.jsonl",
        content: dataset.pairs
          .map((p) =>
            JSON.stringify({
              id: p.id,
              category: p.category,
              registry: p.registry,
              component: p.component,
              messages: [
                { role: "system", content: p.system },
                { role: "user", content: p.user },
                { role: "assistant", content: p.assistant },
              ],
            })
          )
          .join("\n"),
      },
      { name: "system-prompt.md", content: systemPrompt },
      { name: "train_qlora.py", content: pythonSnippet },
      { name: "Modelfile", content: buildOllamaModelfile(tuning) },
      { name: "prompt.md", content: compiledPrompt },
    ]);
  }, [dataset, systemPrompt, pythonSnippet, tuning, compiledPrompt, toast]);

  const selectRecipe = useCallback(
    (id: RecipeId, switchMobile = true) => {
      setPromptState({ recipeId: id });
      soundEngine.playTick(1);
      if (switchMobile) setMobileTab("stage");
    },
    [setPromptState]
  );

  const handleRecipeKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (filteredRecipes.length === 0) return;
    let nextIdx = -1;
    // RTL inversion: ArrowLeft -> next item visually left; ArrowRight -> previous item visually right
    if (e.key === "ArrowLeft") nextIdx = Math.min(filteredRecipes.length - 1, idx + 1);
    else if (e.key === "ArrowRight") nextIdx = Math.max(0, idx - 1);
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = filteredRecipes.length - 1;
    if (nextIdx === -1) return;
    e.preventDefault();
    const target = filteredRecipes[nextIdx];
    if (!target) return;
    selectRecipe(target.id, false);
    const card = scrollerRef.current?.querySelector<HTMLButtonElement>(
      `[data-recipe-id="${target.id}"]`
    );
    card?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    });
    card?.focus();
  };

  /* -------------------------------------------------------- 3 Studio Rails */

  const activeTierMeta = useMemo(
    () => INFERENCE_TIERS.find((t) => t.id === tier) ?? INFERENCE_TIERS[0],
    [tier]
  );

  const stage = (
    <div className="space-y-3">
      <Panel
        title="پیش‌نمایش پرامپت"
        subtitle={`${activeRecipe.label} · ساختار ${activeModelMeta.label} (${activeModelMeta.syntaxBadge})`}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="accent" className="font-numeric">
              {faNum(compiledPrompt.length)} کاراکتر · ~{faNum(promptTokens)} توکن
            </Badge>
            <CopyButton text={compiledPrompt} label="کپی پرامپت" compact />
            <DownloadButton
              compact
              label=".md"
              filename={`${activeRecipe.id}-${promptState.targetModel}.md`}
              onDownload={() =>
                saveText(
                  compiledPrompt,
                  `${activeRecipe.id}-${promptState.targetModel}.md`,
                  "text/markdown;charset=utf-8"
                )
              }
            />
          </div>
        }
        className="relative overflow-hidden rounded-[22px] border-white/[0.10] bg-gradient-to-b from-[#0E1019]/95 to-[#06070D]/95 shadow-[0_24px_60px_-34px_rgba(0,0,0,0.92)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] opacity-80"
          style={{
            background: `linear-gradient(90deg, transparent, ${activeRecipe.accent}, transparent)`,
          }}
        />
        {/* Strictly Vazirmatn (never Hasti!), 13px, leading-[1.9], text-start, smooth scroll */}
        <div className="rounded-xl border border-white/[0.08] bg-[#05060A] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <div
            data-testid="ai-prompt-preview"
            dir="rtl"
            className="max-h-[300px] overflow-y-auto whitespace-pre-wrap text-start text-[13px] leading-[1.9] text-zinc-100/95 studio-scroll"
            style={{ fontFamily: '"Vazirmatn", sans-serif', letterSpacing: "normal" }}
          >
            {compiledPrompt}
          </div>
        </div>

        {/* Summary & Quick Live Inference Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>{activeRecipe.label}</Badge>
            <Badge tone="success">{activeModelMeta.syntaxBadge}</Badge>
            <Badge>
              {promptState.outputLevel === "production-tests" ? "کد + تست" : "معماری + کد"}
            </Badge>
            <Badge tone="neutral">{activeTierMeta.labelFa}</Badge>
          </div>

          <div className="flex items-center gap-1.5">
            <motion.button
              type="button"
              whileHover={reduced ? undefined : { y: -1 }}
              whileTap={reduced ? undefined : { scale: 0.97 }}
              onClick={() => {
                setKitTab("inference");
                setKitOpen(true);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/14 bg-white/[0.03] px-2.5 text-[11px] font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.06] hover:text-white"
            >
              <Zap className="h-3.5 w-3.5 text-amber-300" />
              <span>تنظیم موتور استنتاج</span>
            </motion.button>

            {inferRunning ? (
              <button
                type="button"
                onClick={stopInference}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 text-[11px] font-bold text-rose-200 transition-colors hover:bg-rose-500/30"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>توقف اجرا</span>
              </button>
            ) : (
              <motion.button
                type="button"
                whileHover={reduced ? undefined : { y: -1 }}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={() => {
                  void runLiveInference();
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[color:var(--accent)] px-3 text-[11px] font-bold text-black shadow-[0_6px_20px_-8px_rgba(var(--accent-glow),0.8)] transition-all hover:brightness-110"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>تست زنده پرامپت</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Collapsible Live Inference Output Panel */}
        {(inferPanelOpen || inferOutput || inferError) && (
          <div className="mt-3 overflow-hidden rounded-xl border border-white/[0.09] bg-[#07090F]">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[color:var(--accent)]" />
                <span className="truncate text-[11px] font-bold text-zinc-200">
                  خروجی استنتاج زنده ({activeTierMeta.labelFa})
                </span>
                {inferStatus && <Badge tone="accent">{inferStatus}</Badge>}
                {inferMeta && (
                  <Badge className="font-numeric">
                    {faNum(inferMeta.elapsedMs)}ms · <bdi dir="ltr">{inferMeta.modelUsed}</bdi>
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {inferOutput && <CopyButton text={inferOutput} label="کپی خروجی" compact />}
                <button
                  type="button"
                  onClick={() => setInferPanelOpen((v) => !v)}
                  aria-expanded={inferPanelOpen}
                  aria-label={
                    inferPanelOpen ? "بستن پنل خروجی استنتاج" : "بازکردن پنل خروجی استنتاج"
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:text-white"
                >
                  {inferPanelOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {inferPanelOpen && (
              <div className="space-y-2 p-3">
                {inferProgress !== null && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-zinc-400">
                      <span>دریافت وزن‌های ONNX از CDN</span>
                      <span className="font-numeric">{faNum(inferProgress)}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[color:var(--accent)] transition-all"
                        style={{ width: `${inferProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {inferError && (
                  <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-2.5 text-[11.5px] leading-relaxed text-rose-200">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>{inferError}</span>
                      </div>
                      {tier !== "offline" && (
                        <button
                          type="button"
                          onClick={() => {
                            setTier("offline");
                            void runLiveInference("offline");
                          }}
                          className="rounded-md border border-emerald-400/40 bg-emerald-400/15 px-2.5 py-1 text-[10.5px] font-bold text-emerald-200 hover:bg-emerald-400/25"
                        >
                          اجرا با موتور آفلاین
                        </button>
                      )}
                    </div>
                    {inferCorsHint && (
                      <div className="mt-2 rounded-md border border-white/10 bg-black/50 p-2">
                        <p className="mb-1 text-[10.5px] text-zinc-300">
                          برای رفع خطای CORS در Ollama، سرور محلی را با دستور زیر اجرا کنید:
                        </p>
                        <div className="flex items-center justify-between gap-2">
                          <code dir="ltr" className="truncate font-mono text-[10px] text-amber-200">
                            {inferCorsHint}
                          </code>
                          <CopyButton text={inferCorsHint} label="کپی دستور" compact />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {inferOutput ? (
                  <div
                    className="max-h-[260px] overflow-y-auto rounded-lg border border-white/[0.07] bg-[#05060A] p-3 text-[12.5px] leading-[1.85] text-zinc-100/95 studio-scroll"
                    style={{ fontFamily: '"Vazirmatn", sans-serif' }}
                  >
                    <Markdown source={inferOutput} />
                  </div>
                ) : (
                  !inferError && (
                    <div className="flex items-center gap-2 py-4 text-[11.5px] text-zinc-400">
                      <Spinner label={inferStatus || "در حال انتظار برای توکن…"} />
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        )}
      </Panel>
    </div>
  );

  const settings = (
    <Panel
      title="تنظیمات معماری و مدل مقصد"
      subtitle="ساختار پرامپت متناسب با دستورزبان بومی هر مدل تغییر می‌کند"
      className="h-full rounded-[22px] border-white/[0.10] bg-gradient-to-b from-[#0E1019]/95 to-[#07080E]/95"
    >
      <div className="space-y-3.5">
        {/* Target AI Model Selector */}
        <div>
          <span className="mb-1.5 block text-[11px] font-semibold text-zinc-200">مدل AI مقصد</span>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {TARGET_MODELS.map((m) => {
              const active = promptState.targetModel === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    soundEngine.playTick(1);
                    setPromptState({ targetModel: m.id });
                  }}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-start transition-all duration-150",
                    active
                      ? "border-[color:var(--accent)]/60 bg-[color:var(--accent)]/12 text-white shadow-[0_6px_18px_-12px_rgba(var(--accent-glow),0.7)]"
                      : "border-white/[0.09] bg-[#05060A] text-zinc-300 hover:border-white/25 hover:bg-white/[0.03] hover:text-white"
                  )}
                >
                  <span className="min-w-0 truncate text-[11px] font-bold">{m.label}</span>
                  <span
                    dir="ltr"
                    className={cn(
                      "shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px]",
                      active
                        ? "bg-[color:var(--accent)]/20 text-[color:var(--accent)]"
                        : "bg-white/[0.06] text-zinc-300"
                    )}
                  >
                    {m.syntaxBadge}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-zinc-400">
            {activeModelMeta.descFa}
          </p>
        </div>

        {/* Output Level */}
        <div>
          <span className="mb-1.5 block text-[11px] font-semibold text-zinc-200">سطح خروجی</span>
          <Segmented<OutputLevel>
            className="w-full"
            size="sm"
            value={promptState.outputLevel}
            onChange={(v) => setPromptState({ outputLevel: v })}
            options={[
              { value: "architecture-code", label: "معماری + کد کامل" },
              { value: "production-tests", label: "کد تولیدی + تست واحد" },
            ]}
          />
        </div>

        {/* Custom Project Context */}
        <div>
          <label
            htmlFor="ai-custom-task"
            className="mb-1.5 block text-[11px] font-semibold text-zinc-200"
          >
            شرح نیاز اختصاصی پروژه شما
          </label>
          <textarea
            id="ai-custom-task"
            rows={2}
            value={promptState.customTask}
            onChange={(e) => setPromptState({ customTask: e.target.value })}
            placeholder="مثلاً: کارت پرداخت شتاب با تشخیص بانک و جدول تراکنش‌های ریالی…"
            className="w-full resize-y rounded-xl border border-white/[0.10] bg-[#05060A] p-2.5 text-[12px] leading-relaxed text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-[color:var(--accent)]/60"
            style={{ fontFamily: '"Vazirmatn", sans-serif' }}
          />
        </div>

        {/* Real Engineering Toggles */}
        <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
          <Toggle
            label="فین‌تک ایران و شتاب"
            hint="Luhn Mod-10، شبا ISO-7064 و تقویم جلالی"
            checked={promptState.enforceIranFintech}
            onChange={(v) => setPromptState({ enforceIranFintech: v })}
          />
          <Toggle
            label="تضمین ۰ CLS تایپوگرافی"
            hint="Vazirmatn + @font-face overrides و .font-numeric"
            checked={promptState.enforceZeroCls}
            onChange={(v) => setPromptState({ enforceZeroCls: v })}
          />
          <Toggle
            label="پالت OLED #05060A"
            hint="کنتراست OKLCH و ممنوعیت #000000 خالص"
            checked={promptState.enforceOledSafe}
            onChange={(v) => setPromptState({ enforceOledSafe: v })}
          />
        </div>
      </div>
    </Panel>
  );

  const list = (
    <Panel
      title="الگوها و معماری‌های تخصصی پرامپت"
      subtitle="هر الگو ماشین حالت، قرارداد ریاضی/مرورگر و ضدالگوهای اختصاصی خودش را دارد"
      padded={false}
      actions={
        <Badge tone="accent" className="font-numeric">
          {faNum(filteredRecipes.length)} از {faNum(PROMPT_RECIPES.length)} الگو
        </Badge>
      }
      className="overflow-hidden rounded-[22px] border-white/[0.10] bg-gradient-to-b from-[#0E1019]/95 to-[#06070C]/95"
    >
      <div className="p-3">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="w-full sm:w-60">
            <SearchField
              value={recipeQuery}
              onChange={setRecipeQuery}
              placeholder="جستجوی الگو (شتاب، WebGL، جلالی…)"
            />
          </div>
          <div
            role="group"
            aria-label="فیلتر دسته‌بندی الگوهای پرامپت"
            className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-1 studio-scroll"
          >
            {RECIPE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setRecipeCat(c)}
                aria-pressed={recipeCat === c}
                className={cn(
                  "shrink-0 rounded-xl border px-2.5 py-1 text-[10.5px] font-medium whitespace-nowrap transition-colors",
                  recipeCat === c
                    ? "border-[color:var(--accent)]/60 bg-[color:var(--accent)]/15 text-white"
                    : "border-white/[0.08] bg-[#05060A] text-zinc-300 hover:border-white/25 hover:text-white"
                )}
              >
                <span>{RECIPE_CATEGORY_LABELS[c]}</span>
                <span className="font-numeric ms-1 opacity-75">
                  {faNum(countForRecipeCategory(c))}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div role="region" aria-roledescription="carousel" aria-label="نوار الگوهای معماری پرامپت">
          <p className="sr-only" aria-live="polite">
            {`الگوی فعال: ${activeRecipe.label} — ${activeRecipe.subtitle}`}
          </p>

          {filteredRecipes.length > 0 ? (
            <div
              ref={scrollerRef}
              dir="rtl"
              aria-label="الگوهای تخصصی پرامپت؛ با کلیدهای چپ و راست حرکت کنید"
              className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 py-1.5 studio-scroll"
              style={{
                scrollbarGutter: "stable",
                maskImage:
                  "linear-gradient(to right, transparent, #000 24px, #000 calc(100% - 24px), transparent)",
              }}
            >
              {filteredRecipes.map((recipe, idx) => {
                const active = recipe.id === activeRecipe.id;
                return (
                  <button
                    key={recipe.id}
                    type="button"
                    data-recipe-id={recipe.id}
                    aria-pressed={active}
                    onKeyDown={(e) => handleRecipeKeyDown(e, idx)}
                    onClick={() => selectRecipe(recipe.id, true)}
                    className={cn(
                      "group relative flex h-[112px] w-[224px] min-w-[224px] shrink-0 snap-center flex-col items-start justify-between overflow-hidden rounded-2xl border p-3 text-start transition-all duration-200",
                      active
                        ? "border-[color:var(--accent)]/65 bg-gradient-to-b from-[color:var(--accent)]/[0.15] to-[#070910] shadow-[0_14px_34px_-16px_rgba(var(--accent-glow),0.55)]"
                        : "border-white/[0.09] bg-[#05060A]/95 hover:border-white/25 hover:bg-[#0D101B]"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="line-clamp-1 text-[12px] font-bold text-zinc-100 group-hover:text-white">
                        {recipe.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: recipe.accent,
                          boxShadow: active ? `0 0 10px ${recipe.accent}` : undefined,
                        }}
                      />
                    </div>

                    <p className="line-clamp-2 text-[10px] leading-relaxed text-zinc-300/85">
                      {recipe.subtitle}
                    </p>

                    <div className="flex w-full items-center justify-between text-[9.5px] text-zinc-400">
                      <span>{RECIPE_CATEGORY_LABELS[recipe.category]}</span>
                      <bdi dir="ltr" className="font-mono text-[9px] text-zinc-400">
                        {recipe.id}
                      </bdi>
                    </div>

                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-4 bottom-0 h-[2px] rounded-full"
                        style={{ backgroundColor: recipe.accent }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="py-6 text-center text-[11.5px] text-zinc-400">
              الگویی با این عبارت پیدا نشد.
            </p>
          )}
        </div>
      </div>
    </Panel>
  );

  /* ------------------------------------------------------------------ shell */

  return (
    <div className="flex min-h-0 flex-col gap-3 desk:h-full">
      <div ref={backgroundRef} className="flex min-h-0 flex-1 flex-col gap-3">
        {/* Clean Bespoke Header with Neural/Calligraphy SVG Logo & Top Modals */}
        <header
          onMouseEnter={() => setHeaderHover(true)}
          onMouseLeave={() => setHeaderHover(false)}
          className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-gradient-to-l from-[#141022]/92 via-[#090B13]/92 to-[#0A0C14]/92 px-4 py-2.5 shadow-[0_12px_36px_-22px_rgba(232,179,58,0.4)] backdrop-blur-xl"
        >
          <div className="flex min-w-0 items-center gap-3">
            <AiNeuralLogo active={headerHover || inferRunning} />
            <h1 className="font-hasti truncate text-[20px] font-extrabold leading-snug text-white sm:text-[24px]">
              استودیو هوش مصنوعی و مهندسی پرامپت
            </h1>
          </div>

          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileHover={reduced ? undefined : { y: -2 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={() => {
                soundEngine.playTick(1);
                setDatasetOpen(true);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-400/10 px-3 text-[11.5px] font-bold text-emerald-200 transition-colors hover:border-emerald-300 hover:bg-emerald-400/18 hover:text-white"
            >
              <Database className="h-3.5 w-3.5" />
              <span>
                دیتاست (<span className="font-numeric">{faNum(dataset?.total ?? 48)}</span> جفت)
              </span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={reduced ? undefined : { y: -2 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={() => {
                soundEngine.playTick(1);
                setKitOpen(true);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/12 px-3 text-[11.5px] font-bold text-amber-200 transition-colors hover:border-amber-300 hover:bg-amber-400/20 hover:text-white"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>کیت QLoRA و استنتاج زنده</span>
            </motion.button>

            <DownloadButton
              label="دانلود کیت"
              filename="rtl-motion-dataset.zip"
              onDownload={downloadDatasetKit}
              variant="outline"
            />

            <motion.button
              type="button"
              whileHover={reduced ? undefined : { rotate: -180 }}
              whileTap={reduced ? undefined : { scale: 0.9 }}
              transition={{ type: "spring", stiffness: 320, damping: 20 }}
              onClick={() => {
                resetPromptState();
                resetTuning();
                setRecipeCat("all");
                setRecipeQuery("");
                soundEngine.playSnap();
              }}
              aria-label="بازنشانی تنظیمات"
              title="بازنشانی"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </header>

        {/* Mobile 3-Tab Switcher */}
        <nav
          aria-label="پنل‌های استودیو"
          className="sticky top-14 z-20 flex shrink-0 items-center gap-1 rounded-2xl border border-white/[0.09] bg-[#090B12]/95 p-1 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.95)] backdrop-blur-xl lg:top-2 desk:hidden"
        >
          {[
            { id: "stage", label: "پیش‌نمایش پرامپت" },
            { id: "settings", label: "تنظیمات و هدف" },
            { id: "list", label: "الگوهای معماری" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(tab.id as "stage" | "settings" | "list")}
              aria-pressed={mobileTab === tab.id}
              className={cn(
                "tap-target relative flex flex-1 items-center justify-center rounded-xl px-2.5 py-2 text-[11.5px] font-bold transition-all",
                mobileTab === tab.id
                  ? "bg-[color:var(--accent)]/15 text-white ring-1 ring-inset ring-[color:var(--accent)]/35"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Main 3-Rail Studio Grid */}
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto studio-scroll">
          <div className="grid grid-cols-1 gap-3 desk:grid-cols-12">
            <section
              data-rail="stage"
              className={cn(
                "min-w-0 desk:col-span-7",
                mobileTab !== "stage" && "hidden desk:block"
              )}
            >
              {stage}
            </section>

            <section
              data-rail="settings"
              className={cn(
                "min-w-0 desk:col-span-5",
                mobileTab !== "settings" && "hidden desk:block"
              )}
            >
              {settings}
            </section>
          </div>

          <section
            data-rail="list"
            className={cn("min-w-0", mobileTab !== "list" && "hidden desk:block")}
          >
            {list}
          </section>
        </div>
      </div>

      {/* -------------------------------------- Modal 1: Dataset & Validator */}
      <AnimatePresence>
        {datasetOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeDataset();
            }}
          >
            <motion.section
              ref={datasetDialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ai-dataset-modal-title"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="flex max-h-[min(90dvh,820px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-emerald-400/30 bg-[#090B12] shadow-[0_32px_100px_-24px_rgba(0,0,0,0.96)] focus:outline-none"
            >
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[radial-gradient(100%_150%_at_100%_0%,rgba(52,211,153,0.14),transparent_70%)] px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/35 bg-emerald-400/12 text-emerald-300">
                    <Database className="h-4 w-4" />
                  </span>
                  <div>
                    <h2
                      id="ai-dataset-modal-title"
                      className="text-[13.5px] font-bold text-zinc-100"
                    >
                      دیتاست آموزشی (
                      <span className="font-numeric">{faNum(dataset?.total ?? 48)}</span> جفت) و
                      ارزیاب کیفیت
                    </h2>
                    <p className="mt-0.5 text-[10.5px] text-zinc-400">
                      استخراج‌شده از ۱۲ رجیستری تمیزشده · فرمت ChatML و قابل ممیزی لحظه‌ای
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <DownloadButton
                    compact
                    label="کیت ZIP"
                    filename="rtl-motion-dataset.zip"
                    onDownload={downloadDatasetKit}
                  />
                  <button
                    type="button"
                    onClick={closeDataset}
                    aria-label="بستن پنجره دیتاست"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto p-4 studio-scroll">
                {loadingDataset ? (
                  <Spinner className="py-20" label="در حال بارگذاری دیتاست…" />
                ) : datasetError || !dataset ? (
                  <div className="py-12 text-center">
                    <p className="text-[12px] text-zinc-400">بارگذاری فایل دیتاست ناموفق بود.</p>
                    <button
                      type="button"
                      onClick={() => setRetryCount((c) => c + 1)}
                      className="mt-3 rounded-lg border border-white/15 px-3 py-1.5 text-[11.5px] text-zinc-200 hover:bg-white/5"
                    >
                      تلاش دوباره
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Live Dataset Quality Validator */}
                    {validationReport && (
                      <div className="rounded-xl border border-white/[0.08] bg-[#05060A] p-3">
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {validationReport.ok ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-amber-400" />
                            )}
                            <span className="text-[12px] font-bold text-zinc-100">
                              ارزیاب کیفیت دیتاست
                            </span>
                            <Badge
                              tone={validationReport.ok ? "success" : "warn"}
                              className="font-numeric"
                            >
                              {validationReport.ok
                                ? "تایید کامل"
                                : `${faNum(validationReport.errors.length)} هشدار`}
                            </Badge>
                          </div>
                          <span className="font-numeric text-[10.5px] text-zinc-400">
                            {faNum(validationReport.uniqueComponents)} کامپوننت یکتا ·{" "}
                            {faNum(validationReport.distinctRegistries)} رجیستری · سقف{" "}
                            {faNum(validationReport.maxTokens)} توکن
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                          {validationReport.checks.map((chk) => (
                            <div
                              key={chk.id}
                              className={cn(
                                "rounded-lg border p-2 text-[10.5px]",
                                chk.pass
                                  ? "border-emerald-500/25 bg-emerald-500/[0.05]"
                                  : "border-rose-500/30 bg-rose-500/[0.08]"
                              )}
                            >
                              <div className="flex items-center gap-1 font-bold text-zinc-200">
                                <ShieldCheck
                                  className={cn(
                                    "h-3 w-3 shrink-0",
                                    chk.pass ? "text-emerald-400" : "text-rose-400"
                                  )}
                                />
                                <span className="truncate">{chk.label}</span>
                              </div>
                              <div className="mt-1 text-[10px] text-zinc-400">{chk.detail}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Filter Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="w-full sm:w-64">
                        <SearchField
                          value={pairQuery}
                          onChange={setPairQuery}
                          placeholder="جستجوی کامپوننت یا رجیستری…"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => setRegistryFilter("all")}
                          aria-pressed={registryFilter === "all"}
                          className={cn(
                            "rounded-lg border px-2 py-1 text-[10px]",
                            registryFilter === "all"
                              ? "border-emerald-400/50 bg-emerald-400/15 text-white"
                              : "border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                          )}
                        >
                          همه (<span className="font-numeric">{faNum(dataset.pairs.length)}</span>)
                        </button>
                        {datasetRegistries.map((reg) => (
                          <button
                            key={reg}
                            type="button"
                            onClick={() => setRegistryFilter(reg)}
                            aria-pressed={registryFilter === reg}
                            className={cn(
                              "rounded-lg border px-2 py-1 font-mono text-[9.5px]",
                              registryFilter === reg
                                ? "border-emerald-400/50 bg-emerald-400/15 text-white"
                                : "border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                            )}
                            dir="ltr"
                          >
                            {reg}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Master-Detail Dataset Inspector */}
                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
                      <div className="max-h-[380px] space-y-1 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#05060A] p-2 lg:col-span-4 studio-scroll">
                        {filteredPairs.map(({ pair, originalIndex }) => {
                          const active = activePairEntry
                            ? originalIndex === activePairEntry.originalIndex
                            : false;
                          return (
                            <button
                              key={`${pair.registry}-${pair.component}-${originalIndex}`}
                              type="button"
                              onClick={() => {
                                setPairIdx(originalIndex);
                                soundEngine.playTick(1);
                              }}
                              className={cn(
                                "block w-full rounded-lg border px-2.5 py-1.5 text-start transition-colors",
                                active
                                  ? "border-emerald-400/45 bg-emerald-400/12 text-white"
                                  : "border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                              )}
                            >
                              <div
                                className="flex items-center justify-between gap-1 font-mono text-[10px]"
                                dir="ltr"
                              >
                                <span className="truncate font-semibold">
                                  {originalIndex + 1}. {pair.registry}/{pair.component}
                                </span>
                                {pair.category && (
                                  <span className="shrink-0 text-[9px] text-zinc-500">
                                    {pair.category}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                        {filteredPairs.length === 0 && (
                          <p className="py-8 text-center text-[11px] text-zinc-500">
                            موردی پیدا نشد.
                          </p>
                        )}
                      </div>

                      <div className="space-y-3 lg:col-span-8">
                        {currentPair && (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#05060A] px-3 py-2">
                              <div className="min-w-0">
                                <div
                                  className="truncate font-mono text-[11.5px] font-bold text-zinc-100"
                                  dir="ltr"
                                >
                                  {currentPair.registry}/{currentPair.component}
                                </div>
                                <div className="mt-0.5 flex flex-wrap gap-1">
                                  {currentPair.features.slice(0, 5).map((f) => (
                                    <Badge key={f} tone="accent">
                                      {f}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  aria-pressed={showChatMl}
                                  onClick={() => setShowChatMl((v) => !v)}
                                  className={cn(
                                    "rounded-lg border px-2 py-1 text-[10px] font-medium",
                                    showChatMl
                                      ? "border-emerald-400/45 bg-emerald-400/15 text-emerald-200"
                                      : "border-white/10 text-zinc-400 hover:text-zinc-200"
                                  )}
                                >
                                  {showChatMl ? "نمایش کد TSX" : "نمایش ChatML"}
                                </button>
                                <CopyButton
                                  text={JSON.stringify(currentPair, null, 2)}
                                  label="JSON"
                                  compact
                                />
                              </div>
                            </div>

                            {showChatMl ? (
                              <CodeBlock
                                code={JSON.stringify(
                                  currentPair.messages ?? [
                                    { role: "system", content: currentPair.system },
                                    { role: "user", content: currentPair.user },
                                    { role: "assistant", content: currentPair.assistant },
                                  ],
                                  null,
                                  2
                                )}
                                language="json"
                                filename={`${currentPair.component}.chatml.json`}
                                maxLines={22}
                              />
                            ) : (
                              <div className="space-y-2.5">
                                <div className="rounded-xl border border-white/[0.07] bg-[#05060A] p-3">
                                  <div className="mb-1 text-[10px] font-semibold text-zinc-500">
                                    پرسش کاربر (User Prompt)
                                  </div>
                                  <p
                                    className="text-[12px] leading-[1.85] text-zinc-200"
                                    style={{ fontFamily: '"Vazirmatn", sans-serif' }}
                                  >
                                    {currentPair.user}
                                  </p>
                                </div>
                                <CodeBlock
                                  code={currentPair.assistant}
                                  language="tsx"
                                  filename={`${currentPair.component}.tsx`}
                                  maxLines={18}
                                />
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>

      {/* ---------------------- Modal 2: QLoRA Training Kit & Hybrid Inference */}
      <AnimatePresence>
        {kitOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeKit();
            }}
          >
            <motion.section
              ref={kitDialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ai-kit-modal-title"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="flex max-h-[min(90dvh,840px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-amber-400/30 bg-[#090B12] shadow-[0_32px_100px_-24px_rgba(0,0,0,0.96)] focus:outline-none"
            >
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[radial-gradient(100%_150%_at_100%_0%,rgba(232,179,58,0.14),transparent_70%)] px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-400/12 text-amber-300">
                    <FlaskConical className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="ai-kit-modal-title" className="text-[13.5px] font-bold text-zinc-100">
                      کیت آموزش QLoRA و موتور استنتاج زنده
                    </h2>
                    <p className="mt-0.5 text-[10.5px] text-zinc-400">
                      TRL SFTConfig / Unsloth + استنتاج ۵لایه (آفلاین، Ollama، OpenAI محلی، HF
                      Router و WebGPU)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    role="tablist"
                    aria-label="بخش‌های کیت هوش مصنوعی"
                    className="inline-flex rounded-xl border border-white/[0.08] bg-black/50 p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={kitTab === "qlora"}
                      onClick={() => setKitTab("qlora")}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors",
                        kitTab === "qlora"
                          ? "bg-amber-400/20 text-amber-200 ring-1 ring-inset ring-amber-400/40"
                          : "text-zinc-400 hover:text-zinc-200"
                      )}
                    >
                      تنظیمات و اسکریپت QLoRA
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={kitTab === "inference"}
                      onClick={() => setKitTab("inference")}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors",
                        kitTab === "inference"
                          ? "bg-[color:var(--accent)]/20 text-white ring-1 ring-inset ring-[color:var(--accent)]/40"
                          : "text-zinc-400 hover:text-zinc-200"
                      )}
                    >
                      موتور استنتاج زنده
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={closeKit}
                    aria-label="بستن پنجره کیت QLoRA و استنتاج"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto p-4 studio-scroll">
                {kitTab === "qlora" ? (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    {/* QLoRA Configurator */}
                    <div className="space-y-3 lg:col-span-5">
                      <div className="rounded-xl border border-white/[0.08] bg-[#05060A] p-3">
                        <span className="mb-2 block text-[11px] font-bold text-zinc-200">
                          انتخاب مدل پایه تجاری (HuggingFace)
                        </span>
                        <div className="space-y-1.5">
                          {HF_MODELS.map((m) => {
                            const active = tuning.baseModel === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setTuning({ baseModel: m.id })}
                                className={cn(
                                  "w-full rounded-xl border p-2 text-start transition-colors",
                                  active
                                    ? "border-amber-400/50 bg-amber-400/10 text-white"
                                    : "border-white/[0.07] bg-white/[0.02] text-zinc-300 hover:border-white/20"
                                )}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    dir="ltr"
                                    className="truncate font-mono text-[10.5px] font-bold"
                                  >
                                    {m.label}
                                  </span>
                                  <Badge tone={m.licenseTone}>{m.license}</Badge>
                                </div>
                                <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-400">
                                  <span>{m.noteFa}</span>
                                  <span className="font-numeric" dir="ltr">
                                    {m.paramsB}B · {m.ctx}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#05060A] p-3">
                        <Toggle
                          label="شتاب‌دهنده Unsloth (۲× سریع‌تر + خروجی GGUF)"
                          hint="تنظیم packing=False، چک‌پوینت Unsloth و ذخیره GGUF Q4_K_M برای Ollama"
                          checked={tuning.useUnsloth}
                          onChange={(v) => setTuning({ useUnsloth: v })}
                        />
                        <Segmented<"4bit-nf4" | "8bit-int8" | "bf16">
                          className="w-full"
                          size="sm"
                          value={tuning.quantMode}
                          onChange={(v) => setTuning({ quantMode: v })}
                          options={[
                            { value: "4bit-nf4", label: "4-Bit NF4" },
                            { value: "8bit-int8", label: "8-Bit Int8" },
                            { value: "bf16", label: "BF16" },
                          ]}
                        />
                        <div className="grid grid-cols-2 gap-2.5">
                          <Slider
                            label="رتبه LoRA (r)"
                            value={tuning.rank}
                            min={4}
                            max={64}
                            step={4}
                            onChange={(v) => setTuning({ rank: v })}
                          />
                          <Slider
                            label="آلفا"
                            value={tuning.alpha}
                            min={8}
                            max={128}
                            step={8}
                            onChange={(v) => setTuning({ alpha: v })}
                          />
                          <Slider
                            label="نرخ یادگیری"
                            value={tuning.lr}
                            min={0.0001}
                            max={0.001}
                            step={0.0001}
                            onChange={(v) => setTuning({ lr: v })}
                            format={(v) => v.toExponential(1)}
                          />
                          <Slider
                            label="دوره‌ها (Epochs)"
                            value={tuning.epochs}
                            min={1}
                            max={8}
                            onChange={(v) => setTuning({ epochs: v })}
                          />
                          <Slider
                            label="طول دنباله"
                            value={tuning.seqLen}
                            min={512}
                            max={4096}
                            step={256}
                            onChange={(v) => setTuning({ seqLen: v })}
                          />
                          <Slider
                            label="Batch Size"
                            value={tuning.batch}
                            min={1}
                            max={8}
                            onChange={(v) => setTuning({ batch: v })}
                          />
                        </div>
                      </div>
                    </div>

                    {/* QLoRA Script & Metrics */}
                    <div className="space-y-3 lg:col-span-7">
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {[
                          { k: "VRAM تخمینی", v: `~${faNum(vramEstimateGb)}GB`, i: Cpu },
                          {
                            k: "لایه‌های LoRA",
                            v: "۷ پروجکشن",
                            i: Layers,
                          },
                          {
                            k: "گام آموزشی",
                            v: faNum(
                              Math.ceil((dataset?.total ?? 48) / tuning.batch) * tuning.epochs
                            ),
                            i: Terminal,
                          },
                          {
                            k: "فایل‌های کیت",
                            v: faNum(ALL_AI_TRAINING_FILES.length),
                            i: FileCode2,
                          },
                        ].map((m) => (
                          <div
                            key={m.k}
                            className="rounded-xl border border-white/[0.07] bg-[#05060A] p-2.5"
                          >
                            <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                              <m.i className="h-3 w-3" />
                              <span>{m.k}</span>
                            </div>
                            <div className="font-numeric mt-1 text-[14px] font-bold text-zinc-100">
                              {m.v}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#05060A] px-3 py-2">
                        <span className="text-[11px] text-zinc-300">
                          {tuning.useUnsloth
                            ? "اسکریپت Unsloth (packing=False + ذخیره GGUF + eval 90/10)"
                            : "اسکریپت TRL SFTConfig (assistant_only_loss=True + cosine + adamw_8bit + eval 90/10)"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <DownloadButton
                            compact
                            label=".py"
                            filename="train_qlora.py"
                            onDownload={() =>
                              saveText(pythonSnippet, "train_qlora.py", "text/x-python")
                            }
                          />
                          <DownloadButton
                            compact
                            variant="solid"
                            label="کیت کامل ZIP"
                            filename="rtl-motion-dataset.zip"
                            onDownload={downloadDatasetKit}
                          />
                        </div>
                      </div>

                      <CodeBlock
                        code={pythonSnippet}
                        language="python"
                        filename="train_qlora.py"
                        maxLines={24}
                      />

                      {/* Hardware compatibility note + Ollama GGUF export instructions */}
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="rounded-xl border border-cyan-400/25 bg-cyan-400/[0.05] p-3 text-[11px] leading-relaxed text-zinc-200">
                          <div className="mb-1 flex items-center gap-1.5 font-bold text-cyan-200">
                            <Cpu className="h-3.5 w-3.5 shrink-0" />
                            <span>نکته سخت‌افزاری (Intel HD 630 / بدون CUDA)</span>
                          </div>
                          <p className="text-[10.5px] leading-relaxed text-zinc-300">
                            در سیستم‌های فاقد GPU انویدیا (مثل گرافیک مجتمع Intel HD 630 بدون CUDA)،
                            آموزش{" "}
                            <bdi dir="ltr" className="font-mono text-cyan-200">
                              bitsandbytes 4-bit
                            </bdi>{" "}
                            به‌صورت محلی اجرا نمی‌شود؛ به همین دلیل کیت خروجی{" "}
                            <bdi dir="ltr" className="font-mono text-zinc-100">
                              rtl-motion-dataset.zip
                            </bdi>{" "}
                            کاملاً آماده اجرا روی Google Colab (T4/L4/A100) یا سرور CUDA ابری
                            بسته‌بندی شده است.
                          </p>
                        </div>

                        <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.05] p-3 text-[11px] leading-relaxed text-zinc-200">
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="font-bold text-amber-200">
                              خروجی GGUF و اجرا در Ollama
                            </span>
                            <CopyButton
                              text={`ollama create rtl-motion -f Modelfile && ollama run rtl-motion`}
                              label="کپی دستور"
                              compact
                            />
                          </div>
                          <p className="text-[10.5px] leading-relaxed text-zinc-300">
                            {tuning.useUnsloth
                              ? "Unsloth فایل Q4_K_M را مستقیم در ./rtl-motion-gguf ذخیره می‌کند."
                              : "پس از آموزش TRL، با llama.cpp به GGUF تبدیل و کوانتایز کنید (convert_hf_to_gguf.py -> q4_k_m)."}
                          </p>
                          <code
                            dir="ltr"
                            className="mt-1.5 block truncate rounded border border-white/10 bg-black/50 px-2 py-1 font-mono text-[9.5px] text-amber-200"
                          >
                            ollama create rtl-motion -f Modelfile &amp;&amp; ollama run rtl-motion
                          </code>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Tab 2: Live Hybrid Inference Engine */
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="space-y-3 lg:col-span-5">
                      <div className="rounded-xl border border-white/[0.08] bg-[#05060A] p-3">
                        <span className="mb-2 block text-[11px] font-bold text-zinc-200">
                          انتخاب لایه استنتاج (۵ لایه ترکیبی)
                        </span>
                        <div className="space-y-1.5">
                          {INFERENCE_TIERS.map((t) => {
                            const active = tier === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setTier(t.id)}
                                className={cn(
                                  "w-full rounded-xl border p-2.5 text-start transition-colors",
                                  active
                                    ? "border-[color:var(--accent)]/55 bg-[color:var(--accent)]/12 text-white"
                                    : "border-white/[0.07] bg-white/[0.02] text-zinc-300 hover:border-white/20"
                                )}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11.5px] font-bold">{t.labelFa}</span>
                                  <Badge tone={active ? "accent" : "neutral"}>{t.badge}</Badge>
                                </div>
                                <p className="mt-1 text-[10px] leading-relaxed text-zinc-400">
                                  {t.descFa}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Tier-specific settings */}
                      {tier === "ollama" && (
                        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#05060A] p-3">
                          <label className="block">
                            <span className="mb-1 block text-[10.5px] text-zinc-400">
                              آدرس Ollama
                            </span>
                            <input
                              type="text"
                              dir="ltr"
                              value={ollamaUrl}
                              onChange={(e) => setOllamaUrl(e.target.value)}
                              className="w-full rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 font-mono text-[11px] text-zinc-200 outline-none focus:border-[color:var(--accent)]/50"
                            />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[10.5px] text-zinc-400">
                              نام مدل Ollama
                            </span>
                            <input
                              type="text"
                              dir="ltr"
                              value={ollamaModel}
                              onChange={(e) => setOllamaModel(e.target.value)}
                              className="w-full rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 font-mono text-[11px] text-zinc-200 outline-none focus:border-[color:var(--accent)]/50"
                            />
                          </label>
                          <div className="flex flex-wrap gap-1">
                            {["qwen2.5-coder:7b", "qwen3:8b", "qwen2.5-coder:1.5b"].map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => setOllamaModel(m)}
                                className="rounded-md border border-white/10 px-2 py-0.5 font-mono text-[9.5px] text-zinc-300 hover:border-white/25"
                                dir="ltr"
                              >
                                {m}
                              </button>
                            ))}
                          </div>
                          <div className="rounded-lg border border-amber-400/25 bg-amber-400/[0.06] p-2 text-[10px] leading-relaxed text-amber-200">
                            <p className="font-bold">راهنمای CORS مرورگر برای Ollama:</p>
                            <code
                              dir="ltr"
                              className="mt-1 block break-all font-mono text-[9.5px] text-zinc-200"
                            >
                              {OLLAMA_CORS_COMMAND}
                            </code>
                          </div>
                        </div>
                      )}

                      {tier === "openai-local" && (
                        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#05060A] p-3">
                          <div className="flex flex-wrap gap-1">
                            {[
                              { label: "LM Studio :1234", url: "http://localhost:1234/v1" },
                              { label: "llama-server :8080", url: "http://127.0.0.1:8080/v1" },
                              { label: "vLLM :8000", url: "http://localhost:8000/v1" },
                            ].map((p) => (
                              <button
                                key={p.url}
                                type="button"
                                onClick={() => setOpenaiUrl(p.url)}
                                className="rounded-md border border-white/10 px-2 py-0.5 font-mono text-[9.5px] text-zinc-300 hover:border-white/25"
                                dir="ltr"
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                          <label className="block">
                            <span className="mb-1 block text-[10.5px] text-zinc-400">Base URL</span>
                            <input
                              type="text"
                              dir="ltr"
                              value={openaiUrl}
                              onChange={(e) => setOpenaiUrl(e.target.value)}
                              className="w-full rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 font-mono text-[11px] text-zinc-200 outline-none focus:border-[color:var(--accent)]/50"
                            />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[10.5px] text-zinc-400">
                              شناسه مدل
                            </span>
                            <input
                              type="text"
                              dir="ltr"
                              value={openaiModel}
                              onChange={(e) => setOpenaiModel(e.target.value)}
                              className="w-full rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 font-mono text-[11px] text-zinc-200 outline-none focus:border-[color:var(--accent)]/50"
                            />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[10.5px] text-zinc-400">
                              Bearer Token اختیاری (فقط در حافظهٔ نشست)
                            </span>
                            <input
                              type="password"
                              dir="ltr"
                              autoComplete="off"
                              value={openaiKey}
                              onChange={(e) => setOpenaiKey(e.target.value)}
                              placeholder="اختیاری…"
                              className="w-full rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 font-mono text-[11px] text-zinc-200 outline-none focus:border-[color:var(--accent)]/50"
                            />
                          </label>
                        </div>
                      )}

                      {tier === "hf-router" && (
                        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#05060A] p-3">
                          <label className="block">
                            <span className="mb-1 block text-[10.5px] text-zinc-400">
                              مدل HF Router
                            </span>
                            <select
                              dir="ltr"
                              value={hfModel}
                              onChange={(e) => setHfModel(e.target.value)}
                              className="w-full rounded-lg border border-white/10 bg-black/60 px-2.5 py-1.5 font-mono text-[10.5px] text-zinc-200 outline-none"
                            >
                              <option value="Qwen/Qwen2.5-Coder-32B-Instruct:fastest">
                                Qwen/Qwen2.5-Coder-32B-Instruct:fastest
                              </option>
                              <option value="Qwen/Qwen3-Coder-30B-A3B-Instruct:fastest">
                                Qwen/Qwen3-Coder-30B-A3B-Instruct:fastest
                              </option>
                              <option value="Qwen/Qwen2.5-Coder-7B-Instruct:fastest">
                                Qwen/Qwen2.5-Coder-7B-Instruct:fastest
                              </option>
                            </select>
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[10.5px] text-zinc-400">
                              توکن موقت HuggingFace (ذخیره نمی‌شود)
                            </span>
                            <input
                              type="password"
                              dir="ltr"
                              autoComplete="off"
                              value={hfToken}
                              onChange={(e) => setHfToken(e.target.value)}
                              placeholder="توکن موقت نشست…"
                              className="w-full rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 font-mono text-[11px] text-zinc-200 outline-none focus:border-[color:var(--accent)]/50"
                            />
                          </label>
                          <p className="text-[10px] leading-relaxed text-zinc-500">
                            امنیت: توکن فقط درون React State موقت نگه داشته می‌شود و هرگز در
                            localStorage یا کد ذخیره نمی‌گردد.
                          </p>
                        </div>
                      )}

                      {tier === "webgpu-worker" && (
                        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#05060A] p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-semibold text-zinc-300">
                              وضعیت شتاب‌دهنده WebGPU
                            </span>
                            <button
                              type="button"
                              onClick={handleProbeWebGpu}
                              disabled={probingGpu}
                              className="rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 text-[10.5px] font-bold text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-50"
                            >
                              {probingGpu ? "در حال بررسی…" : "بررسی WebGPU"}
                            </button>
                          </div>
                          {webgpuProbe && (
                            <div
                              className={cn(
                                "rounded-lg border p-2 text-[10.5px]",
                                webgpuProbe.supported
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                                  : "border-amber-500/30 bg-amber-500/10 text-amber-200"
                              )}
                            >
                              {webgpuProbe.adapterInfo}
                            </div>
                          )}
                          <div className="space-y-1.5">
                            {WEBGPU_MODELS.map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                aria-pressed={webgpuModel === m.id}
                                onClick={() => setWebgpuModel(m.id)}
                                className={cn(
                                  "flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-start text-[10.5px]",
                                  webgpuModel === m.id
                                    ? "border-cyan-400/50 bg-cyan-400/12 text-white"
                                    : "border-white/10 text-zinc-400 hover:text-zinc-200"
                                )}
                              >
                                <span dir="ltr" className="font-mono">
                                  {m.label}
                                </span>
                                <span className="font-numeric text-[9.5px] text-zinc-400">
                                  {m.vram} · {m.license}
                                </span>
                              </button>
                            ))}
                          </div>
                          <p className="text-[10px] leading-relaxed text-zinc-500">
                            بسته @huggingface/transformers@3 فقط هنگام اجرا و درون Web Worker از CDN
                            بارگذاری می‌شود (۰ KB اضافه به باندل Vite).
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Live Runner & Stream Output */}
                    <div className="flex flex-col gap-3 lg:col-span-7">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#05060A] p-3">
                        <div className="min-w-0">
                          <div className="text-[12px] font-bold text-zinc-100">
                            پرامپت آماده ارسال: {activeRecipe.label}
                          </div>
                          <div className="font-numeric mt-0.5 text-[10.5px] text-zinc-400">
                            مدل ساختاری: {activeModelMeta.label} · ~{faNum(promptTokens)} توکن
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {inferRunning ? (
                            <button
                              type="button"
                              onClick={stopInference}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-400/50 bg-rose-500/20 px-3.5 text-[11.5px] font-bold text-rose-200 hover:bg-rose-500/30"
                            >
                              <Square className="h-3.5 w-3.5 fill-current" />
                              <span>توقف</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                void runLiveInference();
                              }}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[color:var(--accent)] px-4 text-[11.5px] font-bold text-black hover:brightness-110"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              <span>اجرای استنتاج زنده</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {inferProgress !== null && (
                        <div className="rounded-xl border border-white/[0.08] bg-[#05060A] p-3">
                          <div className="mb-1 flex justify-between text-[10.5px] text-zinc-300">
                            <span>در حال دریافت مدل ONNX در مرورگر</span>
                            <span className="font-numeric">{faNum(inferProgress)}%</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-[color:var(--accent)] transition-all"
                              style={{ width: `${inferProgress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {inferError && (
                        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-[11.5px] leading-relaxed text-rose-200">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold">{inferError}</span>
                            {tier !== "offline" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTier("offline");
                                  void runLiveInference("offline");
                                }}
                                className="rounded-md border border-emerald-400/40 bg-emerald-400/15 px-2.5 py-1 text-[10.5px] font-bold text-emerald-200 hover:bg-emerald-400/25"
                              >
                                اجرا با موتور آفلاین
                              </button>
                            )}
                          </div>
                          {inferCorsHint && (
                            <div className="mt-2 rounded-lg border border-white/10 bg-black/50 p-2">
                              <code
                                dir="ltr"
                                className="block break-all font-mono text-[10px] text-amber-200"
                              >
                                {inferCorsHint}
                              </code>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex min-h-[300px] flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#05060A]">
                        <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2">
                          <span className="text-[11px] font-semibold text-zinc-300">
                            پاسخ استریم‌شده {inferStatus ? `· ${inferStatus}` : ""}
                          </span>
                          {inferOutput && (
                            <CopyButton text={inferOutput} label="کپی پاسخ" compact />
                          )}
                        </div>
                        <div
                          className="min-h-0 flex-1 overflow-y-auto p-3.5 text-[13px] leading-[1.85] text-zinc-200 studio-scroll"
                          style={{ fontFamily: '"Vazirmatn", sans-serif' }}
                        >
                          {inferOutput ? (
                            <Markdown source={inferOutput} />
                          ) : (
                            <p className="py-12 text-center text-[11.5px] text-zinc-500">
                              روی «اجرای استنتاج زنده» کلیک کنید تا پرامپت کامپایل‌شده روی لایه
                              انتخابی اجرا شود.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

/** @alias */
export default AiStudio;
