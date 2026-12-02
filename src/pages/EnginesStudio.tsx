import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BadgeCheck,
  Check,
  Code2,
  Gauge,
  Languages,
  Layers,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Type,
  X,
} from "lucide-react";
import {
  SHADERS,
  SHADER_CATEGORY_LABEL,
  VERTEX_SHADER,
  SHADER_PRELUDE,
  shaderSource,
  type ShaderCategory,
} from "../engines/shaderLab";
import { auditPersianCopy, auditRtlMotionCode } from "../engines/persianEngines";
import { ShaderSurface } from "../components/ShaderSurface";
import { usePersisted } from "../lib/store";
import { saveKit, saveText } from "../lib/download";
import { Badge, CodeBlock, CopyButton, Panel, SearchField, Segmented, cn } from "../ui/kit";
import { RotaryKnob } from "../ui/RotaryKnob";
import { DownloadButton } from "../ui/DownloadButton";
import { faNum } from "../lib/format";
import { useToast } from "../ui/Toast";

/* --------------------------------------------------------------- settings */

interface ShaderSettings {
  speed: number;
  scale: number;
  hue: number;
  warp: number;
  grain: number;
  lens: number;
  chroma: number;
  vignette: number;
  glyphText: string;
  glyphFont: string;
  paused: boolean;
  interactive: boolean;
  mode: "shader" | "rtl";
}

const DEFAULT: ShaderSettings = {
  speed: 0.45,
  scale: 1.2,
  hue: 0.4,
  warp: 1.1,
  grain: 0.35,
  lens: 0.55,
  chroma: 0.35,
  vignette: 35,
  glyphText: "نور خط جان کد رمز هکر ۰ ۱ ۲ ۳ ۴ ۵ ۶ ۷ ۸ ۹",
  glyphFont: '"Vazirmatn", "Hasti", sans-serif',
  paused: false,
  interactive: true,
  mode: "shader",
};

const CATEGORY_ORDER: (ShaderCategory | "all")[] = [
  "all",
  "hacker",
  "gradient",
  "noise",
  "geometric",
  "liquid",
  "retro",
];

const SHADER_PRESETS: {
  key: string;
  label: string;
  patch: Partial<ShaderSettings>;
}[] = [
  {
    key: "calm",
    label: "آرام",
    patch: { speed: 0.18, grain: 0.15, warp: 0.65, lens: 0.4, chroma: 0.2 },
  },
  {
    key: "energetic",
    label: "پرانرژی",
    patch: { speed: 1.15, grain: 0.45, warp: 1.9, lens: 0.85, chroma: 0.65 },
  },
  {
    key: "neon",
    label: "نئون",
    patch: { hue: 0.82, grain: 0.12, scale: 2.1, chroma: 0.9, vignette: 45 },
  },
  {
    key: "pure-lens",
    label: "عدسی خالص",
    patch: { lens: 1.25, chroma: 0.95, vignette: 40, grain: 0.08, interactive: true },
  },
];

const SAMPLE_CODE = `export function PriceCard({ amount }: { amount: number }) {
  return (
    <div dir="ltr" className="space-x-3 ml-4 border-l border-white/10 rounded-l-xl pr-2">
      <ArrowLeft className="h-4 w-4" />
      <div className="text-left uppercase tracking-widest">قیمت ويژه</div>
      <span>{amount} تومان</span>
      <div>می خواهم بخرم</div>
    </div>
  );
}`;

const RTL_PRESETS = [
  {
    id: "broken",
    label: "کد پر از باگ RTL",
    code: SAMPLE_CODE,
  },
  {
    id: "mixed",
    label: "ترکیب فارسی و لاتین",
    code: `const stats = { users: 12480 };\nexport const Stats = () => (\n  <section className="flex px-4">\n    <h3>کاربران فعال: {stats.users}</h3>\n    <span className="text-right">API v2 — 99.9%</span>\n  </section>\n);`,
  },
  {
    id: "clean",
    label: "نسخه پاک‌شده",
    code: `export function PriceCard({ amount }: { amount: number }) {
  return (
    <div className="flex items-center gap-3 ps-4 border-s border-white/10 rounded-s-xl pe-2">
      <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
      <div className="text-start">قیمت ویژه</div>
      <span>{faNum(amount)} تومان</span>
      <div>می‌خواهم بخرم</div>
    </div>
  );
}`,
  },
];

const SAMPLE_COPY = `قیمت ويژه 129000 تومان ، براي كاربري كه مي خواهد سريع خريد كند . ميزان تخفيف 15 درصد است.`;

/* ------------------------------------------------------------- custom SVGs */

/** Bespoke animated SVG prism/wave emblem for GPU Shader Lab header. */
const ShaderPrismLogo: React.FC<{ active?: boolean }> = ({ active = false }) => {
  const reduced = useReducedMotion();
  return (
    <span
      aria-hidden="true"
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-gradient-to-b from-cyan-400/15 via-violet-500/10 to-transparent shadow-[0_0_24px_-8px_rgba(34,211,238,0.85)]"
    >
      <svg viewBox="0 0 36 36" fill="none" className="h-6 w-6 overflow-visible">
        <motion.polygon
          points="18,4 31,27 5,27"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinejoin="round"
          animate={
            reduced
              ? undefined
              : active
                ? { scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85] }
                : { scale: 1, opacity: 0.92 }
          }
          transition={{ duration: 1.6, repeat: active && !reduced ? Infinity : 0 }}
          style={{ originX: "18px", originY: "19px" }}
        />
        <motion.path
          d="M 4 19 Q 11 13, 18 19 T 32 19"
          stroke="#22D3EE"
          strokeWidth="1.8"
          strokeLinecap="round"
          animate={reduced ? undefined : active ? { scaleY: [1, -1, 1] } : { scaleY: 1 }}
          transition={{
            duration: 1.8,
            repeat: active && !reduced ? Infinity : 0,
            ease: "easeInOut",
          }}
          style={{ originX: "18px", originY: "19px" }}
        />
        <circle cx="18" cy="18" r="2.2" fill="#F472B6" />
      </svg>
    </span>
  );
};

/* ------------------------------------------------------------------ studio */

export const EnginesStudio: React.FC = () => {
  const [s, set, reset] = usePersisted<ShaderSettings>("studio-shaders", DEFAULT);
  const [pick, setPick] = usePersisted<{ id: string; hue: number }>("studio-shaders-pick", {
    id: SHADERS[0].id,
    hue: SHADERS[0].preset.hue,
  });
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<ShaderCategory | "all">("all");
  const [code, setCode] = useState(SAMPLE_CODE);
  const [copyText, setCopyText] = useState(SAMPLE_COPY);
  const [toastState, setToastState] = useState<string | null>(null);
  const [headerHover, setHeaderHover] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"stage" | "settings" | "list">("stage");

  const toast = useToast();
  const reduced = useReducedMotion();
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const sourceTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeModalBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasSourceOpenRef = useRef(false);

  const shader = SHADERS.find((x) => x.id === pick.id) ?? SHADERS[0];
  const mode = s.mode === "rtl" ? "rtl" : "shader";

  const speedVal = s.speed ?? DEFAULT.speed;
  const scaleVal = s.scale ?? DEFAULT.scale;
  const hueVal = s.hue ?? DEFAULT.hue;
  const warpVal = s.warp ?? DEFAULT.warp;
  const grainVal = s.grain ?? DEFAULT.grain;
  const lensVal = s.lens ?? DEFAULT.lens;
  const chromaVal = s.chroma ?? DEFAULT.chroma;
  const vignetteVal = s.vignette ?? DEFAULT.vignette;

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return SHADERS.filter((x) => {
      const hay = `${x.nameFa} ${x.nameEn} ${x.descFa} ${x.id}`.toLowerCase();
      return (cat === "all" || x.category === cat) && (!term || hay.includes(term));
    });
  }, [q, cat]);

  const countFor = useCallback(
    (c: ShaderCategory | "all") =>
      c === "all" ? SHADERS.length : SHADERS.filter((x) => x.category === c).length,
    []
  );

  const audit = useMemo(() => auditRtlMotionCode(code), [code]);
  const fixedAudit = useMemo(() => auditRtlMotionCode(audit.fixedCode), [audit.fixedCode]);
  const copyAudit = useMemo(() => auditPersianCopy(copyText), [copyText]);
  const critical = audit.issues.filter((i) => i.severity === "critical").length;

  const glslSourceText = useMemo(() => shaderSource(shader), [shader]);

  // W3C APG Modal focus management & Escape key close
  useEffect(() => {
    if (sourceOpen) {
      wasSourceOpenRef.current = true;
      const frame = requestAnimationFrame(() => {
        closeModalBtnRef.current?.focus();
      });
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          setSourceOpen(false);
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("keydown", onKeyDown);
      };
    } else if (wasSourceOpenRef.current) {
      wasSourceOpenRef.current = false;
      sourceTriggerRef.current?.focus();
    }
  }, [sourceOpen]);

  const selectShader = useCallback(
    (id: string, switchToStageOnMobile = true) => {
      const target = SHADERS.find((x) => x.id === id);
      if (!target) return;
      setPick({ id, hue: target.preset.hue });
      set({
        speed: target.preset.speed,
        scale: target.preset.scale,
        warp: target.preset.warp,
        hue: target.preset.hue,
      });
      if (switchToStageOnMobile) {
        setMobileTab("stage");
      }
    },
    [set, setPick]
  );

  const handleCarouselKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (filtered.length === 0) return;
    const activeIdx = Math.max(
      0,
      filtered.findIndex((item) => item.id === shader.id)
    );
    let nextIdx = -1;
    // In RTL: ArrowLeft advances visually left (next card), ArrowRight goes back (prev card)
    if (e.key === "ArrowLeft") {
      nextIdx = (activeIdx + 1) % filtered.length;
    } else if (e.key === "ArrowRight") {
      nextIdx = (activeIdx - 1 + filtered.length) % filtered.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = filtered.length - 1;
    }
    if (nextIdx >= 0) {
      e.preventDefault();
      const target = filtered[nextIdx];
      selectShader(target.id, false);
      const card = scrollerRef.current?.querySelector<HTMLButtonElement>(
        `[data-shader-id="${target.id}"]`
      );
      card?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        inline: "center",
        block: "nearest",
      });
      card?.focus();
    }
  };

  const downloadGlsl = () => {
    saveText(glslSourceText, `${shader.id}.frag`, "text/plain;charset=utf-8");
    return true;
  };

  const downloadKit = async () =>
    saveKit(`rtl-shader-${shader.id}`, [
      { name: `${shader.id}.frag`, content: glslSourceText },
      { name: "vertex.vert", content: VERTEX_SHADER },
      { name: "prelude.glsl", content: SHADER_PRELUDE },
      {
        name: "ShaderSurface.tsx",
        content: `import { ShaderSurface } from "@/components/ShaderSurface";
import { SHADERS } from "@/engines/shaderLab";

const def = SHADERS.find((s) => s.id === "${shader.id}")!;

export const Live = () => (
  <div className="h-80 w-full overflow-hidden rounded-2xl">
    <ShaderSurface
      def={def}
      speed={${speedVal}}
      scale={${scaleVal}}
      hue={${hueVal}}
      warp={${warpVal}}
      grain={${grainVal}}
      lens={${lensVal}}
      chroma={${chromaVal}}
      vignette={${(vignetteVal / 100).toFixed(2)}}
      interactive
    />
  </div>
);`,
      },
      {
        name: "README.txt",
        content: `RTL Motion Lab — ${shader.nameFa} (${shader.nameEn})
${"=".repeat(48)}
${shader.descFa}

uniforms:
  u_time        زمان (ثانیه)
  u_res         اندازه بوم
  u_speed       ${speedVal}
  u_scale       ${scaleVal}
  u_hue         ${hueVal}
  u_warp        ${warpVal}
  u_grain       ${grainVal}
  u_lens        ${lensVal}
  u_chroma      ${chromaVal}
  u_vignette    ${(vignetteVal / 100).toFixed(2)}
  u_mouse       موقعیت اشاره‌گر (-1..1)
  u_mouseActive وضعیت نرم‌شده حضور موس (0..1)
  u_accent      رنگ اکسنت پلتفرم
`,
      },
    ]);

  const downloadAudit = () => {
    const md = [
      "# گزارش ممیزی RTL",
      "",
      `امتیاز: ${audit.score}/100`,
      `یافته‌ها: ${audit.issues.length} (${critical} بحرانی)`,
      "",
      "## یافته‌ها",
      ...audit.issues.map(
        (i) =>
          `- [${i.severity === "critical" ? "x" : " "}] ${i.titleFa}\n  - قاعده: ${i.rule}\n  - نمونه: \`${i.match}\`\n  - اصلاح: ${i.fixFa}`
      ),
      "",
      "## کد اصلاح‌شده",
      "```tsx",
      audit.fixedCode,
      "```",
      "",
      `## بازرسی دوباره: امتیاز ${fixedAudit.score}/100`,
      ...fixedAudit.issues.map(
        (i) => `- ${i.severity === "critical" ? "🔴" : "🟡"} ${i.titleFa} → ${i.fixFa}`
      ),
      "",
      "## ممیزی متن",
      ...copyAudit.issues.map((i) => `- ${i.titleFa} → ${i.fixFa}`),
      "",
      copyAudit.cleaned,
    ].join("\n");
    saveText(md, "rtl-audit.md", "text/markdown;charset=utf-8");
    return true;
  };

  const copyFix = async () => {
    try {
      await navigator.clipboard.writeText(audit.fixedCode);
      setToastState("کد اصلاح‌شده کپی شد");
      setTimeout(() => setToastState(null), 1600);
    } catch {
      toast.push("کپی ممکن نشد", { tone: "error" });
    }
  };

  /* ----------------------------------------------------------------- stage */

  const shaderStage = (
    <Panel padded={false} className="overflow-hidden rounded-[22px]">
      <div className="relative h-[280px] w-full sm:h-[340px] desk:h-[404px]">
        <ShaderSurface
          def={shader}
          speed={speedVal}
          scale={scaleVal}
          hue={hueVal}
          warp={warpVal}
          grain={grainVal}
          lens={lensVal}
          chroma={chromaVal}
          vignette={vignetteVal / 100}
          paused={s.paused}
          interactive={s.interactive}
          glyphText={s.glyphText}
          glyphFont={s.glyphFont}
          className="absolute inset-0"
        />

        <button
          type="button"
          onClick={() => set({ paused: !s.paused })}
          aria-pressed={s.paused}
          aria-label={s.paused ? "پخش شیدر" : "توقف شیدر"}
          className="absolute top-3 end-3 z-10 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/55 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-100 backdrop-blur-md transition-colors hover:border-[color:var(--accent)]/50 hover:bg-black/75 hover:text-white"
        >
          {s.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          <span>{s.paused ? "پخش" : "توقف"}</span>
        </button>
      </div>

      {shader.category === "hacker" && (
        <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] bg-black/45 px-3 py-2">
          <input
            type="text"
            value={s.glyphText ?? DEFAULT.glyphText}
            onChange={(e) => set({ glyphText: e.target.value })}
            dir="rtl"
            aria-label="حروف و واژه‌های ماتریکس فارسی"
            placeholder="حروف یا واژه‌های فارسی برای باران ماتریکس…"
            className="min-w-[170px] flex-1 rounded-lg border border-white/[0.08] bg-black/60 px-2.5 py-1 text-[11.5px] text-zinc-200 outline-none focus:border-[color:var(--accent)]/50"
          />
          <div className="flex flex-wrap items-center gap-1">
            {[
              { label: "الفبا", text: "" },
              { label: "نور و خط", text: "نور خط جان حق هو لا موج روح" },
              { label: "هکری", text: "کد رمز هکر صفر یک شبکه نود ۰ ۱" },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => set({ glyphText: p.text })}
                className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-[10px] text-zinc-300 transition-colors hover:border-[color:var(--accent)]/45 hover:text-white"
              >
                {p.label}
              </button>
            ))}
          </div>
          <Segmented
            size="sm"
            value={s.glyphFont ?? DEFAULT.glyphFont}
            onChange={(v) => set({ glyphFont: v })}
            options={[
              { value: '"Vazirmatn", "Hasti", sans-serif', label: "وزیرمتن" },
              { value: '"IranNastaliq", serif', label: "نستعلیق" },
              { value: '"Vazir Code", monospace', label: "کد" },
            ]}
          />
        </div>
      )}
    </Panel>
  );

  const rtlStage = (
    <div className="space-y-3">
      <Panel padded={false} className="overflow-hidden rounded-[22px]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <h2 className="font-hasti text-[17px] text-white">ممیزی RTL و متن فارسی</h2>
            <Badge tone={critical ? "danger" : "success"}>{faNum(audit.issues.length)} یافته</Badge>
          </div>
          <div className="flex items-center gap-1.5">
            <CopyButton text={audit.fixedCode} label="کپی اصلاح" compact />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-px bg-white/[0.04]">
          {[
            {
              k: "امتیاز",
              v: faNum(audit.score),
              tone:
                audit.score > 70
                  ? "text-emerald-300"
                  : audit.score > 40
                    ? "text-amber-300"
                    : "text-rose-300",
            },
            { k: "بحرانی", v: faNum(critical), tone: "text-rose-300" },
            { k: "هشدار", v: faNum(audit.issues.length - critical), tone: "text-amber-300" },
          ].map((m) => (
            <div key={m.k} className="bg-[#0D0D10] px-3 py-2 text-center">
              <div className="text-[10px] text-zinc-500">{m.k}</div>
              <div className={cn("font-numeric text-[20px] font-bold", m.tone)}>{m.v}</div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title="کد خودت را بچسبان"
        subtitle="لحظه‌ای تحلیل می‌شود"
        actions={<Badge>{faNum(code.length)} کاراکتر</Badge>}
      >
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          dir="ltr"
          spellCheck={false}
          aria-label="کد TSX برای ممیزی RTL"
          rows={7}
          className="w-full resize-y rounded-xl border border-white/[0.08] bg-black/50 p-2.5 font-mono text-[11px] leading-relaxed text-zinc-200 outline-none focus:border-[color:var(--accent)]/50"
        />
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {RTL_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setCode(p.code)}
              className="rounded-lg border border-white/[0.08] px-2.5 py-1 text-[10.5px] text-zinc-400 transition-colors hover:border-white/20 hover:text-white"
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={copyFix}
            className="ms-auto inline-flex items-center gap-1 rounded-lg bg-[color:var(--accent)] px-2.5 py-1 text-[10.5px] font-bold text-black"
          >
            <Check className="h-3 w-3" />
            {toastState ?? "کپی نسخه اصلاح‌شده"}
          </button>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Panel title="قبل" subtitle="کد فعلی">
          <CodeBlock code={code} language="tsx" maxLines={10} />
        </Panel>
        <Panel
          title="بعد"
          subtitle={`اصلاح خودکار ${faNum(audit.issues.length)} مورد · بازرسی دوباره ${faNum(fixedAudit.issues.length)} یافته`}
          actions={
            <Badge tone={fixedAudit.issues.length ? "accent" : "success"}>
              {faNum(fixedAudit.score)}/۱۰۰
            </Badge>
          }
        >
          <CodeBlock code={audit.fixedCode} language="tsx" maxLines={10} />
        </Panel>
      </div>

      <Panel title="ممیزی متن فارسی" subtitle="نیم‌فاصله، حروف عربی، ارقام و علائم">
        <textarea
          value={copyText}
          onChange={(e) => setCopyText(e.target.value)}
          aria-label="متن فارسی برای ممیزی نگارشی"
          rows={2}
          className="w-full resize-y rounded-xl border border-white/[0.08] bg-black/50 p-2.5 text-[12px] leading-relaxed text-zinc-200 outline-none focus:border-[color:var(--accent)]/50"
        />
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2">
            <div className="mb-1 flex items-center gap-1 text-[10px] text-zinc-500">
              <Type className="h-3 w-3" /> نسخه استاندارد
            </div>
            <p className="text-[11.5px] leading-relaxed text-zinc-200">{copyAudit.cleaned}</p>
          </div>
          <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2">
            <div className="mb-1 flex items-center gap-1 text-[10px] text-zinc-500">
              <Languages className="h-3 w-3" /> {faNum(copyAudit.issues.length)} نکته
            </div>
            <ul className="space-y-1 text-[10.5px] text-zinc-400">
              {copyAudit.issues.map((i) => (
                <li key={i.id}>• {i.titleFa}</li>
              ))}
              {copyAudit.issues.length === 0 && <li className="text-emerald-300">متن تمیز است</li>}
            </ul>
          </div>
        </div>
      </Panel>
    </div>
  );

  /* -------------------------------------------------------------- settings */

  const shaderSettings = (
    <Panel
      title={
        <span className="flex items-center gap-2">
          <span className="truncate">{shader.nameFa}</span>
          <Badge tone="accent">{SHADER_CATEGORY_LABEL[shader.category]}</Badge>
        </span>
      }
      subtitle={shader.descFa}
      actions={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => set({ interactive: !s.interactive })}
            aria-pressed={s.interactive}
            className={cn(
              "rounded-lg border px-2 py-1 text-[10.5px] font-medium transition-colors",
              s.interactive
                ? "border-cyan-400/45 bg-cyan-400/12 text-cyan-200"
                : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-200"
            )}
          >
            عدسی موس
          </button>
          <button
            type="button"
            onClick={() =>
              set({
                speed: shader.preset.speed,
                scale: shader.preset.scale,
                warp: shader.preset.warp,
                hue: shader.preset.hue,
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[10.5px] text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
          >
            <RefreshCw className="h-3 w-3" />
            <span>پیش‌فرض شیدر</span>
          </button>
        </div>
      }
      className="h-full rounded-[22px]"
    >
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <RotaryKnob
          label="سرعت زمان"
          value={speedVal}
          min={0}
          max={2}
          step={0.05}
          defaultValue={DEFAULT.speed}
          unit="×"
          size="sm"
          format={(v) => faNum(v.toFixed(2))}
          onChange={(v) => set({ speed: v })}
        />
        <RotaryKnob
          label="مقیاس بافت"
          value={scaleVal}
          min={0.4}
          max={4}
          step={0.05}
          defaultValue={DEFAULT.scale}
          size="sm"
          format={(v) => faNum(v.toFixed(2))}
          onChange={(v) => set({ scale: v })}
        />
        <RotaryKnob
          label="چرخ طیف رنگ"
          value={hueVal}
          min={0}
          max={1}
          step={0.01}
          defaultValue={DEFAULT.hue}
          unit="°"
          size="sm"
          format={(v) => faNum(Math.round(v * 360))}
          onChange={(v) => set({ hue: v })}
        />
        <RotaryKnob
          label="قدرت اعوجاج"
          value={warpVal}
          min={0}
          max={3}
          step={0.05}
          defaultValue={DEFAULT.warp}
          size="sm"
          format={(v) => faNum(v.toFixed(2))}
          onChange={(v) => set({ warp: v })}
        />
        <RotaryKnob
          label="قدرت عدسی موس"
          value={lensVal}
          min={0}
          max={1.5}
          step={0.05}
          defaultValue={DEFAULT.lens}
          accent="#22D3EE"
          size="sm"
          format={(v) => faNum(v.toFixed(2))}
          onChange={(v) => set({ lens: v })}
        />
        <RotaryKnob
          label="پراکندگی کروماتیک"
          value={chromaVal}
          min={0}
          max={1.5}
          step={0.05}
          defaultValue={DEFAULT.chroma}
          accent="#F472B6"
          size="sm"
          format={(v) => faNum(v.toFixed(2))}
          onChange={(v) => set({ chroma: v })}
        />
        <RotaryKnob
          label="زبره فیلم"
          value={grainVal}
          min={0}
          max={1.5}
          step={0.05}
          defaultValue={DEFAULT.grain}
          accent="#A78BFA"
          size="sm"
          format={(v) => faNum(v.toFixed(2))}
          onChange={(v) => set({ grain: v })}
        />
        <RotaryKnob
          label="وینیت اپتیکال"
          value={vignetteVal}
          min={0}
          max={100}
          step={5}
          defaultValue={DEFAULT.vignette}
          unit="%"
          accent="#F59E0B"
          size="sm"
          format={(v) => faNum(Math.round(v))}
          onChange={(v) => set({ vignette: v })}
        />
      </div>

      {/* Compact Presets Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
        <span className="text-[11px] font-medium text-zinc-400">چینش‌های سریع:</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {SHADER_PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => set(p.patch)}
              className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-[11px] font-medium text-zinc-200 transition-colors hover:border-[color:var(--accent)]/45 hover:bg-[color:var(--accent)]/12 hover:text-white"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );

  const rtlSettings = (
    <div className="space-y-3">
      <Panel title="قواعد فعال" className="rounded-[22px]">
        <ul className="space-y-1.5 text-[10.5px] text-zinc-400">
          {[
            "فاصله و گوشه منطقی (ms/me/ps/pe، border-s/e)",
            'split("") و اتصال حروف فارسی',
            "tracking و letter-spacing در خط متصل",
            "انیمیشن layout در برابر GPU transform",
            "space-x در چیدمان RTL",
            "حروف عربی ي/ك و نیم‌فاصله می/نمی",
            'ارقام فارسی و ایزوله‌سازی dir="ltr"',
            "آینه‌سازی آیکون جهت‌دار",
          ].map((r) => (
            <li key={r} className="flex gap-1.5">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--accent)]" />
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="آمار لحظه‌ای" className="rounded-[22px]">
        <div className="grid grid-cols-2 gap-2">
          {[
            { k: "امتیاز", v: faNum(audit.score), i: Gauge },
            { k: "یافته کد", v: faNum(audit.issues.length), i: Layers },
            { k: "بحرانی", v: faNum(critical), i: ShieldCheck },
            { k: "نکته متن", v: faNum(copyAudit.issues.length), i: Languages },
          ].map((x) => (
            <div key={x.k} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5">
              <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                <x.i className="h-3 w-3" />
                <span>{x.k}</span>
              </div>
              <div className="font-numeric mt-0.5 text-[16px] font-bold text-zinc-100">{x.v}</div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );

  /* ------------------------------------------------------------------ list */

  const shaderList = (
    <Panel
      title="کتابخانه شیدر"
      actions={
        <Badge tone="accent">
          {faNum(filtered.length)} از {faNum(SHADERS.length)}
        </Badge>
      }
      className="overflow-hidden rounded-[22px]"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="w-full sm:w-56">
          <SearchField value={q} onChange={setQ} placeholder="جستجوی شیدر…" />
        </div>
        <div
          role="group"
          aria-label="فیلتر دسته‌بندی شیدرها"
          className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-1 studio-scroll"
        >
          {CATEGORY_ORDER.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              aria-pressed={cat === c}
              className={cn(
                "shrink-0 rounded-xl border px-2.5 py-1 text-[10.5px] font-medium whitespace-nowrap transition-colors",
                cat === c
                  ? "border-cyan-400/50 bg-cyan-400/15 text-white"
                  : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
              )}
            >
              <span>{c === "all" ? "همه" : SHADER_CATEGORY_LABEL[c]}</span>
              <span className="font-numeric ms-1 opacity-60">{faNum(countFor(c))}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div
          ref={scrollerRef}
          dir="rtl"
          role="region"
          tabIndex={0}
          onKeyDown={handleCarouselKeyDown}
          aria-label="کتابخانه شیدر؛ با کلیدهای چپ و راست یا اسکرول افقی حرکت کنید"
          className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-5 py-2 outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/45 studio-scroll"
          style={{
            perspective: "900px",
            maskImage:
              "linear-gradient(to right, transparent, #000 28px, #000 calc(100% - 28px), transparent)",
          }}
        >
          {filtered.map((item) => {
            const active = item.id === shader.id;
            return (
              <button
                key={item.id}
                type="button"
                data-shader-id={item.id}
                aria-pressed={active}
                onClick={() => selectShader(item.id, true)}
                className={cn(
                  "group relative flex w-[166px] min-w-[166px] shrink-0 snap-center flex-col items-start justify-between gap-2 rounded-2xl border p-2.5 text-start transition-all duration-200 will-change-transform",
                  active
                    ? "scale-[1.02] border-cyan-400/65 bg-gradient-to-b from-cyan-400/[0.15] to-[#0A0C12] shadow-[0_14px_34px_-14px_rgba(34,211,238,0.65)]"
                    : "border-white/[0.08] bg-[#0B0E16]/85 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.05]"
                )}
              >
                <div className="flex w-full items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-7 w-7 shrink-0 rounded-lg border border-white/15 shadow-inner"
                    style={{
                      background: `conic-gradient(from ${item.preset.hue * 360}deg, var(--accent), #22D3EE, #A78BFA, var(--accent))`,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-bold text-zinc-100 group-hover:text-white">
                      {item.nameFa}
                    </span>
                    <span className="block truncate font-mono text-[9px] text-zinc-500" dir="ltr">
                      <bdi dir="ltr">{item.nameEn}</bdi>
                    </span>
                  </div>
                </div>

                <div className="flex w-full items-center justify-between text-[9.5px] text-zinc-400">
                  <span>{SHADER_CATEGORY_LABEL[item.category]}</span>
                  <span className="font-numeric text-zinc-500">
                    {faNum(item.preset.speed.toFixed(2))}×
                  </span>
                </div>

                {active && (
                  <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-full bg-cyan-400" />
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="py-5 text-center text-[11px] text-zinc-500">شیدری با این عنوان پیدا نشد</p>
      )}
    </Panel>
  );

  const rtlList = (
    <Panel
      title="یافته‌های ممیزی"
      actions={
        <Badge tone={critical ? "danger" : "success"}>
          {faNum(audit.issues.length + copyAudit.issues.length)} مورد
        </Badge>
      }
      className="rounded-[22px]"
    >
      {audit.issues.length === 0 && copyAudit.issues.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3">
          <BadgeCheck className="h-5 w-5 text-emerald-400" />
          <p className="text-[12px] text-emerald-300">کد و متن فارسی کاملاً تمیز است</p>
        </div>
      ) : (
        <div className="flex gap-2.5 overflow-x-auto pb-1 studio-scroll">
          {audit.issues.map((issue) => (
            <div
              key={issue.id}
              className={cn(
                "w-[250px] shrink-0 rounded-xl border p-2.5",
                issue.severity === "critical"
                  ? "border-rose-500/25 bg-rose-500/[0.06]"
                  : "border-amber-500/20 bg-amber-500/[0.05]"
              )}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    issue.severity === "critical" ? "bg-rose-400" : "bg-amber-400"
                  )}
                />
                <span className="truncate text-[10.5px] font-semibold text-zinc-200">
                  {issue.rule}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-zinc-400">
                {issue.titleFa}
              </p>
              {issue.match && (
                <code
                  dir="ltr"
                  className="mt-1.5 block truncate rounded bg-black/45 px-1.5 py-0.5 font-mono text-[9px] text-zinc-300"
                >
                  {issue.match}
                </code>
              )}
            </div>
          ))}
          {copyAudit.issues.map((issue) => (
            <div
              key={issue.id}
              className="w-[230px] shrink-0 rounded-xl border border-white/[0.08] bg-white/[0.025] p-2.5"
            >
              <div className="text-[10.5px] font-semibold text-zinc-200">{issue.titleFa}</div>
              <p className="mt-1 text-[10px] leading-relaxed text-zinc-400">{issue.fixFa}</p>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );

  /* ----------------------------------------------------------------- shell */

  return (
    <div className="flex min-h-0 flex-col gap-3 desk:h-full">
      {/* Clean Bespoke Header with Animated Prism SVG Logo */}
      <header
        onMouseEnter={() => setHeaderHover(true)}
        onMouseLeave={() => setHeaderHover(false)}
        className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-gradient-to-l from-[#0C1520]/92 via-[#090B13]/92 to-[#0A0C14]/92 px-4 py-2.5 shadow-[0_12px_36px_-22px_rgba(34,211,238,0.45)] backdrop-blur-xl"
      >
        <div className="flex min-w-0 items-center gap-3">
          <ShaderPrismLogo active={headerHover || (!s.paused && mode === "shader")} />
          <h1 className="font-hasti truncate text-[20px] font-extrabold leading-snug text-white sm:text-[24px]">
            آزمایشگاه شیدر و گرافیک GPU
          </h1>
        </div>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="حالت استودیو"
            className="inline-flex items-center gap-1 rounded-xl border border-white/[0.09] bg-black/45 p-1"
          >
            <button
              type="button"
              onClick={() => {
                set({ mode: "shader" });
                setCat("all");
              }}
              aria-pressed={mode === "shader"}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors",
                mode === "shader"
                  ? "bg-cyan-400/18 text-white ring-1 ring-inset ring-cyan-400/40"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              <Sparkles className="h-3 w-3 text-cyan-300" />
              <span>شیدرها</span>
            </button>
            <button
              type="button"
              onClick={() => {
                set({ mode: "rtl" });
                setCat("all");
              }}
              aria-pressed={mode === "rtl"}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors",
                mode === "rtl"
                  ? "bg-[color:var(--accent)]/18 text-white ring-1 ring-inset ring-[color:var(--accent)]/40"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              <ShieldCheck className="h-3 w-3 text-[color:var(--accent)]" />
              <span>ممیزی کد RTL</span>
            </button>
          </div>

          {mode === "shader" ? (
            <>
              <motion.button
                ref={sourceTriggerRef}
                type="button"
                whileHover={reduced ? undefined : { y: -2 }}
                whileTap={reduced ? undefined : { scale: 0.96 }}
                onClick={() => setSourceOpen(true)}
                className="group inline-flex h-9 items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/12 px-3.5 text-[11.5px] font-bold text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-400/20 hover:text-white"
              >
                <Code2 className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-12" />
                <span>مشاهده سورس GLSL</span>
              </motion.button>

              <DownloadButton
                label="دانلود کیت"
                filename={`rtl-shader-${shader.id}.zip`}
                onDownload={downloadKit}
                variant="outline"
              />
            </>
          ) : (
            <DownloadButton
              label="دانلود گزارش"
              filename="rtl-audit.md"
              onDownload={downloadAudit}
              variant="outline"
            />
          )}

          <motion.button
            type="button"
            whileHover={reduced ? undefined : { rotate: -180 }}
            whileTap={reduced ? undefined : { scale: 0.9 }}
            transition={{ type: "spring", stiffness: 320, damping: 20 }}
            onClick={() => {
              reset();
              setCode(SAMPLE_CODE);
              setCopyText(SAMPLE_COPY);
            }}
            aria-label="بازنشانی تنظیمات"
            title="بازنشانی"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </motion.button>
        </div>
      </header>

      {/* Mobile 3-Tab Sheet Switcher */}
      <nav
        aria-label="پنل‌های استودیو"
        className="sticky top-14 z-20 flex shrink-0 items-center gap-1 rounded-2xl border border-white/[0.09] bg-[#090B12]/95 p-1 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.95)] backdrop-blur-xl lg:top-2 desk:hidden"
      >
        {(mode === "shader"
          ? [
              { id: "stage", label: "بوم شیدر" },
              { id: "settings", label: "کنترلرهای GPU" },
              { id: "list", label: "کتابخانه شیدر" },
            ]
          : [
              { id: "stage", label: "ویرایشگر ممیزی" },
              { id: "settings", label: "قواعد و آمار" },
              { id: "list", label: "یافته‌ها" },
            ]
        ).map((tab) => (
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

      {/* Main Studio Grid: Right Stage + Left 8-Knob Settings + Bottom Carousel */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto studio-scroll">
        <div className="grid grid-cols-1 gap-3 desk:grid-cols-12">
          <section
            data-rail="stage"
            className={cn("min-w-0 desk:col-span-5", mobileTab !== "stage" && "hidden desk:block")}
          >
            {mode === "shader" ? shaderStage : rtlStage}
          </section>

          <section
            data-rail="settings"
            className={cn(
              "min-w-0 desk:col-span-7",
              mobileTab !== "settings" && "hidden desk:block"
            )}
          >
            {mode === "shader" ? shaderSettings : rtlSettings}
          </section>
        </div>

        <section
          data-rail="list"
          className={cn("min-w-0", mobileTab !== "list" && "hidden desk:block")}
        >
          {mode === "shader" ? shaderList : rtlList}
        </section>
      </div>

      {/* W3C APG GLSL Source Modal */}
      <AnimatePresence>
        {sourceOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/72 p-3 backdrop-blur-md sm:p-6"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setSourceOpen(false);
            }}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="shader-source-title"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="flex max-h-[min(88dvh,760px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-cyan-400/30 bg-[#090B12] shadow-[0_32px_100px_-24px_rgba(0,0,0,0.96)]"
            >
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[radial-gradient(100%_150%_at_100%_0%,rgba(34,211,238,0.14),transparent_70%)] px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
                    <Code2 className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="shader-source-title" className="text-[13px] font-bold text-zinc-100">
                      سورس کامل GLSL ES 1.0 — {shader.nameFa}
                    </h2>
                    <p className="mt-0.5 text-[10.5px] text-zinc-400">
                      <bdi dir="ltr">{shader.nameEn}</bdi> · همان شیدر زنده روی کارت گرافیک
                    </p>
                  </div>
                </div>
                <button
                  ref={closeModalBtnRef}
                  type="button"
                  onClick={() => setSourceOpen(false)}
                  aria-label="بستن پنجره سورس GLSL"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <CopyButton text={glslSourceText} label="کپی GLSL" />
                  <Badge>{faNum(glslSourceText.split("\n").length)} خط</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <DownloadButton
                    compact
                    label="دانلود .frag"
                    filename={`${shader.id}.frag`}
                    onDownload={downloadGlsl}
                  />
                  <DownloadButton
                    compact
                    variant="solid"
                    label="دانلود کیت کامل"
                    filename={`rtl-shader-${shader.id}.zip`}
                    onDownload={downloadKit}
                  />
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 studio-scroll">
                <CodeBlock
                  code={glslSourceText}
                  language="glsl"
                  filename={`${shader.id}.frag`}
                  maxLines={36}
                />
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

/** @alias */
export default EnginesStudio;
