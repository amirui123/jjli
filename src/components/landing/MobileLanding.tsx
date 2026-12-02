import React, { useMemo, useRef, useState } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowLeft, Brain, Cpu, Layers, Waves } from "lucide-react";
import { SHADERS } from "../../engines/shaderLab";
import { soundEngine } from "../../engines/soundEngine";
import { faCount } from "../../lib/format";
import { TOOLKIT_STATS } from "../../data/toolkitStats";
import { DESIGN_LAB_TOTAL_FILES } from "../../data/designLabManifest";
import type { PersianFontItem } from "../../data/persianFontsCatalog";
import { navigate } from "../../lib/router";
import { BrandLogo } from "../../shell/BrandLogo";
import { cn } from "../../ui/kit";
import { ShaderSurface } from "../ShaderSurface";
import { HeroActionButtons } from "./HeroActionButtons";
import {
  DualLaneVaultStream,
  GrandGatewayFinale,
  SPRING_PRESETS,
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
    accent: "#E8B33A",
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
    accent: "#22D3EE",
    from: { x: 36, y: 24, rotate: -1.5 },
  },
  {
    id: "peyda",
    name: "فونت پیدا",
    sample: "توازن هندسی تمیز",
    tag: "کنتراست OLED",
    fontClass: "font-sans text-[17px] font-black leading-[1.7]",
    accent: "#A78BFA",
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
  const shaderRef = useRef<HTMLDivElement | null>(null);
  const shaderInView = useInView(shaderRef, { amount: 0.15 });
  const [presetIdx, setPresetIdx] = useState(0);
  const activePreset = SPRING_PRESETS[presetIdx];

  const { scrollYProgress } = useScroll();
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 100, damping: 24, mass: 0.5 });
  const ringRotateA = useTransform(smoothScroll, [0, 0.3], [0, 48]);
  const ringRotateB = useTransform(smoothScroll, [0, 0.3], [0, -34]);

  const heroShader = useMemo(() => SHADERS.find((s) => s.id === "mesh-aurora") ?? SHADERS[0], []);
  const shaderCards = useMemo(() => {
    const ids = ["mesh-aurora", "persian-kinetic-vortex", "neon-calligraphy-laser"];
    return ids.map((id) => SHADERS.find((s) => s.id === id) ?? SHADERS[0]);
  }, []);

  return (
    <div
      className="relative overflow-x-clip bg-[#070910] text-[#F4F1EA]"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      {/* Top Safe-Area Optical Progress Laser */}
      <motion.div
        style={{ scaleX: smoothScroll, transformOrigin: "right" }}
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] bg-gradient-to-l from-[#E8B33A] via-cyan-400 to-violet-400"
      />

      {/* =====================================================================
          MOBILE ACT 01: PORTRAIT OLED HERO WITH MULTI-VECTOR KINETIC WORDS
         ===================================================================== */}
      <section
        className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-4 pb-8"
        style={{ paddingTop: "max(2.25rem, env(safe-area-inset-top, 2.25rem))" }}
      >
        {/* Subtle Portrait GLSL Aurora & OLED Charcoal Vignette */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.26]">
          <ShaderSurface
            def={heroShader}
            speed={0.22}
            scale={1.35}
            hue={0.12}
            warp={0.75}
            grain={0.12}
            interactive={false}
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: "radial-gradient(85% 68% at 50% 42%, rgba(7,9,16,0.78) 0%, #070910 88%)",
          }}
        />

        {/* Rotating Girih Orbit Proportioned Cleanly for 360px-440px Portrait */}
        <motion.svg
          aria-hidden
          viewBox="0 0 360 360"
          style={reduced ? undefined : { rotate: ringRotateA }}
          className="pointer-events-none absolute start-1/2 top-[40%] h-[82vw] max-h-[340px] w-[82vw] max-w-[340px] -translate-x-1/2 -translate-y-1/2 opacity-[0.09]"
          fill="none"
        >
          <circle
            cx="180"
            cy="180"
            r="154"
            stroke="#E8B33A"
            strokeWidth="0.9"
            strokeDasharray="3 8"
          />
          <polygon
            points="180,18 294,66 342,180 294,294 180,342 66,294 18,180 66,66"
            stroke="#22D3EE"
            strokeWidth="0.8"
          />
        </motion.svg>
        <motion.svg
          aria-hidden
          viewBox="0 0 360 360"
          style={reduced ? undefined : { rotate: ringRotateB }}
          className="pointer-events-none absolute start-1/2 top-[40%] h-[62vw] max-h-[260px] w-[62vw] max-w-[260px] -translate-x-1/2 -translate-y-1/2 opacity-[0.08]"
          fill="none"
        >
          <rect x="78" y="78" width="204" height="204" rx="28" stroke="#F4F1EA" strokeWidth="0.8" />
        </motion.svg>

        {/* Top Calm Breathing Space + Multi-Direction Calligraphic Hero Headline */}
        <div className="relative z-10 my-auto flex flex-col items-center pt-4 text-center">
          <h1
            data-testid="hero-headline"
            style={{
              fontFamily: activeHeroFont.family,
              lineHeight: activeHeroFont.recommendedLineHeight ?? 2.05,
            }}
            className="flex w-full flex-col items-center justify-center gap-2 text-[clamp(34px,10.2vw,48px)]"
          >
            {HERO_CHOREO_LINES.map((line, lIdx) => (
              <span key={lIdx} className="flex flex-wrap items-center justify-center gap-x-2.5">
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
                      "inline-block will-change-transform",
                      line.goldLine
                        ? "bg-gradient-to-l from-amber-200 via-[#E8B33A] to-amber-100 bg-clip-text text-transparent"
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
            className="mt-4 max-w-[330px] text-[13px] leading-[1.85] text-zinc-300/90"
          >
            <span className="font-numeric">{faCount(DESIGN_LAB_TOTAL_FILES)}</span> اسکیل مهندسی،{" "}
            <span className="font-numeric">{faCount(TOOLKIT_STATS.fonts)}</span> فونت اصیل و{" "}
            <span className="font-numeric">{faCount(TOOLKIT_STATS.components)}</span> کامپوننت بومی
            — بهینه‌شده برای موبایل و دسکتاپ.
          </motion.p>
        </div>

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
                        ? "border border-[#E8B33A]/55 bg-[#E8B33A]/16 text-amber-200 shadow-[0_0_16px_-6px_rgba(232,179,58,0.65)]"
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
      <section
        aria-label="مانیفست مهندسی حرکت"
        className="relative overflow-hidden bg-gradient-to-b from-[#070910] via-[#0B0F1A] to-[#070910] px-4 py-20 text-center"
      >
        <motion.div
          initial={reduced ? undefined : { opacity: 0, scale: 0.72, rotate: -18 }}
          whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
          viewport={{ once: false, amount: 0.35 }}
          transition={MOBILE_SPRING}
          className="mx-auto mb-7 flex items-center justify-center"
        >
          <BrandLogo size="lg" bare active />
        </motion.div>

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
                  "bg-gradient-to-l from-amber-200 via-[#E8B33A] to-cyan-300 bg-clip-text text-transparent"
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
                    ? "border-cyan-400/60 bg-cyan-400/15 text-white shadow-[0_0_20px_-8px_rgba(34,211,238,0.65)]"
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

        {/* Lab C: Portrait Swipeable GLSL Shader Deck */}
        <div ref={shaderRef} className="space-y-4">
          <h2 className="font-hasti text-center text-[25px] text-[#F4F1EA]">
            شیدرهای زنده در مرورگر
          </h2>
          <div className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-2 pb-2 studio-scroll">
            {shaderCards.map((shader, idx) => (
              <motion.button
                key={shader.id}
                type="button"
                aria-label={shader.nameFa}
                initial={reduced ? undefined : { opacity: 0, y: 24, scale: 0.92 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ ...MOBILE_SPRING, delay: idx * 0.08 }}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={() => {
                  soundEngine.playSnap();
                  navigate("/studio/engines");
                }}
                className="relative h-56 w-[78vw] max-w-[290px] shrink-0 snap-center overflow-hidden rounded-[26px] border border-white/[0.12] bg-[#0B0E17]"
              >
                <ShaderSurface
                  def={shader}
                  paused={!shaderInView}
                  speed={0.45}
                  scale={1.2}
                  hue={idx === 0 ? 0.1 : idx === 1 ? 0.55 : 0.78}
                  warp={0.95}
                  grain={0.12}
                  interactive={false}
                  className="h-full w-full"
                />
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          MOBILE ACT 04: AUTO-STREAMING BIDIRECTIONAL 11 PILLARS
         ===================================================================== */}
      <DualLaneVaultStream onOpenPillar={onOpenPillar} />

      {/* =====================================================================
          MOBILE ACT 05: COMPACT OLED STEPPED STUDIO CARDS (OPPOSING VECTORS)
         ===================================================================== */}
      <section aria-label="سایر استودیوها" className="space-y-3 px-4 py-12">
        <motion.button
          type="button"
          initial={reduced ? undefined : { opacity: 0, x: 42 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={MOBILE_SPRING}
          whileTap={reduced ? undefined : { scale: 0.97 }}
          onClick={() => {
            soundEngine.playSnap();
            navigate("/studio/components");
          }}
          className="flex w-full items-center justify-between gap-3 rounded-3xl border border-emerald-400/25 bg-[#0D121D] p-4 text-start"
        >
          <div className="space-y-1">
            <span className="font-numeric inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
              <Layers className="h-3.5 w-3.5" />
              <span>{faCount(TOOLKIT_STATS.components)} سورس کامپوننت</span>
            </span>
            <h3 className="font-hasti text-[19px] text-white">استودیو کامپوننت و الگوهای رابط</h3>
          </div>
          <ArrowLeft className="h-4 w-4 shrink-0 text-emerald-300" />
        </motion.button>

        <div className="grid grid-cols-2 gap-3">
          <motion.button
            type="button"
            initial={reduced ? undefined : { opacity: 0, x: 34, y: 20 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={MOBILE_SPRING}
            whileTap={reduced ? undefined : { scale: 0.97 }}
            onClick={() => {
              soundEngine.playSnap();
              navigate("/studio/sounds");
            }}
            className="flex flex-col justify-between rounded-3xl border border-rose-400/25 bg-[#120E16] p-4 text-start"
          >
            <div className="flex items-center justify-between">
              <Waves className="h-4 w-4 text-rose-400" />
              <span className="font-numeric text-[10px] font-bold text-rose-300">
                {faCount(TOOLKIT_STATS.sounds)} صدا
              </span>
            </div>
            <h3 className="mt-4 font-hasti text-[17px] text-white">سینت‌سایزر صدا</h3>
          </motion.button>

          <motion.button
            type="button"
            initial={reduced ? undefined : { opacity: 0, x: -34, y: 20 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={MOBILE_SPRING}
            whileTap={reduced ? undefined : { scale: 0.97 }}
            onClick={() => {
              soundEngine.playSnap();
              navigate("/studio/ai");
            }}
            className="flex flex-col justify-between rounded-3xl border border-fuchsia-400/25 bg-[#130E1C] p-4 text-start"
          >
            <div className="flex items-center justify-between">
              <Cpu className="h-4 w-4 text-fuchsia-400" />
              <Brain className="h-4 w-4 text-fuchsia-300" />
            </div>
            <h3 className="mt-4 font-hasti text-[17px] text-white">هوش مصنوعی و پرامپت</h3>
          </motion.button>
        </div>
      </section>

      {/* =====================================================================
          MOBILE ACT 06: VOLUMETRIC SOLAR HORIZON GATEWAY FINALE
         ===================================================================== */}
      <GrandGatewayFinale onEnterWorkspace={onEnterWorkspace} />
    </div>
  );
};
