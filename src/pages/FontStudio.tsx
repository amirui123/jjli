import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Code2,
  RotateCcw,
  X,
} from "lucide-react";
import { PERSIAN_FONT_CATALOG, type PersianFontItem } from "../data/persianFontsCatalog";
import { fontFileFor, type FontFileInfo } from "../data/fontFiles";
import { usePersisted } from "../lib/store";
import { fetchAsBlob, saveKit, saveUrl } from "../lib/download";
import {
  Badge,
  CodeBlock,
  CopyButton,
  Panel,
  SearchField,
  Segmented,
  Slider,
  Toggle,
  cn,
} from "../ui/kit";
import { RotaryKnob } from "../ui/RotaryKnob";
import { DownloadButton } from "../ui/DownloadButton";
import { faNum } from "../lib/format";
import { soundEngine } from "../engines/soundEngine";

type Category = "all" | PersianFontItem["category"];

interface FontSettings {
  fontId: string;
  compareId: string;
  text: string;
  size: number;
  weight: number;
  lineHeight: number;
  tracking: number;
  wordSpacing: number;
  align: "start" | "center" | "end" | "justify";
  backdrop: "night" | "paper" | "ink" | "grid";
  color: "light" | "accent" | "warm" | "ink";
  kinetic: boolean;
  speed: number;
  stagger: number;
  ligatures: boolean;
  ss01: boolean;
  tabular: boolean;
  compare: boolean;
  gradAxis: number;
  glowRadius: number;
  strokeOutline: boolean;
  goldFoil: boolean;
  sizeAdjust: number;
  ascentOverride: number;
  exportTab: "css" | "tailwind" | "react" | "next";
}

const DEFAULT: FontSettings = {
  fontId: "hasti",
  compareId: "iran-nastaliq",
  text: "هنر، در جزئیاتی نهفته است که دیده نمی‌شوند",
  size: 58,
  weight: 700,
  lineHeight: 1.9,
  tracking: 0,
  wordSpacing: 0,
  align: "center",
  backdrop: "night",
  color: "light",
  kinetic: false,
  speed: 1,
  stagger: 0.06,
  ligatures: true,
  ss01: true,
  tabular: false,
  compare: false,
  gradAxis: 0,
  glowRadius: 0,
  strokeOutline: false,
  goldFoil: false,
  sizeAdjust: 98,
  ascentOverride: 90,
  exportTab: "css",
};

const CATEGORIES: { id: Category; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "nastaliq-calligraphy", label: "نستعلیق" },
  { id: "special-display", label: "هنری" },
  { id: "modern-ui", label: "مدرن" },
  { id: "code", label: "کد و هکری" },
  { id: "english-display", label: "لاتین" },
];

const SAMPLES = [
  { label: "شعر", text: "دوش دیدم که ملائک در میخانه زدند" },
  { label: "برند", text: "آزمایشگاه موشن فارسی — حرکت و تایپوگرافی" },
  { label: "کد هکری", text: "const cipher = (x: u32) => x !== 0x9E3779B9 ? x >>= 4 : 0;" },
  { label: "عدد", text: "۱٬۲۵۰٬۰۰۰ تومان — ۱۲۳۴۵۶۷۸۹۰" },
  { label: "تمام‌نویسی", text: "ابجد هوز حطی کلمن سعفص قرشت ثخذ ضظغ" },
  { label: "انگلیسی", text: "QUANTUM KINETIC TYPOGRAPHY — 60FPS" },
];

const pad = (n: number) => n.toFixed(2).replace(/\.00$/, "");

/** Bespoke animated SVG emblem for Font Atelier header. */
const FontAtelierLogo: React.FC<{ active?: boolean }> = ({ active = false }) => {
  const reduced = useReducedMotion();
  return (
    <span
      aria-hidden
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-gradient-to-b from-amber-400/15 via-amber-500/5 to-transparent shadow-[0_0_24px_-8px_rgba(232,179,58,0.85)]"
    >
      <svg viewBox="0 0 36 36" fill="none" className="h-6 w-6 overflow-visible">
        <motion.path
          d="M18 5L27 16L21 27H15L9 16L18 5Z"
          stroke="#F5C542"
          strokeWidth="1.6"
          strokeLinejoin="round"
          animate={
            reduced ? undefined : active ? { scale: 1.08, rotate: 6 } : { scale: 1, rotate: 0 }
          }
          style={{ originX: "18px", originY: "18px" }}
          transition={{ type: "spring", stiffness: 360, damping: 22 }}
        />
        <motion.line
          x1="18"
          y1="5"
          x2="18"
          y2="19"
          stroke="#FEF3C7"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <motion.circle
          cx="18"
          cy="19"
          r="2.1"
          fill="#F5C542"
          animate={reduced ? undefined : { scale: active ? [1, 1.35, 1] : 1 }}
          transition={{ duration: 0.45 }}
        />
        <motion.path
          d="M10 31.5H26"
          stroke="var(--accent)"
          strokeWidth="1.8"
          strokeLinecap="round"
          animate={reduced ? undefined : { pathLength: active ? [0.4, 1] : 1 }}
          transition={{ duration: 0.35 }}
        />
      </svg>
    </span>
  );
};

/** Bespoke animated kinetic-orbit icon for the Replay button matching Download pill styling. */
const KineticReplaySvg: React.FC<{ spin: boolean }> = ({ spin }) => (
  <svg viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5 overflow-visible" aria-hidden="true">
    <motion.path
      d="M16 10a6 6 0 1 1-1.76-4.24"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      animate={spin ? { rotate: 360 } : { rotate: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{ originX: "10px", originY: "10px" }}
    />
    <path
      d="M16.5 3.5V7H13"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="10" cy="10" r="1.7" fill="currentColor" />
  </svg>
);

/** Bespoke animated Palette + Align SVG icon for the bottom-right preview backdrop popover trigger. */
const StageDecorSvg: React.FC<{ open: boolean }> = ({ open }) => (
  <svg viewBox="0 0 22 22" fill="none" className="h-4.5 w-4.5 overflow-visible" aria-hidden="true">
    <motion.rect
      x="3"
      y="4"
      width="16"
      height="14"
      rx="4"
      stroke="currentColor"
      strokeWidth="1.5"
      animate={open ? { rotate: -6, scale: 1.04 } : { rotate: 0, scale: 1 }}
      style={{ originX: "11px", originY: "11px" }}
      transition={{ type: "spring", stiffness: 360, damping: 22 }}
    />
    <motion.circle
      cx="8"
      cy="9.5"
      r="1.7"
      fill="#F5C542"
      animate={open ? { scale: 1.25, x: -0.5 } : { scale: 1, x: 0 }}
    />
    <motion.circle
      cx="14"
      cy="9.5"
      r="1.7"
      fill="#38BDF8"
      animate={open ? { scale: 1.25, x: 0.5 } : { scale: 1, x: 0 }}
    />
    <path
      d="M7.5 14H14.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      opacity="0.85"
    />
  </svg>
);

/** Saves one real font file from /public/fonts. */
function downloadFont(font: PersianFontItem) {
  const file: FontFileInfo | null = fontFileFor(font.family);
  if (!file) return Promise.resolve(false);
  return saveUrl(file.url, file.file);
}

const FontStudio: React.FC = () => {
  const [s, set, reset] = usePersisted<FontSettings>("studio-fonts", DEFAULT);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category>("all");
  const [replay, setReplay] = useState(0);
  const [codeOpen, setCodeOpen] = useState(false);
  const [stagePopoverOpen, setStagePopoverOpen] = useState(false);
  const [headerHover, setHeaderHover] = useState(false);
  const [mobileTab, setMobileTab] = useState<"stage" | "settings" | "list">("stage");

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const compareScrollerRef = useRef<HTMLDivElement | null>(null);
  const stagePopoverRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!codeOpen) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCodeOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [codeOpen]);

  useEffect(() => {
    if (!stagePopoverOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (stagePopoverRef.current && !stagePopoverRef.current.contains(e.target as Node)) {
        setStagePopoverOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setStagePopoverOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [stagePopoverOpen]);

  const font = PERSIAN_FONT_CATALOG.find((f) => f.id === s.fontId) ?? PERSIAN_FONT_CATALOG[0];
  const compareFont =
    PERSIAN_FONT_CATALOG.find((f) => f.id === s.compareId) ?? PERSIAN_FONT_CATALOG[1];
  const file = fontFileFor(font.family);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return PERSIAN_FONT_CATALOG.filter((f) => {
      const inCat = cat === "all" || f.category === cat;
      const inTerm =
        !term ||
        f.nameFa.includes(term) ||
        f.nameEn.toLowerCase().includes(term) ||
        f.id.includes(term);
      return inCat && inTerm;
    });
  }, [q, cat]);

  const words = useMemo(() => s.text.split(/\s+/).filter(Boolean), [s.text]);

  /** 3D proximity / perspective depth coverflow on horizontal font strip(s). */
  const attachHorizontalDepth = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el || reduced) return () => {};
      const sync = () => {
        const containerRect = el.getBoundingClientRect();
        if (containerRect.width <= 0) return;
        const center = containerRect.left + containerRect.width / 2;
        const halfW = containerRect.width * 0.52;
        const cards = el.querySelectorAll<HTMLElement>("[data-font-id],[data-compare-font-id]");
        for (const card of cards) {
          const r = card.getBoundingClientRect();
          const cardCenter = r.left + r.width / 2;
          const dist = Math.min(1, Math.abs(cardCenter - center) / halfW);
          const scale = (1 - dist * 0.14).toFixed(3);
          const opacity = (1 - dist * 0.44).toFixed(3);
          const ty = (dist * 4).toFixed(1);
          card.style.transform = `translate3d(0, ${ty}px, 0) scale(${scale})`;
          card.style.opacity = opacity;
        }
      };
      let raf = 0;
      const onScrollOrResize = () => {
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(sync);
      };
      sync();
      el.addEventListener("scroll", onScrollOrResize, { passive: true });
      window.addEventListener("resize", onScrollOrResize);
      return () => {
        if (raf) cancelAnimationFrame(raf);
        el.removeEventListener("scroll", onScrollOrResize);
        window.removeEventListener("resize", onScrollOrResize);
      };
    },
    [reduced]
  );

  useEffect(
    () => attachHorizontalDepth(scrollerRef.current),
    [filtered, s.compare, attachHorizontalDepth]
  );
  useEffect(
    () => attachHorizontalDepth(compareScrollerRef.current),
    [filtered, s.compare, attachHorizontalDepth]
  );

  /** Smoothly centers any clicked font card inside its horizontal scroller. */
  const centerCardIn = (container: HTMLDivElement | null, selector: string) => {
    if (!container) return;
    const card = container.querySelector<HTMLElement>(selector);
    card?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      centerCardIn(scrollerRef.current, `[data-font-id="${s.fontId}"]`);
    });
    return () => window.cancelAnimationFrame(id);
  }, [s.fontId, s.compare, filtered.length]);

  useEffect(() => {
    if (!s.compare) return;
    const id = window.requestAnimationFrame(() => {
      centerCardIn(compareScrollerRef.current, `[data-compare-font-id="${s.compareId}"]`);
    });
    return () => window.cancelAnimationFrame(id);
  }, [s.compare, s.compareId, filtered.length]);

  const hasTextPaintEffect = Boolean(s.goldFoil || s.strokeOutline);

  // Expanding paddingBlock/marginBlock prevents WebKitBackgroundClip:"text" & strokes from clipping Persian ascenders (ک/گ) and diacritics
  const stageStyle: React.CSSProperties = {
    fontFamily: font.family,
    fontSize: `${s.size}px`,
    fontWeight: s.weight,
    lineHeight: s.lineHeight,
    letterSpacing: `${s.tracking}px`,
    wordSpacing: `${s.wordSpacing}px`,
    textAlign: s.align,
    fontVariationSettings: `"wght" ${s.weight}, "GRAD" ${s.gradAxis ?? 0}`,
    fontFeatureSettings: `"liga" ${s.ligatures ? 1 : 0}, "calt" ${s.ligatures ? 1 : 0}, "ss01" ${s.ss01 ? 1 : 0}, "kern" 1`,
    fontVariantNumeric: s.tabular ? "tabular-nums" : "normal",
    textShadow:
      (s.glowRadius ?? 0) > 0 && !hasTextPaintEffect
        ? `0 0 ${s.glowRadius}px rgba(245, 197, 66, 0.58)`
        : undefined,
    filter:
      (s.glowRadius ?? 0) > 0 && hasTextPaintEffect
        ? `drop-shadow(0 0 ${Math.round((s.glowRadius ?? 0) * 0.55)}px rgba(245, 197, 66, 0.55))`
        : undefined,
    WebkitTextStroke: s.strokeOutline ? "1.35px #F5C542" : undefined,
    backgroundImage: s.goldFoil
      ? "linear-gradient(135deg, #FFFBEB 0%, #FDE68A 26%, #F59E0B 62%, #D97706 100%)"
      : undefined,
    WebkitBackgroundClip: s.goldFoil ? "text" : undefined,
    backgroundClip: s.goldFoil ? "text" : undefined,
    WebkitTextFillColor: hasTextPaintEffect ? "transparent" : undefined,
    paddingBlock: hasTextPaintEffect ? "0.48em" : "0.18em",
    marginBlock: hasTextPaintEffect ? "-0.48em" : "-0.18em",
    paddingInline: hasTextPaintEffect ? "0.2em" : undefined,
    marginInline: hasTextPaintEffect ? "-0.2em" : undefined,
  };

  const colorClass = hasTextPaintEffect
    ? ""
    : s.color === "light"
      ? "text-zinc-50"
      : s.color === "accent"
        ? "text-[color:var(--accent)]"
        : s.color === "warm"
          ? "text-[#F0D9A8]"
          : "text-[#191410]";

  const backdropClass =
    s.backdrop === "night"
      ? "bg-[#07080E]"
      : s.backdrop === "paper"
        ? "paper"
        : s.backdrop === "ink"
          ? "bg-[#141210]"
          : "bg-[#07080E] bg-engineering-grid";

  /* ------------------------------------------------------------- snippets */

  const cssSnippet = `/* ${font.nameFa} — ${font.nameEn} (Zero-CLS Optical Calibration) */
@font-face {
  font-family: "${font.nameEn}";
  src: url("./${file?.file ?? `${font.nameEn}.woff2`}") format("${file?.format ?? "woff2"}");
  font-weight: ${font.isVariable ? "100 900" : s.weight};
  font-display: swap;
  size-adjust: ${s.sizeAdjust ?? 98}%;
  ascent-override: ${s.ascentOverride ?? 90}%;
  descent-override: 25%;
}

.type-${font.id} {
  font-family: "${font.nameEn}", "Vazirmatn", sans-serif;
  font-size: ${s.size}px;
  font-weight: ${s.weight};
  line-height: ${s.lineHeight};
  letter-spacing: ${s.tracking}px;
  word-spacing: ${s.wordSpacing}px;
  font-variation-settings: "wght" ${s.weight}, "GRAD" ${s.gradAxis ?? 0};
  font-feature-settings: "ss01" ${s.ss01 ? 1 : 0}, "liga" ${s.ligatures ? 1 : 0}, "calt" ${s.ligatures ? 1 : 0};${
    (s.glowRadius ?? 0) > 0
      ? `\n  text-shadow: 0 0 ${s.glowRadius}px rgba(245, 197, 66, 0.55);`
      : ""
  }${s.strokeOutline ? `\n  -webkit-text-stroke: 1.3px #F5C542;\n  color: transparent;` : ""}
}`;

  const tailwindSnippet = `<h1
  dir="rtl"
  className="text-[${s.size}px] font-[${s.weight}] leading-[${pad(s.lineHeight)}] tracking-[${s.tracking}px] ${
    s.align === "center"
      ? "text-center"
      : s.align === "start"
        ? "text-start"
        : s.align === "end"
          ? "text-end"
          : "text-justify"
  }"
  style={{ fontFamily: '"${font.nameEn}", "Vazirmatn", sans-serif' }}
>
  ${s.text}
</h1>`;

  const reactSnippet = `import { motion } from "framer-motion";

const WORDS = ${JSON.stringify(s.text)}.split(" ");

export function PersianHeadline() {
  return (
    <motion.h1
      dir="rtl"
      style={{
        fontFamily: '"${font.nameEn}", "Vazirmatn", sans-serif',
        fontSize: ${s.size},
        fontWeight: ${s.weight},
        lineHeight: ${s.lineHeight},
        letterSpacing: ${s.tracking},
        wordSpacing: ${s.wordSpacing},
      }}
      className="flex flex-wrap justify-center gap-x-3 text-center text-[#FAFAFA]"
    >
      {WORDS.map((word, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ type: "spring", stiffness: ${Math.round(240 * s.speed)}, damping: 24, delay: i * ${s.stagger} }}
        >
          {word}
        </motion.span>
      ))}
    </motion.h1>
  );
}`;

  const nextSnippet = `import localFont from "next/font/local";

export const ${font.id.replace(/[^\w]/g, "_")} = localFont({
  src: "./${file?.file ?? `${font.nameEn}.woff2`}",
  weight: "${font.isVariable ? "100 900" : String(s.weight)}",
  display: "swap",
  variable: "--font-${font.id.replace(/[^\w]/g, "-")}",
  fallback: ["Vazirmatn", "sans-serif"],
});`;

  const exportCode = {
    css: cssSnippet,
    tailwind: tailwindSnippet,
    react: reactSnippet,
    next: nextSnippet,
  }[s.exportTab];

  /* ------------------------------------------------------------- downloads */

  const downloadKit = useCallback(async () => {
    const info = fontFileFor(font.family);
    if (!info) return false;
    const blob = await fetchAsBlob(info.url);
    if (!blob) return false;
    return saveKit(`rtl-motion-font-${font.id}`, [
      { name: info.file, content: blob },
      {
        name: "font.css",
        content: `/* ${font.nameFa} (${font.nameEn}) — RTL Motion Lab */
@font-face {
  font-family: "${font.nameEn}";
  src: url("./${info.file}") format("${info.format}");
  font-weight: ${font.isVariable ? "100 900" : info.weight};
  font-display: swap;
}

.persian-type {
  font-family: "${font.nameEn}", "Vazirmatn", sans-serif;
  line-height: ${font.recommendedLineHeight ?? s.lineHeight};
  letter-spacing: 0;
  font-feature-settings: "ss01" 1, "kern" 1, "liga" 1;
}
`,
      },
      { name: "Example.tsx", content: reactSnippet },
      {
        name: "README.txt",
        content: `RTL Motion Lab — ${font.nameFa} (${font.nameEn})
=========================================================
متن فونت: ${font.descriptionFa}
دسته: ${font.category}${font.isVariable ? " · متغیر" : ""}
فایل: ${info.file} (${info.format})
ارتفاع خط پیشنهادی: ${font.recommendedLineHeight ?? 1.8}
`,
      },
    ]);
  }, [font, reactSnippet, s.lineHeight]);

  /* ----------------------------------------------------------------- list */

  const selectFont = useCallback(
    (id: string) => {
      soundEngine.playTick(1);
      set({ fontId: id });
      centerCardIn(scrollerRef.current, `[data-font-id="${id}"]`);
      if (typeof window !== "undefined" && window.matchMedia("(max-width: 1199px)").matches) {
        setMobileTab("stage");
      }
    },
    [set]
  );

  const selectCompareFont = useCallback(
    (id: string) => {
      soundEngine.playTick(1.05);
      set({ compareId: id });
      centerCardIn(compareScrollerRef.current, `[data-compare-font-id="${id}"]`);
    },
    [set]
  );

  const renderFontStrip = (
    activeId: string,
    onPick: (id: string) => void,
    isCompareStrip = false
  ) =>
    filtered.map((f) => {
      const active = activeId === f.id;
      return (
        <button
          key={`${isCompareStrip ? "cmp" : "main"}-${f.id}`}
          type="button"
          data-font-id={isCompareStrip ? undefined : f.id}
          data-compare-font-id={isCompareStrip ? f.id : undefined}
          aria-pressed={active}
          onClick={() => onPick(f.id)}
          className={cn(
            "group relative flex shrink-0 snap-center flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-2.5 text-center transition-colors duration-200 will-change-transform",
            isCompareStrip ? "w-[116px] min-w-[116px]" : "w-[134px] min-w-[134px]",
            active
              ? isCompareStrip
                ? "border-amber-400/65 bg-gradient-to-b from-amber-400/[0.16] to-[#0A0C12] shadow-[0_14px_30px_-14px_rgba(245,197,66,0.7)]"
                : "border-[color:var(--accent)]/65 bg-gradient-to-b from-[color:var(--accent)]/[0.16] to-[#0A0C12] shadow-[0_14px_34px_-14px_rgba(var(--accent-glow),0.8)]"
              : "border-white/[0.07] bg-[#0B0E16]/85 hover:border-white/25 hover:bg-white/[0.05]"
          )}
        >
          <span
            className="line-clamp-1 w-full text-[15px] leading-[1.9] text-zinc-100 transition-colors group-hover:text-white"
            style={{ fontFamily: f.family }}
          >
            {f.nameFa.replace(/\s*\(.*?\)\s*/g, "")}
          </span>
          {f.isVariable && (
            <span className="inline-flex items-center rounded-full border border-[color:var(--accent)]/30 bg-[color:var(--accent)]/10 px-2 py-0.5 text-[9px] font-medium text-[color:var(--accent)]">
              متغیر
            </span>
          )}
          {active && (
            <span
              className="absolute inset-x-4 bottom-0 h-[2px] rounded-full"
              style={{ backgroundColor: isCompareStrip ? "#F5C542" : "var(--accent)" }}
            />
          )}
        </button>
      );
    });

  /* ---------------------------------------------------------------- workbench */

  const stage = (
    <Panel
      padded={false}
      className="relative overflow-hidden rounded-[26px] border-white/[0.09] shadow-[0_28px_80px_-34px_rgba(0,0,0,0.96)]"
    >
      {/* Top Corner Controls: Matched Download Pill + Bespoke Kinetic Replay Button */}
      <div className="pointer-events-none absolute end-4 top-4 z-20 flex items-center gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          {s.kinetic && (
            <motion.button
              type="button"
              whileHover={reduced ? undefined : { y: -1.5, scale: 1.03 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={() => {
                soundEngine.playTick(1.1);
                setReplay((r) => r + 1);
              }}
              aria-label="پخش دوباره حرکت"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[color:var(--accent)]/40 bg-[#0A0C14]/88 px-3 text-[11px] font-bold text-[color:var(--accent)] shadow-[0_10px_24px_-10px_rgba(var(--accent-glow),0.55)] backdrop-blur-md transition-colors hover:border-[color:var(--accent)] hover:bg-[color:var(--accent)]/18 hover:text-white"
            >
              <KineticReplaySvg spin={replay > 0} />
              <span>پخش دوباره</span>
            </motion.button>
          )}
          <DownloadButton
            compact
            label="دانلود فونت"
            filename={file?.file}
            onDownload={() => downloadFont(font)}
          />
        </div>
      </div>

      {/* Bottom-Right Stage Layout & Backdrop Floating Popover Button */}
      <div ref={stagePopoverRef} className="pointer-events-none absolute bottom-3.5 start-3.5 z-30">
        <div className="pointer-events-auto relative">
          <AnimatePresence>
            {stagePopoverOpen && (
              <motion.div
                initial={{ opacity: 0, x: -8, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -6, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 360, damping: 28 }}
                className="absolute bottom-0 start-11 z-40 w-[262px] space-y-2 rounded-2xl border border-white/[0.14] bg-[#0B0E17]/96 p-3 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.95)] backdrop-blur-xl"
              >
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-zinc-300">
                  <span>چیدمان و صحنهٔ نمایش</span>
                  <button
                    type="button"
                    onClick={() => setStagePopoverOpen(false)}
                    aria-label="بستن"
                    className="rounded-md p-0.5 text-zinc-500 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Row 1: Alignment */}
                <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-black/50 p-1">
                  {[
                    { v: "start", icon: AlignRight, label: "راست‌چین" },
                    { v: "center", icon: AlignCenter, label: "وسط‌چین" },
                    { v: "end", icon: AlignLeft, label: "چپ‌چین" },
                    { v: "justify", icon: AlignJustify, label: "تراز" },
                  ].map(({ v, icon: Icon, label }) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        soundEngine.playTick(0.95);
                        set({ align: v as FontSettings["align"] });
                      }}
                      title={label}
                      aria-label={`چیدمان ${label}`}
                      className={cn(
                        "flex flex-1 items-center justify-center rounded-lg py-1.5 transition-colors",
                        s.align === v
                          ? "border border-[color:var(--accent)]/45 bg-[color:var(--accent)]/18 text-white"
                          : "text-zinc-500 hover:text-zinc-200"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>

                {/* Row 2: Text ink color */}
                <Segmented
                  className="w-full"
                  size="sm"
                  value={s.color}
                  onChange={(v) => set({ color: v })}
                  options={[
                    { value: "light", label: "روشن" },
                    { value: "accent", label: "اکسنت" },
                    { value: "warm", label: "گرم" },
                    { value: "ink", label: "مرکب" },
                  ]}
                />

                {/* Row 3: Backdrop surface */}
                <Segmented
                  className="w-full"
                  size="sm"
                  value={s.backdrop}
                  onChange={(v) => set({ backdrop: v })}
                  options={[
                    { value: "night", label: "شب" },
                    { value: "paper", label: "کاغذ" },
                    { value: "ink", label: "مرکب" },
                    { value: "grid", label: "شبکه" },
                  ]}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            whileHover={reduced ? undefined : { scale: 1.08, y: -1 }}
            whileTap={reduced ? undefined : { scale: 0.94 }}
            transition={{ type: "spring", stiffness: 380, damping: 24 }}
            onClick={() => {
              soundEngine.playTick(1);
              setStagePopoverOpen((o) => !o);
            }}
            aria-label="تنظیمات پس‌زمینه و چیدمان"
            aria-expanded={stagePopoverOpen}
            title="چیدمان و پس‌زمینه"
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-colors",
              stagePopoverOpen
                ? "border-[color:var(--accent)]/60 bg-[color:var(--accent)]/20 text-white shadow-[0_0_24px_-6px_rgba(var(--accent-glow),0.8)]"
                : "border-white/[0.14] bg-[#0B0E17]/88 text-zinc-300 hover:border-white/30 hover:text-white"
            )}
          >
            <StageDecorSvg open={stagePopoverOpen} />
          </motion.button>
        </div>
      </div>

      {/* Rich Atmospheric Specimen Canvas */}
      <div
        className={cn(
          "relative flex min-h-[340px] items-center justify-center overflow-hidden px-6 py-16 sm:min-h-[400px] sm:px-10",
          backdropClass
        )}
      >
        {s.backdrop === "night" && (
          <>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(65% 65% at 50% 45%, rgba(var(--accent-glow),0.13), transparent 72%)",
              }}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.22]"
              style={{
                backgroundImage:
                  "radial-gradient(circle, rgba(255,255,255,0.22) 1px, transparent 1px)",
                backgroundSize: "24px 24px",
                maskImage: "radial-gradient(62% 62% at 50% 50%, #000 10%, transparent 100%)",
              }}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute h-[290px] w-[290px] rounded-full border border-dashed border-white/[0.06] sm:h-[360px] sm:w-[360px]"
            />
          </>
        )}

        <div className="relative z-10 w-full">
          {font.category !== "english-display" &&
            font.category !== "code" &&
            /[\u0600-\u06FF]/.test(s.text) &&
            s.tracking > 0 && (
              <div
                role="status"
                className="mx-auto mb-4 flex max-w-md flex-wrap items-center justify-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/12 px-3 py-1 text-[11px] font-medium text-amber-200"
              >
                <span>فاصله مثبت حروف اتصال فارسی را می‌شکند</span>
                <button
                  type="button"
                  onClick={() => set({ tracking: 0 })}
                  className="rounded-full border border-amber-300/40 bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-100 hover:bg-amber-400/30"
                >
                  صفر کردن
                </button>
              </div>
            )}
          {s.kinetic ? (
            <div
              key={replay}
              data-testid="font-specimen"
              style={{
                ...stageStyle,
                backgroundImage: undefined,
                WebkitBackgroundClip: undefined,
                WebkitTextFillColor: undefined,
              }}
              className={cn("flex flex-wrap justify-center gap-x-4 gap-y-2 py-3", colorClass)}
            >
              {words.map((w, i) => (
                <motion.span
                  key={`${replay}-${i}`}
                  initial={{ opacity: 0, y: 24, filter: "blur(10px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{
                    type: "spring",
                    stiffness: 240 * s.speed,
                    damping: 24,
                    delay: i * s.stagger,
                  }}
                  style={
                    hasTextPaintEffect
                      ? {
                          backgroundImage: stageStyle.backgroundImage,
                          WebkitBackgroundClip: stageStyle.WebkitBackgroundClip,
                          backgroundClip: stageStyle.backgroundClip,
                          WebkitTextFillColor: stageStyle.WebkitTextFillColor,
                          WebkitTextStroke: stageStyle.WebkitTextStroke,
                          paddingBlock: "0.42em",
                          marginBlock: "-0.42em",
                          paddingInline: "0.14em",
                          marginInline: "-0.14em",
                        }
                      : undefined
                  }
                  className="inline-block"
                >
                  {w}
                </motion.span>
              ))}
            </div>
          ) : (
            <p
              data-tracking
              data-testid="font-specimen"
              style={stageStyle}
              className={cn("whitespace-pre-wrap break-words", colorClass)}
            >
              {s.text || "…"}
            </p>
          )}

          {s.compare && (
            <div className="mt-8 border-t border-white/10 pt-6">
              <div className="mb-2 text-[10.5px] font-medium text-amber-300/90">
                مقایسه با: {compareFont.nameFa}
              </div>
              <p
                data-tracking
                style={{ ...stageStyle, fontFamily: compareFont.family }}
                className={cn("whitespace-pre-wrap break-words opacity-85", colorClass)}
              >
                {s.text}
              </p>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );

  const fontPicker = (
    <Panel
      title={s.compare ? "انتخاب هم‌زمان دو فونت (اصلی / مقایسه)" : "انتخاب خانوادهٔ فونت"}
      actions={<Badge tone="accent">{faNum(filtered.length)} فونت</Badge>}
      className="overflow-hidden rounded-[22px]"
    >
      <div className="mb-3 flex flex-col gap-2">
        <SearchField value={q} onChange={setQ} placeholder="جستجوی نام فونت…" />
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => {
            const count =
              c.id === "all"
                ? PERSIAN_FONT_CATALOG.length
                : PERSIAN_FONT_CATALOG.filter((f) => f.category === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                aria-pressed={cat === c.id}
                className={cn(
                  "rounded-xl border px-2.5 py-1 text-[10.5px] font-medium transition-colors",
                  cat === c.id
                    ? "border-[color:var(--accent)]/45 bg-[color:var(--accent)]/14 text-white"
                    : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                )}
              >
                {c.label} <span className="font-numeric ms-1 opacity-65">{faNum(count)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length > 0 ? (
        s.compare ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Primary Font Half */}
            <div className="rounded-2xl border border-[color:var(--accent)]/20 bg-black/25 p-2.5">
              <div className="mb-1.5 flex items-center justify-between px-1 text-[10.5px] font-bold text-zinc-200">
                <span>فونت اول: {font.nameFa.replace(/\s*\(.*?\)\s*/g, "")}</span>
                <span className="h-2 w-2 rounded-full bg-[color:var(--accent)]" />
              </div>
              <div
                ref={scrollerRef}
                dir="rtl"
                aria-label="فونت اول؛ افقی پیمایش کنید"
                className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 py-1.5 studio-scroll"
                style={{
                  maskImage:
                    "linear-gradient(to right, transparent, #000 22px, #000 calc(100% - 22px), transparent)",
                }}
              >
                {renderFontStrip(s.fontId, selectFont, false)}
              </div>
            </div>

            {/* Compare Font Half */}
            <div className="rounded-2xl border border-amber-400/20 bg-black/25 p-2.5">
              <div className="mb-1.5 flex items-center justify-between px-1 text-[10.5px] font-bold text-amber-200">
                <span>فونت دوم: {compareFont.nameFa.replace(/\s*\(.*?\)\s*/g, "")}</span>
                <span className="h-2 w-2 rounded-full bg-amber-400" />
              </div>
              <div
                ref={compareScrollerRef}
                dir="rtl"
                aria-label="فونت دوم مقایسه؛ افقی پیمایش کنید"
                className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 py-1.5 studio-scroll"
                style={{
                  maskImage:
                    "linear-gradient(to right, transparent, #000 22px, #000 calc(100% - 22px), transparent)",
                }}
              >
                {renderFontStrip(s.compareId, selectCompareFont, true)}
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={scrollerRef}
            dir="rtl"
            aria-label="فونت‌ها؛ افقی پیمایش کنید"
            className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-6 py-2 studio-scroll"
            style={{
              maskImage:
                "linear-gradient(to right, transparent, #000 30px, #000 calc(100% - 30px), transparent)",
            }}
          >
            {renderFontStrip(s.fontId, selectFont, false)}
          </div>
        )
      ) : (
        <p className="py-6 text-center text-[11px] text-zinc-500">فونتی با این مشخصات پیدا نشد</p>
      )}
    </Panel>
  );

  /* ------------------------------------------------------------- settings */

  const settings = (
    <motion.div
      layout
      transition={{ type: "spring", stiffness: 280, damping: 28 }}
      className="space-y-3.5"
    >
      <Panel
        title="متن نمونه"
        className="overflow-hidden border-white/[0.09] bg-gradient-to-b from-[#10131D]/90 to-[#090B12]/95"
      >
        {/* SAMPLES moved ABOVE textarea */}
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {SAMPLES.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                soundEngine.playTick(0.95);
                set({ text: sample.text });
              }}
              className={cn(
                "rounded-xl border px-2.5 py-1 text-[10.5px] font-medium transition-all active:scale-95",
                s.text === sample.text
                  ? "border-[color:var(--accent)]/50 bg-[color:var(--accent)]/16 text-white shadow-[0_6px_14px_-6px_rgba(var(--accent-glow),0.5)]"
                  : "border-white/[0.07] bg-white/[0.025] text-zinc-400 hover:border-white/20 hover:text-zinc-100"
              )}
            >
              {sample.label}
            </button>
          ))}
        </div>

        <textarea
          value={s.text}
          onChange={(e) => set({ text: e.target.value })}
          rows={2}
          dir="rtl"
          aria-label="متن نمونه"
          className="w-full resize-none rounded-xl border border-white/[0.09] bg-black/50 p-3 text-[12.5px] leading-relaxed text-zinc-100 outline-none transition-colors focus:border-[color:var(--accent)]/55"
        />
      </Panel>

      <Panel
        title="تایپوگرافی"
        actions={
          <span className="text-[10px] text-zinc-500">
            {font.isVariable ? "متغیر فعال" : "بکشید بالا/پایین"}
          </span>
        }
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <RotaryKnob
            label="اندازه قلم"
            value={s.size}
            min={12}
            max={140}
            defaultValue={DEFAULT.size}
            unit="px"
            size="sm"
            onChange={(v) => set({ size: v })}
          />
          <RotaryKnob
            label="وزن قلم"
            value={s.weight}
            min={100}
            max={900}
            step={100}
            defaultValue={DEFAULT.weight}
            size="sm"
            onChange={(v) => set({ weight: v })}
          />
          <RotaryKnob
            label="ارتفاع خط"
            value={s.lineHeight}
            min={1}
            max={3}
            step={0.05}
            defaultValue={DEFAULT.lineHeight}
            size="sm"
            onChange={(v) => set({ lineHeight: v })}
          />
          <RotaryKnob
            label="فاصله حروف"
            value={s.tracking}
            min={-2}
            max={8}
            step={0.1}
            defaultValue={DEFAULT.tracking}
            unit="px"
            size="sm"
            onChange={(v) => set({ tracking: v })}
          />
          <RotaryKnob
            label="فاصله واژه‌ها"
            value={s.wordSpacing}
            min={-2}
            max={14}
            step={0.5}
            defaultValue={DEFAULT.wordSpacing}
            unit="px"
            size="sm"
            onChange={(v) => set({ wordSpacing: v })}
          />
          <RotaryKnob
            label="درخشش نوری"
            value={s.glowRadius ?? 0}
            min={0}
            max={36}
            step={2}
            defaultValue={0}
            unit="px"
            accent="#F5C542"
            size="sm"
            onChange={(v) => set({ glowRadius: v })}
          />
        </div>
      </Panel>

      <Panel title="جلوه‌های نوری و حرکت">
        <div className="space-y-2.5">
          <Toggle
            label="طلاکوبی روی حروف"
            checked={Boolean(s.goldFoil)}
            onChange={(v) => set({ goldFoil: v })}
          />
          <Toggle
            label="حاشیه توخالی پوستری"
            checked={Boolean(s.strokeOutline)}
            onChange={(v) => set({ strokeOutline: v })}
          />
          <Toggle
            label="حالت حرکت واژه‌ها"
            checked={s.kinetic}
            onChange={(v) => set({ kinetic: v })}
          />
          <AnimatePresence initial={false}>
            {s.kinetic && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 26 }}
                className="space-y-3 overflow-hidden pt-2"
              >
                <Slider
                  label="سرعت فنر"
                  value={s.speed}
                  min={0.3}
                  max={2.5}
                  step={0.1}
                  format={(v) => `${faNum(v.toFixed(1))}×`}
                  onChange={(v) => set({ speed: v })}
                />
                <Slider
                  label="تأخیر پله‌ای"
                  value={s.stagger}
                  min={0}
                  max={0.3}
                  step={0.01}
                  unit="ثانیه"
                  format={(v) => faNum(v.toFixed(2))}
                  onChange={(v) => set({ stagger: v })}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Panel>

      <Panel title="ویژگی‌های پیشرفته قلم">
        <div className="space-y-2">
          <Toggle
            label="اتصال‌های حروف (لیگاتور)"
            checked={s.ligatures}
            onChange={(v) => set({ ligatures: v })}
          />
          <Toggle
            label="اعداد و فرم‌های فارسی"
            checked={s.ss01}
            onChange={(v) => set({ ss01: v })}
          />
          <Toggle
            label="ارقام جدولی"
            checked={s.tabular}
            onChange={(v) => set({ tabular: v })}
            hint="هم‌عرضی دقیق اعداد در جداول و کارت‌ها"
          />
          <Toggle
            label="مقایسه هم‌زمان دو فونت"
            checked={s.compare}
            onChange={(v) => set({ compare: v })}
            hint="فهرست پایین به دو نیمهٔ مقایسه تقسیم می‌شود"
          />
        </div>
      </Panel>
    </motion.div>
  );

  /* ---------------------------------------------------------------- shell */

  return (
    <div className="flex min-h-0 flex-col gap-3 desk:h-full">
      {/* Expressive Studio Header with Bespoke Calligraphic Title & Font Atelier SVG Logo */}
      <header
        onMouseEnter={() => setHeaderHover(true)}
        onMouseLeave={() => setHeaderHover(false)}
        className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-gradient-to-l from-[#10121C]/92 via-[#090B13]/92 to-[#0A0C14]/92 px-4 py-2.5 shadow-[0_12px_36px_-22px_rgba(232,179,58,0.45)] backdrop-blur-xl"
      >
        <div className="flex min-w-0 items-center gap-3">
          <FontAtelierLogo active={headerHover} />
          <div className="min-w-0">
            <h1 className="font-hasti truncate text-[20px] font-extrabold leading-snug text-white sm:text-[24px]">
              کارگاه تایپوگرافی فارسی
            </h1>
          </div>
        </div>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <motion.button
            type="button"
            whileHover={reduced ? undefined : { y: -2 }}
            whileTap={reduced ? undefined : { scale: 0.96 }}
            onClick={() => {
              soundEngine.playTick(1);
              setCodeOpen(true);
            }}
            className="group flex h-9 items-center gap-2 rounded-xl border border-[color:var(--accent)]/40 bg-[color:var(--accent)]/12 px-3.5 text-[11.5px] font-bold text-[color:var(--accent)] transition-colors hover:border-[color:var(--accent)] hover:bg-[color:var(--accent)]/20"
          >
            <Code2 className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-12" />
            <span>کد و خروجی</span>
          </motion.button>

          <DownloadButton
            label="کیت فونت"
            filename={`rtl-motion-font-${font.id}.zip`}
            onDownload={downloadKit}
            variant="outline"
          />

          <motion.button
            type="button"
            whileHover={reduced ? undefined : { rotate: -180 }}
            whileTap={reduced ? undefined : { scale: 0.9 }}
            transition={{ type: "spring", stiffness: 320, damping: 20 }}
            onClick={() => {
              reset();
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

      <nav
        aria-label="پنل‌های استودیو"
        className="sticky top-14 z-20 flex shrink-0 items-center gap-1 rounded-2xl border border-white/[0.09] bg-[#090B12]/95 p-1 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.95)] backdrop-blur-xl lg:top-2 desk:hidden"
      >
        {[
          { id: "stage", label: "پیش‌نمایش" },
          { id: "settings", label: "تنظیمات" },
          { id: "list", label: "فونت‌ها" },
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

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 desk:grid-cols-[minmax(0,1.08fr)_minmax(340px,0.92fr)]">
        <div className="order-1 flex min-h-0 flex-col gap-3 studio-scroll desk:order-none desk:overflow-y-auto desk:pe-1">
          <section
            data-rail="stage"
            className={cn("min-w-0 space-y-3", mobileTab !== "stage" && "hidden desk:block")}
          >
            {stage}
          </section>
          <section
            data-rail="list"
            className={cn("min-w-0 space-y-3", mobileTab !== "list" && "hidden desk:block")}
          >
            {fontPicker}
          </section>
        </div>

        <aside
          data-rail="settings"
          className={cn(
            "order-2 min-h-0 studio-scroll desk:order-none desk:overflow-y-auto desk:pe-1",
            mobileTab !== "settings" && "hidden desk:block"
          )}
        >
          {settings}
        </aside>
      </div>

      {codeOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-md sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCodeOpen(false);
          }}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="font-code-title"
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="flex max-h-[min(88dvh,760px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[color:var(--accent)]/25 bg-[#090B12] shadow-[0_32px_100px_-24px_rgba(0,0,0,0.95)]"
          >
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[radial-gradient(100%_150%_at_100%_0%,rgba(var(--accent-glow),0.12),transparent_70%)] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[color:var(--accent)]/25 bg-[color:var(--accent)]/10 text-[color:var(--accent)]">
                  <Code2 className="h-4 w-4" />
                </span>
                <div>
                  <h2 id="font-code-title" className="text-[13px] font-bold text-zinc-100">
                    کد آمادهٔ استفاده
                  </h2>
                  <p className="mt-0.5 text-[10px] text-zinc-500">
                    {font.nameFa} · بر اساس تنظیمات فعلی
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCodeOpen(false)}
                aria-label="بستن پنجره کد"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <Segmented
                size="sm"
                value={s.exportTab}
                onChange={(v) => set({ exportTab: v })}
                options={[
                  { value: "css", label: "CSS" },
                  { value: "tailwind", label: "Tailwind" },
                  { value: "react", label: "React" },
                  { value: "next", label: "Next.js" },
                ]}
              />
              <CopyButton text={exportCode} label="کپی این خروجی" />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 studio-scroll">
              <CodeBlock
                code={exportCode}
                language={s.exportTab === "css" ? "css" : "tsx"}
                filename={`${font.id}.${s.exportTab === "css" ? "css" : "tsx"}`}
                maxLines={24}
              />
            </div>
            <footer className="flex items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-2.5 text-[10px] text-zinc-500">
              <span>می‌توانید هر نوع خروجی را جداگانه کپی کنید.</span>
            </footer>
          </motion.section>
        </div>
      )}
    </div>
  );
};

export default FontStudio;
