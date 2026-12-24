import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Code2, Pause, Play, RefreshCw, RotateCcw, X } from "lucide-react";
import {
  SHADERS,
  SHADER_CATEGORY_LABEL,
  VERTEX_SHADER,
  SHADER_PRELUDE,
  shaderSource,
  type ShaderCategory,
} from "../engines/shaderLab";
import { ShaderSurface } from "../components/ShaderSurface";
import { usePersisted } from "../lib/store";
import { saveKit, saveText } from "../lib/download";
import { Badge, CodeBlock, CopyButton, Panel, SearchField, cn } from "../ui/kit";
import { RotaryKnob } from "../ui/RotaryKnob";
import { DownloadButton } from "../ui/DownloadButton";
import { faNum } from "../lib/format";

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
  mouseMode: number;
  glyphText: string;
  glyphFont: string;
  paused: boolean;
  interactive: boolean;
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
  mouseMode: 0,
  glyphText: "نور خط جان کد رمز هکر ۰ ۱ ۲ ۳ ۴ ۵ ۶ ۷ ۸ ۹",
  glyphFont: '"Vazirmatn", "Hasti", sans-serif',
  paused: false,
  interactive: true,
};

const MOUSE_PHYSICS_MODES: { id: number; label: string }[] = [
  { id: 0, label: "عدسی محدب" },
  { id: 1, label: "گرداب جذب‌کننده" },
  { id: 2, label: "دفع مغناطیسی" },
  { id: 3, label: "موج آب" },
  { id: 4, label: "سیاهچاله جاذبه" },
  { id: 5, label: "پراکندگی ذرات" },
  { id: 6, label: "ذره‌بین دقیق" },
  { id: 7, label: "شکست منشور" },
  { id: 8, label: "توربولانس سیال" },
  { id: 9, label: "تقارن آینه‌ای" },
  { id: 10, label: "کشش کشسان" },
  { id: 11, label: "مدار چرخشی" },
  { id: 12, label: "موج شوک" },
  { id: 13, label: "موزاییک موضعی" },
];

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

/* ------------------------------------------------------------- custom SVGs */

/** Bespoke animated SVG prism/wave emblem for GPU Shader Lab header. */
const ShaderPrismLogo: React.FC<{ active?: boolean }> = ({ active = false }) => {
  const reduced = useReducedMotion();
  return (
    <span
      aria-hidden="true"
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-gradient-to-b from-cyan-400/15 via-violet-500/10 to-transparent shadow-[0_0_24px_-8px_rgba(82,166,159,0.85)]"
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
          stroke="#52A69F"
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
        <circle cx="18" cy="18" r="2.2" fill="#C97A8A" />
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
  const [headerHover, setHeaderHover] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"stage" | "settings" | "list">("stage");

  const reduced = useReducedMotion();
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const sourceTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeModalBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasSourceOpenRef = useRef(false);

  const shader = SHADERS.find((x) => x.id === pick.id) ?? SHADERS[0];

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
          mouseMode={s.mouseMode ?? 0}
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
          <div
            role="group"
            aria-label="حالت آمادهٔ حروف و فونت شیدر"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-black/50 p-0.5"
          >
            {[
              {
                id: "calligraphy",
                label: "خوشنویسی و هنری",
                font: '"IranNastaliq", serif',
                text: "نور خط جان حق هو لا موج روح",
              },
              {
                id: "modern",
                label: "تایپوگرافی مدرن",
                font: '"Vazirmatn", "Hasti", sans-serif',
                text: "",
              },
              {
                id: "cyber",
                label: "کد و سایبری",
                font: '"Vazir Code", monospace',
                text: "کد رمز هکر صفر یک شبکه نود ۰ ۱",
              },
            ].map((mode) => {
              const active =
                (s.glyphFont ?? DEFAULT.glyphFont) === mode.font &&
                (s.glyphText ?? DEFAULT.glyphText) === mode.text;
              const fontMatched = (s.glyphFont ?? DEFAULT.glyphFont) === mode.font;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active || fontMatched}
                  onClick={() => set({ glyphFont: mode.font, glyphText: mode.text })}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[10.5px] font-semibold transition-all",
                    active
                      ? "bg-[color:var(--accent)]/20 text-white ring-1 ring-inset ring-[color:var(--accent)]/45"
                      : fontMatched
                        ? "bg-white/[0.07] text-zinc-100"
                        : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  )}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Panel>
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
          accent="#52A69F"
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
          accent="#C97A8A"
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
          accent="#9D8BBF"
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

  /* Standalone Horizontal Scrollable Strip: 14 Interactive WebGL Cursor Physics Modes */
  const mousePhysicsStrip = (
    <div
      role="group"
      aria-label="فیزیک حرکت موس روی شیدر"
      className="flex items-center gap-2.5 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#090B12]/92 px-3 py-2 shadow-[0_12px_30px_-18px_rgba(0,0,0,0.85)]"
    >
      <div className="flex shrink-0 items-center gap-1.5 border-e border-white/[0.08] pe-2.5">
        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#52A69F]" />
        <span className="whitespace-nowrap text-[11px] font-bold text-zinc-200">
          فیزیک حرکت موس
        </span>
      </div>

      <div
        dir="rtl"
        className="flex min-w-0 flex-1 snap-x snap-proximity items-center gap-1.5 overflow-x-auto pb-0.5 studio-scroll"
        style={{
          maskImage:
            "linear-gradient(to right, transparent, #000 16px, #000 calc(100% - 16px), transparent)",
        }}
      >
        {MOUSE_PHYSICS_MODES.map((m) => {
          const active = (s.mouseMode ?? 0) === m.id;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => set({ mouseMode: m.id, interactive: true })}
              className={cn(
                "shrink-0 snap-center whitespace-nowrap rounded-xl border px-3 py-1.5 text-[10.5px] font-medium transition-all",
                active
                  ? "border-cyan-400/60 bg-cyan-400/18 font-bold text-white shadow-[0_6px_16px_-8px_rgba(82,166,159,0.7)]"
                  : "border-white/[0.07] bg-white/[0.025] text-zinc-400 hover:border-white/20 hover:text-zinc-100"
              )}
            >
              {m.label}
            </button>
          );
        })}
      </div>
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
                  "group relative flex w-[188px] min-w-[188px] shrink-0 snap-center flex-col items-start justify-center gap-1 rounded-2xl border px-3.5 py-3 text-start transition-all duration-200 will-change-transform",
                  active
                    ? "scale-[1.02] border-cyan-400/65 bg-gradient-to-b from-cyan-400/[0.15] to-[#0A0C12] shadow-[0_14px_34px_-14px_rgba(82,166,159,0.65)]"
                    : "border-white/[0.08] bg-[#0B0E16]/85 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.05]"
                )}
              >
                <span className="block w-full truncate text-[12.5px] font-bold text-zinc-100 group-hover:text-white">
                  {item.nameFa}
                </span>
                <span className="block w-full truncate text-[10px] leading-relaxed text-zinc-400">
                  {item.descFa}
                </span>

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

  /* ----------------------------------------------------------------- shell */

  return (
    <div className="flex min-h-0 flex-col gap-3 desk:h-full">
      {/* Clean Bespoke Header with Animated Prism SVG Logo */}
      <header
        onMouseEnter={() => setHeaderHover(true)}
        onMouseLeave={() => setHeaderHover(false)}
        className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-gradient-to-l from-[#0C1520]/92 via-[#090B13]/92 to-[#0A0C14]/92 px-4 py-2.5 shadow-[0_12px_36px_-22px_rgba(82,166,159,0.45)] backdrop-blur-xl"
      >
        <div className="flex min-w-0 items-center gap-3">
          <ShaderPrismLogo active={headerHover || !s.paused} />
          <h1 className="font-hasti truncate text-[20px] font-extrabold leading-snug text-white sm:text-[24px]">
            آزمایشگاه شیدر و گرافیک GPU
          </h1>
        </div>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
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

          <motion.button
            type="button"
            whileHover={reduced ? undefined : { rotate: -180 }}
            whileTap={reduced ? undefined : { scale: 0.9 }}
            transition={{ type: "spring", stiffness: 320, damping: 20 }}
            onClick={() => reset()}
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
        {[
          { id: "stage", label: "بوم شیدر" },
          { id: "settings", label: "کنترلرهای GPU" },
          { id: "list", label: "کتابخانه شیدر" },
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

      {/* Main Studio Grid: Right Stage + Left 8-Knob Settings + Bottom Carousel */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto studio-scroll">
        <div className="grid grid-cols-1 gap-3 desk:grid-cols-12">
          <section
            data-rail="stage"
            className={cn("min-w-0 desk:col-span-5", mobileTab !== "stage" && "hidden desk:block")}
          >
            {shaderStage}
          </section>

          <section
            data-rail="settings"
            className={cn(
              "min-w-0 desk:col-span-7",
              mobileTab !== "settings" && "hidden desk:block"
            )}
          >
            {shaderSettings}
          </section>
        </div>

        <section className={cn("min-w-0", mobileTab !== "stage" && "hidden desk:block")}>
          {mousePhysicsStrip}
        </section>

        <section
          data-rail="list"
          className={cn("min-w-0", mobileTab !== "list" && "hidden desk:block")}
        >
          {shaderList}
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
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[radial-gradient(100%_150%_at_100%_0%,rgba(82,166,159,0.14),transparent_70%)] px-4 py-3.5">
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
