import React, { useMemo, useRef, useState } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  Cpu,
  Gauge,
  Layers,
  Sparkles,
  Type,
  Waves,
} from "lucide-react";
import { DESIGN_LAB_PILLARS, DESIGN_LAB_TOTAL_FILES } from "../../data/designLabManifest";
import { TOOLKIT_STATS } from "../../data/toolkitStats";
import { SHADERS } from "../../engines/shaderLab";
import { soundEngine } from "../../engines/soundEngine";
import { faCount } from "../../lib/format";
import { navigate } from "../../lib/router";
import { BrandLogo } from "../../shell/BrandLogo";
import { cn } from "../../ui/kit";
import { ShaderSurface } from "../ShaderSurface";
import { GatewayFinaleButton } from "./HeroActionButtons";

interface ScrollytellingStagesProps {
  onOpenPillar: (pillarId: string) => void;
  onOpenFont: (fontId: string) => void;
  onEnterWorkspace: () => void;
}

const MANIFESTO_SEGMENTS = [
  "طراحی",
  "راست‌به‌چپِ",
  "ماندگار،",
  "اتفاقی",
  "نیست؛",
  "تلاقی",
  "هندسهٔ",
  "کالیگرافی،",
  "فیزیکِ",
  "۱۲۰",
  "هرتزی",
  "و",
  "رنگِ",
  "سنجیده",
  "است.",
];

export const QUICK_STUDIOS = [
  { id: "fonts", label: "فونت", path: "/studio/fonts", icon: Type, accent: "#E8B33A" },
  { id: "motion", label: "موشن", path: "/studio/motion", icon: Gauge, accent: "#22D3EE" },
  {
    id: "components",
    label: "کامپوننت",
    path: "/studio/components",
    icon: Layers,
    accent: "#34D399",
  },
  { id: "sounds", label: "صدا", path: "/studio/sounds", icon: Waves, accent: "#FB7185" },
  {
    id: "skills",
    label: `${faCount(DESIGN_LAB_TOTAL_FILES)} اسکیل`,
    path: "/studio/skills",
    icon: BookOpen,
    accent: "#A78BFA",
  },
  {
    id: "engines",
    label: "شیدر و RTL",
    path: "/studio/engines",
    icon: Sparkles,
    accent: "#38BDF8",
  },
  { id: "ai", label: "هوش مصنوعی", path: "/studio/ai", icon: Brain, accent: "#E879F9" },
] as const;

export const SPRING_PRESETS = [
  {
    id: "silk",
    label: "ابریشمی",
    zeta: 0.24,
    omega: 14,
    accent: "#22D3EE",
  },
  {
    id: "snappy",
    label: "شلاقی",
    zeta: 0.42,
    omega: 24,
    accent: "#E8B33A",
  },
  {
    id: "damped",
    label: "مهار خطی",
    zeta: 0.9,
    omega: 16,
    accent: "#A78BFA",
  },
] as const;

/** Builds smooth 2nd-order damped harmonic oscillator SVG path with optional harmonic layer shift. */
export function buildOscilloscopePath(
  zeta: number,
  omega: number,
  omegaMul = 1,
  zetaMul = 1,
  yShift = 0
): string {
  const pts: string[] = [];
  const width = 460;
  const height = 160;
  const baseline = height * 0.2 + yShift;
  const target = height * 0.78 + yShift * 0.6;
  const steps = 120;
  const dampFactor = Math.max(0.08, Math.min(0.99, zeta * zetaMul));
  const effOmega = omega * omegaMul;
  const wd = effOmega * Math.sqrt(1 - dampFactor * dampFactor);

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const t = u * 1.15;
    const env = Math.exp(-dampFactor * effOmega * t);
    const val =
      1 -
      env *
        (Math.cos(wd * t) +
          (dampFactor / Math.max(0.1, Math.sqrt(1 - dampFactor * dampFactor))) * Math.sin(wd * t));
    const x = (u * width).toFixed(1);
    const y = (target - (target - baseline) * (1 - val)).toFixed(1);
    pts.push(`${i === 0 ? "M" : "L"}${x},${y}`);
  }
  return pts.join(" ");
}

const HARMONIC_RIBBONS = [
  {
    color: "#F5C542",
    omegaMul: 1.18,
    zetaMul: 0.78,
    yShift: -8,
    delay: 0.28,
    opacity: 0.65,
    width: 1.2,
  },
  {
    color: "#A78BFA",
    omegaMul: 0.86,
    zetaMul: 1.15,
    yShift: 9,
    delay: 0.36,
    opacity: 0.58,
    width: 1.1,
  },
  {
    color: "#FB7185",
    omegaMul: 1.38,
    zetaMul: 0.68,
    yShift: -14,
    delay: 0.44,
    opacity: 0.48,
    width: 0.95,
  },
  {
    color: "#34D399",
    omegaMul: 0.72,
    zetaMul: 1.28,
    yShift: 14,
    delay: 0.52,
    opacity: 0.44,
    width: 0.9,
  },
] as const;

export const SpringHarmonicCanvas: React.FC<{
  preset: (typeof SPRING_PRESETS)[number];
  compact?: boolean;
}> = ({ preset, compact = false }) => {
  const reduced = useReducedMotion();
  const wavePath = useMemo(() => buildOscilloscopePath(preset.zeta, preset.omega), [preset]);
  const ribbons = useMemo(
    () =>
      HARMONIC_RIBBONS.map((r) => ({
        ...r,
        path: buildOscilloscopePath(preset.zeta, preset.omega, r.omegaMul, r.zetaMul, r.yShift),
      })),
    [preset]
  );
  const areaPath = `${wavePath} L460,160 L0,160 Z`;

  return (
    <motion.div
      initial={reduced ? undefined : { opacity: 0, x: -72, y: -44, rotate: -3.2, scale: 0.92 }}
      whileInView={reduced ? undefined : { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.25 }}
      transition={{ type: "spring", stiffness: 145, damping: 19, mass: 0.9 }}
      className={cn(
        "relative overflow-hidden rounded-[30px] border border-white/[0.11] bg-[#070910] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,255,255,0.09)] will-change-transform",
        compact ? "p-4" : "p-6 sm:p-8"
      )}
    >
      {/* Animated Ambient Sweep & Grid Backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          backgroundImage:
            "radial-gradient(circle at 28% 22%, rgba(34,211,238,0.16), transparent 55%), radial-gradient(circle at 82% 82%, rgba(232,179,58,0.12), transparent 52%), linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 100% 100%, 28px 28px, 28px 28px",
        }}
      />

      {/* Sweeping diagonal kinetic light glint on entrance */}
      {!reduced && (
        <motion.div
          aria-hidden
          key={`glint-${preset.id}`}
          initial={{ x: "-120%", opacity: 0 }}
          whileInView={{ x: "140%", opacity: [0, 0.55, 0] }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 1.15, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-y-0 w-36 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"
        />
      )}

      <svg
        viewBox="0 0 460 160"
        className={cn("relative z-10 w-full overflow-visible", compact ? "h-40" : "h-48 sm:h-56")}
        aria-hidden
      >
        <defs>
          <linearGradient id={`osc-under-${preset.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={preset.accent} stopOpacity="0.32" />
            <stop offset="100%" stopColor={preset.accent} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`osc-line-${preset.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="45%" stopColor={preset.accent} />
            <stop offset="100%" stopColor="#A78BFA" />
          </linearGradient>
        </defs>

        {/* Calibrated Axis Guides */}
        <line
          x1="0"
          y1="32"
          x2="460"
          y2="32"
          stroke="rgba(255,255,255,0.08)"
          strokeDasharray="3 6"
        />
        <line x1="0" y1="125" x2="460" y2="125" stroke="rgba(255,255,255,0.08)" />

        {/* Thin Colorful Companion Harmonic Ribbons Beside the Main Wave */}
        {ribbons.map((rib, idx) => (
          <motion.path
            key={`${preset.id}-rib-${idx}`}
            d={rib.path}
            fill="none"
            stroke={rib.color}
            strokeOpacity={rib.opacity}
            strokeWidth={rib.width}
            strokeLinecap="round"
            initial={
              reduced ? { pathLength: 1, opacity: rib.opacity } : { pathLength: 0, opacity: 0 }
            }
            whileInView={{ pathLength: 1, opacity: rib.opacity }}
            viewport={{ once: false, amount: 0.25 }}
            transition={{
              pathLength: { duration: 0.95, delay: rib.delay, ease: [0.16, 1, 0.3, 1] },
              opacity: { duration: 0.3, delay: rib.delay },
            }}
            style={{ filter: `drop-shadow(0 0 6px ${rib.color}55)` }}
          />
        ))}

        {/* Soft Area Under Main Wave */}
        <motion.path
          key={`area-${preset.id}`}
          d={areaPath}
          fill={`url(#osc-under-${preset.id})`}
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.55, delay: 0.3 }}
        />

        {/* Primary Luminous Wave — Draws Sharply After Card Arrives */}
        <motion.path
          key={`line-${preset.id}`}
          d={wavePath}
          fill="none"
          stroke={`url(#osc-line-${preset.id})`}
          strokeWidth="3.2"
          strokeLinecap="round"
          initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.85, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 12px ${preset.accent})` }}
        />

        {/* Secondary Ghost Bloom Halo */}
        <motion.path
          key={`ghost-${preset.id}`}
          d={wavePath}
          fill="none"
          stroke={preset.accent}
          strokeOpacity="0.24"
          strokeWidth="8.5"
          strokeLinecap="round"
          initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.85, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: "blur(5px)" }}
        />
      </svg>
    </motion.div>
  );
};

/** Single manifesto word illuminated smoothly by its slice of local scroll progress. */
const ScrollManifestoWord: React.FC<{
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}> = ({ word, index, total, progress }) => {
  const start = 0.12 + (index / total) * 0.56;
  const end = Math.min(0.88, start + 0.14);
  const opacity = useTransform(progress, [start, end], [0.16, 1]);
  const y = useTransform(progress, [start, end], [10, 0]);
  const isAccent = word === "۱۲۰" || word === "هرتزی" || word === "هندسهٔ";

  return (
    <motion.span
      style={{ opacity, y }}
      className={cn(
        "inline-block will-change-transform",
        isAccent &&
          "bg-gradient-to-l from-amber-200 via-[color:var(--accent)] to-cyan-300 bg-clip-text text-transparent"
      )}
    >
      {word}
    </motion.span>
  );
};

/* ============================================================================
   ACT 02: PINNED STICKY BRAND LOGO & MODERN TELEMETRY STRIP
   ============================================================================ */
const StickyGirihTheater: React.FC = () => {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const [logoHovered, setLogoHovered] = useState(false);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 95, damping: 24, mass: 0.55 });

  const pathDraw = useTransform(smooth, [0.02, 0.72], [0, 1]);
  const innerRotate = useTransform(smooth, [0, 1], [0, 90]);
  const outerRotate = useTransform(smooth, [0, 1], [0, -45]);
  const ribbonTopX = useTransform(smooth, [0, 1], [140, -180]);
  const ribbonBottomX = useTransform(smooth, [0, 1], [-140, 180]);

  return (
    <section
      ref={ref}
      aria-label="مانیفست مهندسی حرکت"
      className="relative h-[215vh] bg-gradient-to-b from-[#05060A] via-[#080A12] to-[#05060A]"
    >
      <div className="sticky top-0 flex h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 sm:px-8">
        {/* Opposing Kinetic Calligraphy Backdrop */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex flex-col justify-between py-14 opacity-[0.075] select-none"
        >
          <motion.div
            style={reduced ? undefined : { x: ribbonTopX }}
            className="whitespace-nowrap font-hasti text-[44px] text-white sm:text-[74px]"
          >
            آزمایشگاه موشن فارسی · فیزیک مرتبه دوم · شیدر زنده · هندسه گره‌چینی · تایپوگرافی دقیق
          </motion.div>
          <motion.div
            style={reduced ? undefined : { x: ribbonBottomX }}
            className="whitespace-nowrap font-nastaliq text-[44px] leading-[2.2] text-[color:var(--accent)] sm:text-[68px]"
          >
            نور و ریتم و خطِ نستعلیق — ششصد میلی‌ثانیه آرامش و شگفتی در هر پیکسل راست‌به‌چپ
          </motion.div>
        </div>

        {/* Centerpiece Pure Bare BrandLogo inside Scroll-Scrubbed Girih Astrolabe */}
        <div className="relative z-10 flex w-full max-w-5xl flex-col items-center text-center">
          <div
            onMouseEnter={() => setLogoHovered(true)}
            onMouseLeave={() => setLogoHovered(false)}
            className="relative mb-6 flex h-44 w-44 cursor-pointer items-center justify-center sm:mb-8 sm:h-52 sm:w-52"
          >
            <motion.svg
              viewBox="0 0 220 220"
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              style={reduced ? undefined : { rotate: outerRotate }}
              fill="none"
              aria-hidden
            >
              <motion.circle
                cx="110"
                cy="110"
                r="98"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1"
                strokeDasharray="3 7"
                style={{ pathLength: reduced ? 1 : pathDraw }}
              />
              <motion.polygon
                points="110,12 179,41 208,110 179,179 110,208 41,179 12,110 41,41"
                stroke="var(--accent)"
                strokeOpacity="0.65"
                strokeWidth="1.3"
                style={{ pathLength: reduced ? 1 : pathDraw }}
              />
            </motion.svg>

            <motion.svg
              viewBox="0 0 220 220"
              className="pointer-events-none absolute inset-0 h-full w-full"
              style={reduced ? undefined : { rotate: innerRotate }}
              fill="none"
              aria-hidden
            >
              <motion.rect
                x="56"
                y="56"
                width="108"
                height="108"
                rx="14"
                stroke="#38BDF8"
                strokeWidth="1.2"
                strokeOpacity="0.6"
                style={{ pathLength: reduced ? 1 : pathDraw }}
              />
            </motion.svg>

            <BrandLogo size="lg" bare active={logoHovered} className="relative z-10" />
          </div>

          {/* Scroll-Scrubbed Manifesto Headline Set in Global Display Calligraphic Font */}
          <h2 className="font-hasti flex max-w-[54rem] flex-wrap items-center justify-center gap-x-2.5 gap-y-2 text-[26px] font-extrabold leading-[1.68] text-white sm:gap-x-3.5 sm:text-[38px] lg:text-[46px]">
            {MANIFESTO_SEGMENTS.map((word, idx) => (
              <ScrollManifestoWord
                key={`${word}-${idx}`}
                word={word}
                index={idx}
                total={MANIFESTO_SEGMENTS.length}
                progress={smooth}
              />
            ))}
          </h2>
        </div>
      </div>
    </section>
  );
};

/* ============================================================================
   ACT 03: INTERACTIVE SPECIMEN LABS (SPRING · TYPOGRAPHY · WEBGL SHADERS)
   ============================================================================ */
const SpecimenLabs: React.FC<{ onOpenFont: (fontId: string) => void }> = ({ onOpenFont }) => {
  const deckRef = useRef<HTMLDivElement | null>(null);
  const shaderDeckInView = useInView(deckRef, { amount: 0.15 });
  const reduced = useReducedMotion();

  // Scroll-scrubbed 3D fan for Shader Deck
  const { scrollYProgress: deckProgress } = useScroll({
    target: deckRef,
    offset: ["start end", "end start"],
  });
  const smoothDeck = useSpring(deckProgress, { stiffness: 100, damping: 24 });
  const leftCardX = useTransform(smoothDeck, [0.1, 0.55], [6, 24]);
  const leftCardRotate = useTransform(smoothDeck, [0.1, 0.55], [0, -6]);
  const rightCardX = useTransform(smoothDeck, [0.1, 0.55], [-6, -24]);
  const rightCardRotate = useTransform(smoothDeck, [0.1, 0.55], [0, 6]);

  const [presetIdx, setPresetIdx] = useState(0);
  const activePreset = SPRING_PRESETS[presetIdx];

  const shaderCards = useMemo(() => {
    const ids = ["mesh-aurora", "persian-kinetic-vortex", "neon-calligraphy-laser"];
    return ids.map((id) => SHADERS.find((s) => s.id === id) ?? SHADERS[0]);
  }, []);

  return (
    <section
      aria-label="نمونههای زنده استودیوها"
      className="mx-auto max-w-6xl space-y-24 px-4 py-20 sm:space-y-32 sm:px-8 sm:py-28"
    >
      {/* ── LAB A: DRAMATIC TOP-LEFT ENTRANCE + MULTI-RIBBON HARMONIC OSCILLOSCOPE */}
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: false, amount: 0.2 }}
        transition={{ type: "spring", stiffness: 130, damping: 24 }}
        className="relative grid items-center gap-8 lg:grid-cols-12"
      >
        <div className="space-y-5 text-start lg:col-span-5">
          <h2 className="font-hasti text-[30px] leading-[1.45] text-white sm:text-[38px]">
            حرکت با معادلات دیفرانسیل فنر؛
            <span className="block text-cyan-300">نه تایمرهای خشکِ خطی</span>
          </h2>
          <p className="text-[13px] leading-[1.9] text-zinc-400 sm:text-[14px]">
            به‌جای منحنی‌های از‌پیش‌تعیین‌شده، هر لغزش و جهش با سختی، میرایی و جرم محاسبه می‌شود. یک
            حالت را امتحان کنید:
          </p>

          {/* 4 Tailored Buttons — Each with Bespoke Frame & Unique Hover Motion */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {/* 1. ابریشمی — Soft Silk Wave Pill */}
            <motion.button
              type="button"
              whileHover={reduced ? undefined : { y: -3, scale: 1.04 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              onClick={() => {
                soundEngine.playTick(1.1);
                setPresetIdx(0);
              }}
              className={cn(
                "group relative overflow-hidden rounded-full border px-4 py-2 text-[12px] font-bold transition-colors",
                presetIdx === 0
                  ? "border-cyan-400/60 bg-cyan-400/15 text-white shadow-[0_0_24px_-6px_rgba(34,211,238,0.6)]"
                  : "border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:border-cyan-400/40"
              )}
            >
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-cyan-400/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <span className="relative flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-cyan-400 transition-transform duration-300 group-hover:scale-150" />
                <span>ابریشمی</span>
              </span>
            </motion.button>

            {/* 2. شلاقی — Sharp Skewed Kinetic Whip */}
            <motion.button
              type="button"
              whileHover={reduced ? undefined : { skewX: -6, scale: 1.06 }}
              whileTap={reduced ? undefined : { scale: 0.94 }}
              transition={{ type: "spring", stiffness: 520, damping: 18 }}
              onClick={() => {
                soundEngine.playTick(1.15);
                setPresetIdx(1);
              }}
              className={cn(
                "group relative overflow-hidden rounded-xl border px-4 py-2 text-[12px] font-bold transition-colors",
                presetIdx === 1
                  ? "border-amber-400/65 bg-amber-400/15 text-amber-100 shadow-[0_0_24px_-6px_rgba(232,179,58,0.6)]"
                  : "border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:border-amber-400/45"
              )}
            >
              <span className="relative flex items-center gap-1.5">
                <span className="h-2 w-2 rotate-45 bg-amber-400 transition-transform duration-200 group-hover:rotate-[135deg]" />
                <span>شلاقی</span>
              </span>
            </motion.button>

            {/* 3. مهار خطی — Architectural Stepped Frame with Clamping Brackets */}
            <motion.button
              type="button"
              whileHover={reduced ? undefined : { scale: 0.98 }}
              whileTap={reduced ? undefined : { scale: 0.94 }}
              onClick={() => {
                soundEngine.playTick(1.0);
                setPresetIdx(2);
              }}
              className={cn(
                "group relative rounded-lg border px-4 py-2 text-[12px] font-bold transition-colors",
                presetIdx === 2
                  ? "border-violet-400/65 bg-violet-400/15 text-violet-100 shadow-[0_0_24px_-6px_rgba(167,139,250,0.6)]"
                  : "border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:border-violet-400/45"
              )}
            >
              <span className="relative flex items-center gap-2">
                <span className="h-2.5 w-[2px] rounded-full bg-violet-400 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span>مهار خطی</span>
                <span className="h-2.5 w-[2px] rounded-full bg-violet-400 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </motion.button>

            {/* 4. ورود به استودیو موشن — Illuminated Gateway Pill */}
            <motion.button
              type="button"
              whileHover={reduced ? undefined : { x: -4 }}
              whileTap={reduced ? undefined : { scale: 0.97 }}
              onClick={() => {
                soundEngine.playSnap();
                navigate("/studio/motion");
              }}
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-2xl border border-cyan-400/40 bg-gradient-to-l from-cyan-400/20 via-cyan-500/10 to-transparent px-4 py-2 text-[12px] font-bold text-cyan-100 transition-all hover:border-cyan-300/70"
            >
              <span>ورود به استودیو موشن</span>
              <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-1" />
            </motion.button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <SpringHarmonicCanvas preset={activePreset} />
        </div>
      </motion.div>

      {/* ── LAB B: OPTICAL TYPOGRAPHY CARDS (BESPOKE FRAMES & UNIQUE HOVER MOTIONS) */}
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: false, amount: 0.2 }}
        transition={{ type: "spring", stiffness: 130, damping: 24 }}
        className="grid items-center gap-8 lg:grid-cols-12"
      >
        <div className="order-2 grid gap-4 sm:grid-cols-2 lg:order-1 lg:col-span-7">
          {/* Card 1: ایران‌نستعلیق — Calligraphic Golden Diagonal Nib Sheen */}
          <motion.button
            type="button"
            whileHover={reduced ? undefined : { y: -6, rotateZ: 0.8 }}
            whileTap={reduced ? undefined : { scale: 0.98 }}
            onClick={() => onOpenFont("iran-nastaliq")}
            className="group relative flex flex-col justify-between overflow-hidden rounded-[26px_12px_26px_12px] border border-amber-400/25 bg-gradient-to-br from-[#141008] via-[#0B0D14] to-[#08090F] p-5 text-start transition-colors hover:border-amber-400/55"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -inset-x-10 top-0 h-full -translate-x-full -skew-x-12 bg-gradient-to-r from-transparent via-amber-300/15 to-transparent transition-transform duration-700 group-hover:translate-x-full"
            />
            <div className="relative flex items-center justify-between">
              <span className="text-[11.5px] font-bold text-amber-300">ایران‌نستعلیق</span>
              <ArrowLeft className="h-3.5 w-3.5 text-amber-400/60 transition-transform group-hover:-translate-x-1.5 group-hover:text-amber-300" />
            </div>
            <div className="relative my-3 font-nastaliq text-[31px] leading-[2.3] text-white transition-transform duration-300 group-hover:scale-[1.03]">
              شکوه خطِ فارسی
            </div>
            <div className="relative text-[10.5px] text-zinc-400">ارتفاع سطر خودکار و کشیده</div>
          </motion.button>

          {/* Card 2: فونت هستی — Bold Heavy Display Stamp Pulse */}
          <motion.button
            type="button"
            whileHover={reduced ? undefined : { y: -4, scale: 1.03 }}
            whileTap={reduced ? undefined : { scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 20 }}
            onClick={() => onOpenFont("hasti")}
            className="group relative flex flex-col justify-between overflow-hidden rounded-[12px_26px_12px_26px] border border-yellow-300/20 bg-gradient-to-bl from-[#15120A] via-[#0B0D14] to-[#08090F] p-5 text-start transition-colors hover:border-yellow-300/55"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-bold text-yellow-300">فونت هستی</span>
              <ArrowLeft className="h-3.5 w-3.5 text-yellow-400/60 transition-transform group-hover:-translate-x-1.5 group-hover:text-yellow-300" />
            </div>
            <div className="my-3 font-hasti text-[28px] text-white transition-transform duration-300 group-hover:-translate-x-1">
              تیترهای نمایشی مدرن
            </div>
            <div className="text-[10.5px] text-zinc-400">مهندسی‌شده برای تیتر و بنر</div>
          </motion.button>

          {/* Card 3: وزیرمتن — Technical Grid + Weight Morph Feel */}
          <motion.button
            type="button"
            whileHover={reduced ? undefined : { x: -4 }}
            whileTap={reduced ? undefined : { scale: 0.98 }}
            onClick={() => onOpenFont("vazirmatn")}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#090D14] p-5 text-start transition-colors hover:border-cyan-400/50"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background:
                  "radial-gradient(circle at 20% 20%, rgba(34,211,238,0.14), transparent 65%)",
              }}
            />
            <div className="relative flex items-center justify-between">
              <span className="text-[11.5px] font-bold text-cyan-300">وزیرمتن متغیر</span>
              <ArrowLeft className="h-3.5 w-3.5 text-cyan-400/60 transition-transform group-hover:-translate-x-1.5 group-hover:text-cyan-300" />
            </div>
            <div className="font-numeric relative my-3 font-sans text-[19px] font-bold text-white transition-all duration-300 group-hover:font-black">
              متن رابط با وزن ۱۰۰ تا ۹۰۰
            </div>
            <div className="relative text-[10.5px] text-zinc-400">اعداد فارسی هم‌عرض و خوانا</div>
          </motion.button>

          {/* Card 4: فونت پیدا — Architectural Expanding Corner Brackets */}
          <motion.button
            type="button"
            whileHover={reduced ? undefined : { y: -4 }}
            whileTap={reduced ? undefined : { scale: 0.98 }}
            onClick={() => onOpenFont("peyda")}
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-violet-400/20 bg-[#0B0914] p-5 text-start transition-colors hover:border-violet-400/55"
          >
            {/* Expanding Corner Borders on Hover */}
            <span
              aria-hidden
              className="pointer-events-none absolute end-2 top-2 h-2.5 w-2.5 border-e border-t border-violet-400/0 transition-all duration-300 group-hover:end-3 group-hover:top-3 group-hover:border-violet-300/80"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-2 start-2 h-2.5 w-2.5 border-b border-s border-violet-400/0 transition-all duration-300 group-hover:bottom-3 group-hover:start-3 group-hover:border-violet-300/80"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-bold text-violet-300">فونت پیدا</span>
              <ArrowLeft className="h-3.5 w-3.5 text-violet-400/60 transition-transform group-hover:-translate-x-1.5 group-hover:text-violet-300" />
            </div>
            <div className="my-3 font-sans text-[19px] font-black text-white transition-transform duration-300 group-hover:scale-[1.03]">
              توازن هندسی و تیتر تمیز
            </div>
            <div className="text-[10.5px] text-zinc-400">کنتراست بهینه در نمایشگر OLED</div>
          </motion.button>
        </div>

        <div className="order-1 space-y-4 text-start lg:order-2 lg:col-span-5">
          <h2 className="font-hasti text-[30px] leading-[1.45] text-white sm:text-[38px]">
            از شکوه نستعلیق تا دقیق‌ترین متغیرهای UI
          </h2>
          <p className="text-[13px] leading-[1.9] text-zinc-400 sm:text-[14px]">
            تشخیص هوشمند کشیدگی کرسی در نستعلیق، محور نوری بدون لرزش پیکسلی و خروجی آماده CSS برای{" "}
            {faCount(TOOLKIT_STATS.fonts)} فونت اصیل. روی هر کارت بزنید تا مستقیم در آتلیه فونت باز
            شود.
          </p>
        </div>
      </motion.div>

      {/* ── LAB C: PURE LIVING GLSL SHADERS (NO TEXT TITLES OR ENGLISH TAGS) ─ */}
      <div ref={deckRef} className="relative space-y-8 text-center">
        <h2 className="font-hasti text-[30px] text-white sm:text-[38px]">
          پس‌زمینه‌های شیدر زنده در مرورگر
        </h2>

        <div
          className="grid gap-7 sm:grid-cols-3 sm:gap-9 lg:gap-11"
          style={{ perspective: "1200px" }}
        >
          {shaderCards.map((shader, idx) => {
            const motionStyle =
              reduced || !shaderDeckInView
                ? undefined
                : idx === 0
                  ? { x: leftCardX, rotateY: leftCardRotate }
                  : idx === 2
                    ? { x: rightCardX, rotateY: rightCardRotate }
                    : undefined;

            // Bespoke geometric frame per shader
            const frameClass =
              idx === 0
                ? "rounded-[32px_16px_32px_16px] border-amber-400/25 hover:border-amber-400/60"
                : idx === 1
                  ? "rounded-[28px] border-cyan-400/35 hover:border-cyan-300/75 shadow-[0_32px_80px_-20px_rgba(34,211,238,0.28)]"
                  : "rounded-[16px_32px_16px_32px] border-violet-400/25 hover:border-violet-400/60";

            return (
              <motion.button
                key={shader.id}
                type="button"
                aria-label={shader.nameFa}
                style={motionStyle}
                whileHover={reduced ? undefined : { y: -12, scale: 1.035, rotateX: 3 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}
                onClick={() => {
                  soundEngine.playSnap();
                  navigate("/studio/engines");
                }}
                className={cn(
                  "group relative h-64 overflow-hidden border bg-[#080A11] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.95)] transition-colors",
                  frameClass
                )}
              >
                <ShaderSurface
                  def={shader}
                  paused={!shaderDeckInView}
                  speed={0.48}
                  scale={1.2}
                  hue={idx === 0 ? 0.1 : idx === 1 ? 0.55 : 0.78}
                  warp={0.95}
                  grain={0.14}
                  interactive={false}
                  className="h-full w-full transition-transform duration-700 group-hover:scale-105"
                />
                {/* Top & Bottom Specular Rim Light on Hover — ZERO text overlays */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-[inherit] border border-white/0 transition-colors duration-300 group-hover:border-white/25"
                />
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* ============================================================================
   ACT 04: SEAMLESS LUMINANCE TRANSITION + AUTO-STREAMING DUAL MARQUEE PILLARS
   ============================================================================ */
export const DualLaneVaultStream: React.FC<{ onOpenPillar: (pillarId: string) => void }> = ({
  onOpenPillar,
}) => {
  const reduced = useReducedMotion();

  const topPillars = DESIGN_LAB_PILLARS.slice(0, 6);
  const bottomPillars = DESIGN_LAB_PILLARS.slice(6);

  const renderPillarCard = (p: (typeof DESIGN_LAB_PILLARS)[number], clone = false) => {
    const cleanNum = faCount(parseInt(p.code, 10));
    return (
      <button
        key={`${clone ? "dup" : "main"}-${p.id}`}
        type="button"
        tabIndex={clone ? -1 : undefined}
        aria-hidden={clone || undefined}
        onClick={() => onOpenPillar(p.id)}
        dir="rtl"
        className="group relative flex h-32 w-[210px] shrink-0 flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0B0E17]/88 p-4 text-start backdrop-blur-md transition-all duration-300 hover:-translate-y-1.5 hover:scale-[1.02] hover:border-white/25 sm:w-64"
      >
        {/* Subtle Colored Ambient Halo Inside Card */}
        <span
          aria-hidden
          className="pointer-events-none absolute -end-8 -top-8 h-28 w-28 rounded-full opacity-15 blur-2xl transition-opacity duration-300 group-hover:opacity-35"
          style={{ backgroundColor: p.accent }}
        />

        {/* Large Engraved Background Numeral — Behind White Persian Title */}
        <span
          aria-hidden
          className="font-numeric pointer-events-none absolute -bottom-3 end-3 select-none text-[66px] font-bold leading-none text-white/[0.045] transition-colors duration-300 group-hover:text-white/[0.085]"
        >
          {cleanNum}
        </span>

        {/* Top Seamless File-Count Accent Indicator */}
        <div className="relative z-10 flex items-center justify-between">
          <span
            className="h-2 w-2 rounded-full transition-transform duration-300 group-hover:scale-150"
            style={{ backgroundColor: p.accent, boxShadow: `0 0 12px ${p.accent}` }}
          />
          <span
            className="font-numeric rounded-full px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-300"
            style={{
              background: `linear-gradient(135deg, ${p.accent}1A, rgba(255,255,255,0.03))`,
              border: `1px solid ${p.accent}35`,
            }}
          >
            {faCount(p.totalFiles)} فایل
          </span>
        </div>

        <div className="relative z-10 mt-auto text-[13px] font-bold leading-snug text-zinc-100 group-hover:text-white sm:text-[13.5px]">
          {p.titleFa}
        </div>
      </button>
    );
  };

  return (
    <section
      aria-label={`مخزن ${faCount(DESIGN_LAB_TOTAL_FILES)} اسکیل`}
      className="relative overflow-hidden py-16 sm:py-32"
      style={{
        // Seamless obsidian transition: slowly brightens into soft midnight glow & dissolves cleanly back into #05060A
        background:
          "linear-gradient(180deg, #05060A 0%, #090C16 22%, #0D1120 50%, #090C16 78%, #05060A 100%)",
      }}
    >
      {/* Radial Ambient Depth Glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 55% at 50% 50%, rgba(167,139,250,0.075) 0%, transparent 72%)",
        }}
      />

      <div className="relative z-10 mx-auto mb-10 max-w-4xl px-4 text-center sm:mb-12">
        <h2 className="font-hasti text-[27px] text-white sm:text-[40px]">
          {faCount(DESIGN_LAB_TOTAL_FILES)} اسکیل مهندسی؛ قابل مرور و جستجو در مخزن
        </h2>
        <p className="mt-2.5 text-[12.5px] text-zinc-400 sm:text-[13px]">
          روی هر ستون دانش کلیک کنید تا فهرست کامل مهارت‌ها و بلوپرینت‌های آن در استودیو باز شود.
        </p>
      </div>

      {/* Automatic Continuous Counter-Flowing Left/Right Lanes (Pause on Hover / Focus) */}
      <div
        className="vault-lane relative z-10 space-y-4 overflow-hidden"
        dir="ltr"
        style={{
          maskImage: "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)",
          WebkitMaskImage: "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)",
        }}
      >
        {/* Lane 1: Automatically glides Left -> Right */}
        <div className={cn("flex w-max gap-3.5", !reduced && "vault-marquee-right")}>
          {topPillars.map((p) => renderPillarCard(p, false))}
          {topPillars.map((p) => renderPillarCard(p, true))}
        </div>

        {/* Lane 2: Automatically glides Right -> Left */}
        <div className={cn("flex w-max gap-3.5", !reduced && "vault-marquee-left")}>
          {bottomPillars.map((p) => renderPillarCard(p, false))}
          {bottomPillars.map((p) => renderPillarCard(p, true))}
        </div>
      </div>
    </section>
  );
};

/* ============================================================================
   ACT 05: ASYMMETRIC STUDIO BENTO (PURE PERSIAN TAGS)
   ============================================================================ */
const StudioBentoShowcase: React.FC = () => {
  const reduced = useReducedMotion();

  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <section aria-label="سایر استودیوها" className="mx-auto max-w-6xl px-4 py-20 sm:px-8 sm:py-24">
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Large 6-col Bento Card: Component Vault */}
        <motion.button
          type="button"
          onPointerMove={onMove}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ type: "spring", stiffness: 130, damping: 24 }}
          onClick={() => {
            soundEngine.playSnap();
            navigate("/studio/components");
          }}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#0B0D14] p-6 text-start transition-colors hover:border-emerald-400/40 lg:col-span-6"
          style={{
            backgroundImage:
              "radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), rgba(52, 211, 153, 0.12), transparent 65%)",
          }}
        >
          <div className="flex items-center justify-between">
            <span className="font-numeric inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
              <Layers className="h-3.5 w-3.5" />
              <span>{faCount(TOOLKIT_STATS.components)} سورس کامپوننت</span>
            </span>
            <ArrowLeft className="h-4 w-4 text-zinc-500 transition-transform group-hover:-translate-x-1 group-hover:text-emerald-300" />
          </div>

          <div className="my-7 grid grid-cols-3 gap-2 opacity-90">
            {["دکمهٔ مغناطیسی", "کارت سه‌بعدی", "جستجوی هوشمند"].map((item, idx) => (
              <div
                key={item}
                className={cn(
                  "rounded-xl border border-white/[0.08] bg-black/45 p-3 text-[11px] font-medium text-zinc-200 transition-transform duration-300",
                  idx === 1 &&
                    "border-emerald-400/35 bg-emerald-400/10 group-hover:-translate-y-1.5"
                )}
              >
                {item}
              </div>
            ))}
          </div>

          <div>
            <h3 className="font-hasti text-[22px] text-white">استودیو کامپوننت و الگوهای رابط</h3>
            <p className="mt-1 text-[12px] text-zinc-400">
              پیشنمایش زنده، کپی کد تمیز و چیدمان راست‌به‌چپ واقعی.
            </p>
          </div>
        </motion.button>

        {/* 3-col Bento Card: Web Audio Synthesizer (Pure Persian) */}
        <motion.button
          type="button"
          onPointerMove={onMove}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ type: "spring", stiffness: 130, damping: 24, delay: 0.08 }}
          onClick={() => {
            soundEngine.playSnap();
            navigate("/studio/sounds");
          }}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#0B0D14] p-6 text-start transition-colors hover:border-rose-400/40 lg:col-span-3"
          style={{
            backgroundImage:
              "radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(251, 113, 133, 0.14), transparent 65%)",
          }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-400/25 bg-rose-400/10 text-rose-400">
              <Waves className="h-4 w-4" />
            </span>
            <span className="font-numeric rounded-full border border-rose-400/25 bg-rose-400/10 px-2.5 py-0.5 text-[10.5px] font-medium text-rose-300">
              {faCount(TOOLKIT_STATS.sounds)} افکت صوتی
            </span>
          </div>

          <div className="my-7 flex h-12 items-end justify-center gap-1.5">
            {[0.4, 0.9, 0.6, 1.0, 0.5, 0.85, 0.45].map((h, i) => (
              <motion.span
                key={i}
                animate={reduced ? undefined : { scaleY: [h, Math.max(0.25, 1.15 - h), h] }}
                transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.11 }}
                style={{ originY: 1, height: "42px" }}
                className="w-2 rounded-full bg-gradient-to-t from-rose-500/80 to-rose-300"
              />
            ))}
          </div>

          <div>
            <h3 className="font-hasti text-[19px] text-white">سینت‌سایزر صدای رابط</h3>
            <p className="mt-1 text-[11.5px] text-zinc-400">
              سنتز زندهٔ افکت‌های تعاملی در مرورگر.
            </p>
          </div>
        </motion.button>

        {/* 3-col Bento Card: AI Prompt Studio (Pure Persian) */}
        <motion.button
          type="button"
          onPointerMove={onMove}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ type: "spring", stiffness: 130, damping: 24, delay: 0.16 }}
          onClick={() => {
            soundEngine.playSnap();
            navigate("/studio/ai");
          }}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#0B0D14] p-6 text-start transition-colors hover:border-fuchsia-400/40 lg:col-span-3"
          style={{
            backgroundImage:
              "radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(232, 121, 249, 0.14), transparent 65%)",
          }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-fuchsia-400/25 bg-fuchsia-400/10 text-fuchsia-400">
              <Cpu className="h-4 w-4" />
            </span>
            <span className="rounded-full border border-fuchsia-400/25 bg-fuchsia-400/10 px-2.5 py-0.5 text-[10.5px] font-medium text-fuchsia-300">
              پرامپت و مدل
            </span>
          </div>

          <div className="my-7 flex items-center justify-center">
            <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-fuchsia-400/35 bg-fuchsia-400/10">
              <Brain className="h-7 w-7 text-fuchsia-300 transition-transform duration-300 group-hover:scale-110" />
              <span className="absolute -end-1 -top-1 h-2.5 w-2.5 rounded-full bg-fuchsia-400 shadow-[0_0_12px_#e879f9]" />
            </div>
          </div>

          <div>
            <h3 className="font-hasti text-[19px] text-white">کارگاه پرامپت و هوش مصنوعی</h3>
            <p className="mt-1 text-[11.5px] text-zinc-400">
              تولید دستورهای مهندسی موشن و تایپوگرافی.
            </p>
          </div>
        </motion.button>
      </div>
    </section>
  );
};

/* ============================================================================
   ACT 06: CLOUD GATEWAY FINALE + VOLUMETRIC SCROLL-SCRUBBED SUNRISE HORIZON
   ============================================================================ */
export const GrandGatewayFinale: React.FC<{ onEnterWorkspace: () => void }> = ({
  onEnterWorkspace,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end end"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 82, damping: 24, mass: 0.65 });
  const sunX = useTransform(smooth, [0.05, 1], ["-28vw", "26vw"]);
  const sunY = useTransform(smooth, [0.05, 0.56, 1], [170, -14, 48]);
  const sunScale = useTransform(smooth, [0.05, 0.65, 1], [0.76, 1.1, 1.04]);
  const sunOpacity = useTransform(smooth, [0.04, 0.42, 1], [0.24, 0.88, 1]);
  const beamRotate = useTransform(smooth, [0, 1], [-16, 20]);
  const horizonGlowY = useTransform(smooth, [0.25, 1], [48, 0]);

  return (
    <footer
      ref={ref}
      className="relative overflow-hidden bg-gradient-to-b from-[#05060A] via-[#070912] to-[#030407] px-4 pb-0 pt-24 text-center sm:px-8 sm:pt-32"
    >
      {/* Realistic Scroll-Scrubbed Volumetric Sunrise Orb & Atmospheric Horizon Strictly Behind Cloud Card */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {/* Deep Atmospheric Horizon Warmth */}
        <motion.div
          style={reduced ? undefined : { opacity: sunOpacity }}
          className="absolute inset-x-0 top-10 h-[30rem]"
        >
          <div
            className="h-full w-full"
            style={{
              background:
                "radial-gradient(68% 58% at 50% 48%, rgba(245,158,11,0.16) 0%, rgba(234,88,12,0.09) 34%, rgba(56,189,248,0.05) 62%, transparent 82%)",
            }}
          />
        </motion.div>

        {/* Travelling Photographic Solar Orb + Corona + Subtle Diffraction Rays */}
        <motion.div
          style={
            reduced
              ? undefined
              : {
                  x: sunX,
                  y: sunY,
                  scale: sunScale,
                  opacity: sunOpacity,
                }
          }
          className="absolute start-1/2 top-16 flex -translate-x-1/2 items-center justify-center will-change-transform"
        >
          {/* Wide Atmospheric Scattering Bloom */}
          <div
            className="absolute h-[30rem] w-[30rem] rounded-full blur-[90px] sm:h-[38rem] sm:w-[38rem]"
            style={{
              background:
                "radial-gradient(circle, rgba(254,240,138,0.34) 0%, rgba(245,158,11,0.24) 32%, rgba(234,88,12,0.14) 58%, transparent 78%)",
            }}
          />

          {/* Volumetric Soft Conic Sunbeams */}
          <motion.div
            style={
              reduced
                ? undefined
                : {
                    rotate: beamRotate,
                    background:
                      "repeating-conic-gradient(from 0deg, rgba(253,224,71,0.18) 0deg 4deg, transparent 4deg 18deg)",
                    maskImage:
                      "radial-gradient(circle, rgba(0,0,0,0.95) 18%, rgba(0,0,0,0.4) 48%, transparent 72%)",
                    WebkitMaskImage:
                      "radial-gradient(circle, rgba(0,0,0,0.95) 18%, rgba(0,0,0,0.4) 48%, transparent 72%)",
                  }
            }
            className="absolute h-[24rem] w-[24rem] rounded-full mix-blend-screen blur-[1.5px] sm:h-[30rem] sm:w-[30rem]"
          />

          {/* Photographic Photosphere Core with Realistic Limb Darkening */}
          <div
            className="relative h-44 w-44 rounded-full sm:h-56 sm:w-56"
            style={{
              background:
                "radial-gradient(circle at 46% 44%, #FFFBEB 0%, #FEF08A 22%, #FBBF24 48%, #EA580C 76%, rgba(194,65,12,0.22) 94%, transparent 100%)",
              boxShadow:
                "0 0 70px 14px rgba(251,191,36,0.42), 0 0 150px 44px rgba(245,158,11,0.22), inset 0 0 28px rgba(255,255,255,0.65)",
            }}
          />

          {/* Horizontal Anamorphic Optical Streak */}
          <div
            className="absolute h-[3px] w-[24rem] rounded-full opacity-55 blur-[2px] sm:w-[34rem]"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(254,243,199,0.75) 50%, transparent)",
            }}
          />
        </motion.div>
      </div>

      <div className="relative z-10 mx-auto max-w-4xl">
        {/* Frosted Translucent Cloud Gateway Container Catching Solar Rim-Light Behind It */}
        <div
          className="relative z-10 border border-amber-200/[0.15] bg-gradient-to-b from-[#0D101B]/68 via-[#070911]/76 to-[#05060B]/84 px-6 py-14 shadow-[0_36px_110px_-24px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(254,243,199,0.2)] backdrop-blur-2xl sm:px-14"
          style={{
            borderRadius: "64px 44px 58px 42px / 44px 62px 46px 60px",
          }}
        >
          {/* Ambient Soft Catchlight */}
          <span
            aria-hidden
            className="pointer-events-none absolute -top-10 start-1/2 h-28 w-72 -translate-x-1/2 rounded-full bg-amber-400/12 blur-3xl"
          />

          <h2 className="font-hasti relative text-[30px] font-extrabold text-white sm:text-[42px]">
            آمادهٔ ورود به میزکار حرفه‌ای استودیوها هستید؟
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-[13px] leading-relaxed text-zinc-300/90 sm:text-[14.5px]">
            همهٔ ابزارهای فونت، فیزیک حرکت، شیدرها، سینت‌سایزر صدا و مخزن{" "}
            <span className="font-numeric">{faCount(DESIGN_LAB_TOTAL_FILES)}</span> اسکیل در یک محیط
            استودیویی با منوی کناری راست آمادهٔ استفاده هستند.
          </p>

          <div className="relative mt-7 flex justify-center">
            <GatewayFinaleButton onClick={onEnterWorkspace} />
          </div>

          {/* 7 Studio Quick-Jump Buttons — Bespoke Frame & Unique Hover Motion Each */}
          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-2.5">
            {QUICK_STUDIOS.map((st) => {
              const Icon = st.icon;
              const customShape =
                st.id === "fonts"
                  ? "rounded-[18px_8px_18px_8px] hover:rotate-1"
                  : st.id === "motion"
                    ? "rounded-full hover:-translate-y-1"
                    : st.id === "components"
                      ? "rounded-xl hover:scale-105"
                      : st.id === "sounds"
                        ? "rounded-2xl hover:skew-x-[-4deg]"
                        : st.id === "skills"
                          ? "rounded-[10px_20px_10px_20px] hover:-translate-y-1"
                          : st.id === "engines"
                            ? "rounded-lg hover:rotate-[-1.5deg]"
                            : "rounded-full hover:scale-105";

              return (
                <motion.button
                  key={st.path}
                  type="button"
                  whileHover={reduced ? undefined : { y: -3 }}
                  whileTap={reduced ? undefined : { scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  onClick={() => {
                    soundEngine.playTick(1.05);
                    navigate(st.path);
                  }}
                  className={cn(
                    "group relative inline-flex items-center gap-2 border border-white/[0.12] bg-[#0B0E18]/85 px-4 py-2 text-[11.5px] font-semibold text-zinc-200 backdrop-blur-md transition-colors hover:border-white/30 hover:text-white",
                    customShape
                  )}
                  style={{ boxShadow: `inset 0 1px 0 ${st.accent}26` }}
                >
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12"
                    style={{ backgroundColor: `${st.accent}1A`, color: st.accent }}
                  >
                    <Icon className="h-3 w-3" />
                  </span>
                  <span className="font-numeric">{st.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Expansive Final Scroll-Reactive Horizon Symphony */}
      <motion.div
        aria-hidden
        style={reduced ? undefined : { y: horizonGlowY }}
        className="pointer-events-none relative z-10 mt-20 h-44 w-full overflow-hidden sm:h-52"
      >
        <div
          className="absolute inset-x-0 bottom-0 h-full"
          style={{
            background:
              "radial-gradient(65% 100% at 50% 100%, rgba(var(--accent-glow),0.22) 0%, rgba(56,189,248,0.09) 42%, transparent 78%)",
          }}
        />
        <svg
          viewBox="0 0 1440 180"
          preserveAspectRatio="none"
          className="h-full w-full"
          fill="none"
        >
          <motion.path
            d="M0 155 Q 360 40 720 120 T 1440 80"
            stroke="var(--accent)"
            strokeOpacity="0.45"
            strokeWidth="1.6"
            initial={false}
            animate={
              reduced ? undefined : { pathLength: [0.35, 1, 0.35], opacity: [0.25, 0.75, 0.25] }
            }
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.path
            d="M0 120 Q 420 175 780 95 T 1440 135"
            stroke="#38BDF8"
            strokeOpacity="0.35"
            strokeWidth="1.2"
            initial={false}
            animate={
              reduced ? undefined : { pathLength: [0.85, 0.3, 0.85], opacity: [0.55, 0.2, 0.55] }
            }
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          />
        </svg>
      </motion.div>
    </footer>
  );
};

export const ScrollytellingStages: React.FC<ScrollytellingStagesProps> = ({
  onOpenPillar,
  onOpenFont,
  onEnterWorkspace,
}) => (
  <>
    <StickyGirihTheater />
    <SpecimenLabs onOpenFont={onOpenFont} />
    <DualLaneVaultStream onOpenPillar={onOpenPillar} />
    <StudioBentoShowcase />
    <GrandGatewayFinale onEnterWorkspace={onEnterWorkspace} />
  </>
);
