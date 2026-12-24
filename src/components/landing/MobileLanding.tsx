import React, { useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { soundEngine } from "../../engines/soundEngine";
import { faCount } from "../../lib/format";
import { TOOLKIT_STATS } from "../../data/toolkitStats";
import { DESIGN_LAB_TOTAL_FILES } from "../../data/designLabManifest";
import type { PersianFontItem } from "../../data/persianFontsCatalog";
import { navigate } from "../../lib/router";
import { cn } from "../../ui/kit";
import { HeroActionButtons } from "./HeroActionButtons";
import {
  DualLaneVaultStream,
  GrandGatewayFinale,
  NeuralBrainArtwork,
  SPRING_PRESETS,
  SamsungWaveVisualizer,
  ScrollShaderDeck,
  SpringHarmonicCanvas,
} from "./ScrollytellingStages";

interface MobileLandingProps {
  activeHeroFont: PersianFontItem;
  heroFonts: readonly { id: string; label: string }[];
  heroFontId: string;
  onSelectHeroFont: (id: string) => void;
  onOpenFont: (fontId: string) => void;
  onOpenPillar: (pillarId: string) => void;
  onEnterWorkspace: () => void;
}

const MOBILE_SPRING = {
  type: "spring" as const,
  stiffness: 150,
  damping: 20,
  mass: 0.88,
};

/** Opposing orbital vectors so each Persian headline cluster sweeps in cleanly from unique corners. */
const HERO_CHOREO_LINES = [
  {
    words: [
      { text: "هر واژه،", from: { x: 46, y: -38, rotate: 7 } },
      { text: "یک حرکت", from: { x: -48, y: -30, rotate: -6 } },
    ],
    goldLine: false,
  },
  {
    words: [
      { text: "هر حرکت،", from: { x: -42, y: 36, rotate: 5 } },
      { text: "یک نفس", from: { x: 44, y: 40, rotate: -5 } },
    ],
    goldLine: true,
  },
] as const;

const MOBILE_MANIFESTO_WORDS = [
  { text: "طراحی", from: { x: 28, y: -28, rotate: 5 } },
  { text: "راست‌به‌چپِ", from: { x: -24, y: -22, rotate: -4 } },
  { text: "ماندگار،", from: { x: 0, y: 26, rotate: 0 } },
  { text: "اتفاقی", from: { x: 32, y: 18, rotate: 4 } },
  { text: "نیست؛", from: { x: -30, y: 20, rotate: -4 } },
  { text: "تلاقی", from: { x: 22, y: -26, rotate: 3 } },
  { text: "هندسهٔ", from: { x: -28, y: -20, rotate: -5 }, accent: true },
  { text: "کالیگرافی،", from: { x: 0, y: 28, rotate: 0 } },
  { text: "فیزیکِ", from: { x: 30, y: -16, rotate: 4 } },
  { text: "۱۲۰", from: { x: -26, y: 24, rotate: -4 }, accent: true },
  { text: "هرتزی", from: { x: 24, y: 24, rotate: 3 }, accent: true },
  { text: "و", from: { x: 0, y: -18, rotate: 0 } },
  { text: "رنگِ", from: { x: -24, y: -24, rotate: -3 } },
  { text: "سنجیده", from: { x: 28, y: 22, rotate: 3 } },
  { text: "است.", from: { x: 0, y: 28, rotate: 0 } },
] as const;

const MOBILE_FONTS_DECK = [
  {
    id: "iran-nastaliq",
    name: "ایران‌نستعلیق",
    sample: "شکوه خطِ فارسی",
    tag: "ارتفاع سطر کشیده",
    fontClass: "font-nastaliq text-[25px] leading-[2.2]",
    accent: "#C9A45C",
    from: { x: 36, y: -24, rotate: 2 },
  },
  {
    id: "hasti",
    name: "فونت هستی",
    sample: "تیتر نمایشی مدرن",
    tag: "مهندسی تیتر و بنر",
    fontClass: "font-hasti text-[22px] leading-[1.6]",
    accent: "#FACC15",
    from: { x: -36, y: -24, rotate: -2 },
  },
  {
    id: "vazirmatn",
    name: "وزیرمتن متغیر",
    sample: "وزن ۱۰۰ تا ۹۰۰ دقیق",
    tag: "اعداد هم‌عرض رابط",
    fontClass: "font-numeric font-sans text-[17px] font-bold leading-[1.7]",
    accent: "#52A69F",
    from: { x: 36, y: 24, rotate: -1.5 },
  },
  {
    id: "peyda",
    name: "فونت پیدا",
    sample: "توازن هندسی تمیز",
    tag: "کنتراست OLED",
    fontClass: "font-sans text-[17px] font-black leading-[1.7]",
    accent: "#9D8BBF",
    from: { x: -36, y: 24, rotate: 1.5 },
  },
] as const;

/**
 * Mobile-Tailored Landing Experience (360px Galaxy S24/S25 -> 440px iPhone Pro Max):
 * Engineered with stepped OLED charcoal luminance, safe-area inset guards,
 * lower-thumb-zone primary navigation/CTAs, and multi-vector kinetic motion graphics.
 */
export const MobileLanding: React.FC<MobileLandingProps> = ({
  activeHeroFont,
  heroFonts,
  heroFontId,
  onSelectHeroFont,
  onOpenFont,
  onOpenPillar,
  onEnterWorkspace,
}) => {
  const reduced = useReducedMotion();
  const [presetIdx, setPresetIdx] = useState(0);
  const activePreset = SPRING_PRESETS[presetIdx];

  const { scrollYProgress } = useScroll();
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 100, damping: 24, mass: 0.5 });
  const ringRotateA = useTransform(smoothScroll, [0, 0.3], [0, 48]);
  const ringRotateB = useTransform(smoothScroll, [0, 0.3], [0, -34]);
  const scrollCueOpacity = useTransform(smoothScroll, [0, 0.08], [0.8, 0]);

  return (
    <div
      className="relative overflow-x-clip bg-[#070910] text-[#F4F1EA]"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      {/* Top Safe-Area Optical Progress Laser */}
      <motion.div
        style={{ scaleX: smoothScroll, transformOrigin: "right" }}
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] bg-gradient-to-l from-[#C9A45C] via-cyan-400 to-violet-400"
      />

      {/* =====================================================================
          MOBILE ACT 01: PORTRAIT OLED HERO WITH MULTI-VECTOR KINETIC WORDS
         ===================================================================== */}
      <section
        className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-4 pb-8"
        style={{ paddingTop: "max(2.25rem, env(safe-area-inset-top, 2.25rem))" }}
      >
        {/* Subtle Obsidian Portrait Aurora & Charcoal Vignette */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.46]"
          style={{
            background:
              "radial-gradient(66% 52% at 50% 40%, rgba(212,175,99,0.12) 0%, rgba(110,155,181,0.05) 45%, transparent 76%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: "radial-gradient(85% 68% at 50% 42%, rgba(5,6,10,0.93) 0%, #070910 88%)",
          }}
        />

        {/* Rotating Girih Orbit Proportioned Cleanly for 360px-440px Portrait */}
        <motion.svg
          aria-hidden
          viewBox="0 0 360 360"
          style={{
            ...(reduced ? {} : { rotate: ringRotateA }),
            maskImage:
              "radial-gradient(circle at 50% 50%, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.38) 40%, #000 68%)",
          }}
          className="pointer-events-none absolute start-1/2 top-[40%] h-[82vw] max-h-[340px] w-[82vw] max-w-[340px] -translate-x-1/2 -translate-y-1/2 opacity-[0.19]"
          fill="none"
        >
          <circle
            cx="180"
            cy="180"
            r="154"
            stroke="#C9A45C"
            strokeWidth="1.05"
            strokeDasharray="3 8"
          />
          <polygon
            points="180,18 294,66 342,180 294,294 180,342 66,294 18,180 66,66"
            stroke="#52A69F"
            strokeWidth="1.0"
          />
        </motion.svg>
        <motion.svg
          aria-hidden
          viewBox="0 0 360 360"
          style={{
            ...(reduced ? {} : { rotate: ringRotateB }),
            maskImage:
              "radial-gradient(circle at 50% 50%, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.38) 40%, #000 68%)",
          }}
          className="pointer-events-none absolute start-1/2 top-[40%] h-[62vw] max-h-[260px] w-[62vw] max-w-[260px] -translate-x-1/2 -translate-y-1/2 opacity-[0.15]"
          fill="none"
        >
          <rect x="78" y="78" width="204" height="204" rx="28" stroke="#F4F1EA" strokeWidth="0.9" />
        </motion.svg>

        {/* Top Calm Breathing Space + Multi-Direction Calligraphic Hero Headline */}
        <div className="relative z-10 my-auto flex flex-col items-center pt-4 text-center">
          <h1
            data-testid="hero-headline"
            style={{
              fontFamily: activeHeroFont.family,
              lineHeight:
                heroFontId === "iran-nastaliq"
                  ? 2.4
                  : (activeHeroFont.recommendedLineHeight ?? 2.05),
            }}
            className="inline-flex flex-col items-center justify-center gap-2 overflow-visible text-[clamp(34px,10.2vw,48px)]"
          >
            {HERO_CHOREO_LINES.map((line, lIdx) => (
              <span
                key={lIdx}
                className="flex flex-wrap items-center justify-center gap-x-2.5 overflow-visible"
              >
                {line.words.map((w, wIdx) => (
                  <motion.span
                    key={w.text}
                    initial={reduced ? undefined : { opacity: 0, ...w.from, scale: 0.92 }}
                    animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
                    transition={{
                      ...MOBILE_SPRING,
                      delay: 0.1 + (lIdx * 2 + wIdx) * 0.11,
                    }}
                    className={cn(
                      "inline-block overflow-visible px-1.5 py-2 will-change-transform",
                      line.goldLine
                        ? "bg-gradient-to-l from-amber-200 via-[#C9A45C] to-amber-100 bg-clip-text text-transparent"
                        : "text-[#F4F1EA]"
                    )}
                  >
                    {w.text}
                  </motion.span>
                ))}
              </span>
            ))}
          </h1>

          <motion.p
            initial={reduced ? undefined : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...MOBILE_SPRING, delay: 0.52 }}
            className="mt-3 max-w-[330px] text-[13px] leading-[1.85] text-zinc-300/90"
          >
            <span className="font-numeric">{faCount(DESIGN_LAB_TOTAL_FILES)}</span> اسکیل مهندسی،{" "}
            <span className="font-numeric">{faCount(TOOLKIT_STATS.fonts)}</span> فونت اصیل و{" "}
            <span className="font-numeric">{faCount(TOOLKIT_STATS.sounds)}</span> افکت صوتی —
            بهینه‌شده برای موبایل و دسکتاپ.
          </motion.p>
        </div>

        {/* Subtle Mobile Corner Scroll Indicator (GPU CSS, paused behind intro) */}
        {!reduced && (
          <motion.div
            aria-hidden
            style={{ opacity: scrollCueOpacity }}
            className="pointer-events-none absolute bottom-28 end-4 z-10 flex flex-col items-center gap-1"
          >
            <span className="relative h-8 w-px overflow-hidden bg-white/15">
              <span className="hero-scroll-drop absolute inset-x-0 h-4 bg-gradient-to-b from-transparent via-[#C9A45C] to-transparent" />
            </span>
          </motion.div>
        )}

        {/* Natural Lower Thumb-Zone Action Cluster */}
        <div className="relative z-10 mx-auto w-full max-w-[360px] space-y-4 text-center">
          <div className="flex justify-center">
            <HeroActionButtons
              skillCountLabel={faCount(DESIGN_LAB_TOTAL_FILES)}
              onEnterWorkspace={onEnterWorkspace}
            />
          </div>

          <motion.div
            initial={reduced ? undefined : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...MOBILE_SPRING, delay: 0.65 }}
            className="rounded-2xl border border-white/[0.08] bg-[#0B0F1A]/88 p-2 backdrop-blur-xl"
          >
            <div className="grid grid-cols-4 gap-1">
              {heroFonts.map((f) => {
                const active = heroFontId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onSelectHeroFont(f.id)}
                    aria-pressed={active}
                    className={cn(
                      "min-h-[38px] rounded-xl px-1.5 text-[10.5px] font-semibold transition-all active:scale-95",
                      active
                        ? "border border-[#C9A45C]/55 bg-[#C9A45C]/16 text-amber-200 shadow-[0_0_16px_-6px_rgba(201,164,92,0.65)]"
                        : "text-zinc-400 hover:text-zinc-200"
                    )}
                  >
                    {f.label.replace("فونت ", "")}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      </section>

      {/* =====================================================================
          MOBILE ACT 02: BARE BRAND LOGO & MULTI-VECTOR KINETIC MANIFESTO
         ===================================================================== */}
      <div className="landing-below-fold">
        <section
          aria-label="مانیفست مهندسی حرکت"
          className="relative overflow-hidden bg-gradient-to-b from-[#070910] via-[#0B0F1A] to-[#070910] px-4 py-20 text-center"
        >
          <h2 className="font-hasti mx-auto flex max-w-[340px] flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-[24px] font-extrabold leading-[1.72] text-[#F4F1EA]">
            {MOBILE_MANIFESTO_WORDS.map((w, idx) => (
              <motion.span
                key={`${w.text}-${idx}`}
                initial={reduced ? undefined : { opacity: 0, ...w.from }}
                whileInView={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                viewport={{ once: false, amount: 0.3 }}
                transition={{ ...MOBILE_SPRING, delay: Math.min(0.45, idx * 0.035) }}
                className={cn(
                  "inline-block will-change-transform",
                  "accent" in w &&
                    w.accent &&
                    "bg-gradient-to-l from-amber-200 via-[#C9A45C] to-cyan-300 bg-clip-text text-transparent"
                )}
              >
                {w.text}
              </motion.span>
            ))}
          </h2>
        </section>

        {/* =====================================================================
          MOBILE ACT 03: SPRING HARMONICS + FONT CARDS + SWIPE SHADERS
         ===================================================================== */}
        <section aria-label="نمونههای زنده استودیوها" className="space-y-16 px-4 py-12">
          {/* Lab A: Dramatic Top-Left Card + Multi-Color Ribbons + Thumb Preset Switcher */}
          <div className="space-y-5">
            <motion.div
              initial={reduced ? undefined : { opacity: 0, x: 34 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.3 }}
              transition={MOBILE_SPRING}
              className="text-start"
            >
              <h2 className="font-hasti text-[26px] leading-[1.5] text-[#F4F1EA]">
                حرکت با معادلات دیفرانسیل فنر؛
                <span className="block text-cyan-300">نه تایمرهای خطی</span>
              </h2>
            </motion.div>

            <SpringHarmonicCanvas preset={activePreset} compact />

            <div className="grid grid-cols-2 gap-2.5">
              {SPRING_PRESETS.map((p, idx) => (
                <motion.button
                  key={p.id}
                  type="button"
                  whileTap={reduced ? undefined : { scale: 0.95 }}
                  onClick={() => {
                    soundEngine.playTick(1.05);
                    setPresetIdx(idx);
                  }}
                  className={cn(
                    "min-h-[44px] rounded-2xl border px-3 text-[12.5px] font-bold transition-colors",
                    presetIdx === idx
                      ? "border-cyan-400/60 bg-cyan-400/15 text-white shadow-[0_0_20px_-8px_rgba(82,166,159,0.65)]"
                      : "border-white/[0.09] bg-[#0B0F1A] text-zinc-300"
                  )}
                >
                  {p.label}
                </motion.button>
              ))}
              <motion.button
                type="button"
                whileTap={reduced ? undefined : { scale: 0.95 }}
                onClick={() => {
                  soundEngine.playSnap();
                  navigate("/studio/motion");
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-cyan-400/45 bg-gradient-to-l from-cyan-400/20 to-cyan-500/10 px-3 text-[12px] font-bold text-cyan-100"
              >
                <span>استودیو موشن</span>
                <ArrowLeft className="h-3.5 w-3.5" />
              </motion.button>
            </div>
          </div>

          {/* Lab B: Stepped Tonal OLED Font Specimen Cards Entering From Opposing Corners */}
          <div className="space-y-4">
            <h2 className="font-hasti text-[25px] leading-[1.55] text-[#F4F1EA]">
              شکوه نستعلیق و تایپوگرافی دقیق
            </h2>

            <div className="grid grid-cols-2 gap-3">
              {MOBILE_FONTS_DECK.map((card) => (
                <motion.button
                  key={card.id}
                  type="button"
                  initial={reduced ? undefined : { opacity: 0, ...card.from }}
                  whileInView={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                  viewport={{ once: false, amount: 0.25 }}
                  transition={MOBILE_SPRING}
                  whileTap={reduced ? undefined : { scale: 0.96 }}
                  onClick={() => onOpenFont(card.id)}
                  className="flex min-h-[138px] flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0E1320] p-3.5 text-start shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold" style={{ color: card.accent }}>
                      {card.name}
                    </span>
                    <ArrowLeft className="h-3 w-3 text-zinc-400" />
                  </div>
                  <div className={cn("my-1.5 text-white", card.fontClass)}>{card.sample}</div>
                  <div className="text-[10px] text-zinc-400">{card.tag}</div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Lab C: Matching Sticky Scroll-Driven Alternating Shuffle Shader Deck */}
          <ScrollShaderDeck compact title="شیدرهای زنده در مرورگر" />
        </section>

        {/* =====================================================================
          MOBILE ACT 04: COMPACT STAGGERED OBSIDIAN CONSTELLATION PILLARS
         ===================================================================== */}
        <DualLaneVaultStream onOpenPillar={onOpenPillar} />

        {/* =====================================================================
          MOBILE ACT 05: AUTONOMOUS ANIMATED STUDIO CARDS (NO TOUCH REQUIRED)
         ===================================================================== */}
        <section aria-label="سایر استودیوها" className="px-4 py-12">
          <div className="grid grid-cols-2 gap-3">
            <motion.button
              type="button"
              initial={reduced ? undefined : { opacity: 0, x: 24, y: 16 }}
              whileInView={{ opacity: 1, x: 0, y: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={MOBILE_SPRING}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={() => {
                soundEngine.playSnap();
                navigate("/studio/sounds");
              }}
              className="flex min-h-[146px] flex-col justify-between overflow-hidden rounded-[26px_14px_26px_14px] border border-rose-400/30 bg-gradient-to-br from-[#160E17] via-[#0B0D14] to-[#080A10] p-3.5 text-start"
            >
              <div className="flex w-full items-center justify-center py-1">
                <SamsungWaveVisualizer reduced={reduced} compact />
              </div>
              <h3 className="mt-2 font-hasti text-[15.5px] leading-snug text-white">
                سینت‌سایزر صدا
              </h3>
            </motion.button>

            <motion.button
              type="button"
              initial={reduced ? undefined : { opacity: 0, x: -24, y: 16 }}
              whileInView={{ opacity: 1, x: 0, y: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={MOBILE_SPRING}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={() => {
                soundEngine.playSnap();
                navigate("/studio/ai");
              }}
              className="flex min-h-[146px] flex-col justify-between overflow-hidden rounded-[14px_26px_14px_26px] border border-fuchsia-400/30 bg-gradient-to-bl from-[#150E1E] via-[#0B0D14] to-[#080A10] p-3.5 text-start"
            >
              <div className="flex w-full items-center justify-center py-1">
                <NeuralBrainArtwork reduced={reduced} compact />
              </div>
              <h3 className="mt-2 font-hasti text-[15.5px] leading-snug text-white">
                هوش مصنوعی و پرامپت
              </h3>
            </motion.button>
          </div>
        </section>

        {/* =====================================================================
          MOBILE ACT 06: VOLUMETRIC SOLAR HORIZON GATEWAY FINALE
         ===================================================================== */}
        <GrandGatewayFinale onEnterWorkspace={onEnterWorkspace} />
      </div>
    </div>
  );
};
