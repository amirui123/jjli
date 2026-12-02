import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { PERSIAN_FONT_CATALOG } from "../data/persianFontsCatalog";
import { TOOLKIT_STATS } from "../data/toolkitStats";
import { DESIGN_LAB_PILLARS, DESIGN_LAB_TOTAL_FILES } from "../data/designLabManifest";
import { designLabFileUrl } from "../lib/designLabPath";
import { navigate } from "../lib/router";
import { writePersisted } from "../lib/store";
import { soundEngine } from "../engines/soundEngine";
import { faCount } from "../lib/format";
import { cn } from "../ui/kit";
import { ShaderSurface } from "../components/ShaderSurface";
import { SHADERS } from "../engines/shaderLab";
import { HERO_LINES } from "../shell/introCopy";
import { HeroActionButtons } from "../components/landing/HeroActionButtons";
import { ScrollytellingStages } from "../components/landing/ScrollytellingStages";
import { MobileLanding } from "../components/landing/MobileLanding";

const SPRING_SILK = {
  type: "spring" as const,
  stiffness: 110,
  damping: 20,
  mass: 0.9,
};

const HERO_FONTS = [
  { id: "iran-nastaliq", label: "ایران‌نستعلیق" },
  { id: "hasti", label: "فونت هستی" },
  { id: "vazirmatn", label: "وزیرمتن" },
  { id: "peyda", label: "پیدا" },
] as const;

export const Landing: React.FC = () => {
  const [heroFontId, setHeroFontId] = useState<string>("iran-nastaliq");
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(max-width: 639px)").matches;
  });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const heroSlideX = isMobile ? 54 : 165;

  const activeHeroFont =
    PERSIAN_FONT_CATALOG.find((f) => f.id === heroFontId) ?? PERSIAN_FONT_CATALOG[0];
  const heroShader = SHADERS.find((s) => s.id === "mesh-aurora") ?? SHADERS[0];

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 24,
    mass: 0.55,
  });

  const heroParallaxY = useTransform(smoothProgress, [0, 0.22], [0, -48]);
  const mandalaRotate = useTransform(smoothProgress, [0, 0.25], [0, 42]);
  const secondaryRingRotate = useTransform(smoothProgress, [0, 0.25], [0, -28]);

  const onHeroMouseMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduced || e.pointerType === "touch") return;
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--hx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--hy", `${e.clientY - rect.top}px`);
  };

  const openFontInStudio = (fontId: string) => {
    soundEngine.playTick(1.05);
    setHeroFontId(fontId);
    writePersisted("studio-fonts", { fontId });
    navigate("/studio/fonts");
  };

  const openPillarInSkills = (pillarId: string) => {
    soundEngine.playTick(1.05);
    const pillar = DESIGN_LAB_PILLARS.find((p) => p.id === pillarId);
    const firstSc = pillar?.subcategories[0];
    const firstFile = firstSc?.files[0];
    const firstUrl =
      pillar && firstSc && firstFile
        ? designLabFileUrl(pillar.id, firstSc.id, firstFile[0])
        : undefined;
    writePersisted("studio-skills-pick-v2", {
      pillarId,
      ...(firstUrl ? { vaultUrl: firstUrl } : {}),
    });
    navigate("/studio/skills");
  };

  const enterWorkspace = () => {
    navigate("/dashboard");
  };

  if (isMobile) {
    return (
      <MobileLanding
        activeHeroFont={activeHeroFont}
        heroFonts={HERO_FONTS}
        heroFontId={heroFontId}
        onSelectHeroFont={(id) => {
          soundEngine.playTick(1);
          setHeroFontId(id);
        }}
        onOpenFont={openFontInStudio}
        onOpenPillar={openPillarInSkills}
        onEnterWorkspace={enterWorkspace}
      />
    );
  }

  return (
    <div ref={containerRef} className="relative overflow-x-clip">
      {/* Top Optical Scroll Laser Progress */}
      <motion.div
        style={{ scaleX: smoothProgress, transformOrigin: "right" }}
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] bg-gradient-to-l from-[color:var(--accent)] via-cyan-400 to-violet-400"
      />

      {/* =====================================================================
         ACT 01: STANDALONE MINIMAL OBSIDIAN HERO STAGE
         ===================================================================== */}
      <section
        ref={heroRef}
        onPointerMove={onHeroMouseMove}
        className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 py-12 sm:px-10"
        style={{
          backgroundImage:
            "radial-gradient(560px circle at var(--hx, 50%) var(--hy, 45%), rgba(var(--accent-glow),0.13), transparent 68%)",
        }}
      >
        {/* Ambient GLSL Aurora Field */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.28]">
          <ShaderSurface
            def={heroShader}
            speed={0.24}
            scale={1.35}
            hue={0.12}
            warp={0.75}
            grain={0.14}
            interactive={false}
            className="h-full w-full"
          />
        </div>

        {/* Radial Vignette Masking for OLED Contrast */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: "radial-gradient(62% 62% at 50% 45%, rgba(5,6,10,0.88) 0%, #05060A 86%)",
          }}
        />

        {/* Dual Counter-Rotating Persian Kinetic Astrolabe + Calibration Orbit */}
        <motion.svg
          aria-hidden
          viewBox="0 0 640 640"
          style={reduced ? undefined : { rotate: mandalaRotate }}
          className="pointer-events-none absolute h-[min(86vw,640px)] w-[min(86vw,640px)] opacity-[0.07]"
          fill="none"
        >
          <circle
            cx="320"
            cy="320"
            r="272"
            stroke="var(--accent)"
            strokeWidth="0.7"
            strokeDasharray="2 9"
          />
          <circle
            cx="320"
            cy="320"
            r="218"
            stroke="rgba(56,189,248,0.45)"
            strokeWidth="0.6"
            strokeDasharray="16 8"
          />
          <polygon
            points="320,36 520,120 604,320 520,520 320,604 120,520 36,320 120,120"
            stroke="var(--accent)"
            strokeWidth="0.7"
          />
        </motion.svg>

        <motion.svg
          aria-hidden
          viewBox="0 0 640 640"
          style={reduced ? undefined : { rotate: secondaryRingRotate }}
          className="pointer-events-none absolute h-[min(68vw,500px)] w-[min(68vw,500px)] opacity-[0.06]"
          fill="none"
        >
          <rect
            x="160"
            y="160"
            width="320"
            height="320"
            rx="42"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="0.65"
          />
          <circle cx="320" cy="112" r="3" fill="var(--accent)" />
          <circle cx="320" cy="528" r="3" fill="#38BDF8" />
        </motion.svg>

        <motion.div
          style={reduced ? undefined : { y: heroParallaxY }}
          className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center text-center"
        >
          {/* Monumental Two-Line Calligraphic Headline */}
          <h1
            data-testid="hero-headline"
            style={{
              fontFamily: activeHeroFont.family,
              lineHeight: activeHeroFont.recommendedLineHeight ?? 1.7,
            }}
            className="flex w-full flex-col items-center justify-center gap-1.5 text-[clamp(34px,9.5vw,48px)] text-white sm:gap-1.5 sm:text-[58px] lg:text-[68px]"
          >
            {HERO_LINES.map((line, lineIndex) => {
              const text = line.words.map((w) => w.text).join(" ");
              const fromRight = lineIndex % 2 === 0;
              return (
                <motion.span
                  key={lineIndex}
                  initial={{ opacity: 0, x: fromRight ? heroSlideX : -heroSlideX }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ ...SPRING_SILK, delay: 0.14 + lineIndex * 0.14 }}
                  className={cn(
                    "block will-change-transform",
                    lineIndex === HERO_LINES.length - 1
                      ? "bg-gradient-to-l from-amber-200 via-[color:var(--accent)] to-amber-100 bg-clip-text text-transparent"
                      : "text-zinc-100"
                  )}
                >
                  {text}
                </motion.span>
              );
            })}
          </h1>

          {/* Focused Editorial Lead Copy */}
          <motion.p
            initial={{ opacity: 0, y: isMobile ? -18 : -28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_SILK, delay: 0.36 }}
            className="mt-4 max-w-xl px-2 text-[13.5px] leading-relaxed text-zinc-400 sm:text-[15.5px]"
          >
            <span className="font-numeric">۶</span> استودیوی تخصصی و آتلیه فونت،{" "}
            <span className="font-numeric">{faCount(DESIGN_LAB_TOTAL_FILES)}</span> اسکیل مهندسی،{" "}
            <span className="font-numeric">{faCount(TOOLKIT_STATS.fonts)}</span> فونت اصیل و{" "}
            <span className="font-numeric">{faCount(TOOLKIT_STATS.components)}</span> کامپوننت
            تعاملی — کاملاً رایگان و بومی در مرورگر.
          </motion.p>

          {/* Single Focused Choreographed Hero Gateway CTA */}
          <HeroActionButtons
            skillCountLabel={faCount(DESIGN_LAB_TOTAL_FILES)}
            onEnterWorkspace={enterWorkspace}
          />

          {/* Live Headline Typeface Switcher */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_SILK, delay: 0.66 }}
            className="mt-7 flex flex-wrap items-center justify-center gap-2 sm:mt-8"
          >
            <span className="me-1 text-[11px] text-zinc-500">تغییر زندهٔ خط تیتر:</span>
            {HERO_FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={heroFontId === f.id}
                title="پیش‌نمایش روی تیتر · کلیک برای باز کردن در استودیو فونت"
                onMouseEnter={() => setHeroFontId(f.id)}
                onFocus={() => setHeroFontId(f.id)}
                onClick={() => openFontInStudio(f.id)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-[11px] transition-all",
                  heroFontId === f.id
                    ? "border-[color:var(--accent)]/60 bg-[color:var(--accent)]/15 text-white"
                    : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                )}
              >
                {f.label}
              </button>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* =====================================================================
         ACTS 02 -> 06: SCROLL-SCRUBBED MANIFESTO, INTERACTIVE LABS & GATEWAY
         ===================================================================== */}
      <ScrollytellingStages
        onOpenPillar={openPillarInSkills}
        onOpenFont={openFontInStudio}
        onEnterWorkspace={enterWorkspace}
      />
    </div>
  );
};

/** @alias */
export default Landing;
