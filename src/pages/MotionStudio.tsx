import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Code2, Play, RotateCcw, X } from "lucide-react";
import { usePersisted, useAppSettings } from "../lib/store";
import {
  MOTION_PRESETS,
  simulateSpring,
  springToCssLinear,
  type MotionPreset,
  type SpringParams,
} from "../lib/spring";
import { faNum } from "../lib/format";
import { saveKit, saveText } from "../lib/download";
import { CodeBlock, CopyButton, Panel, Segmented, cn } from "../ui/kit";
import { RotaryKnob } from "../ui/RotaryKnob";
import { DownloadButton } from "../ui/DownloadButton";
import { SpringImpulseMonitor, TrajectoryWireframeMonitor } from "../components/MotionVisualizers";
import { soundEngine } from "../engines/soundEngine";

type Target = "card" | "type" | "orb";
type Mode = "spring" | "tween";

interface MotionSettings extends SpringParams {
  presetId: string;
  target: Target;
  mode: Mode;
  distance: number;
  liftY: number;
  durationS: number;
  scale: number;
  initialScale: number;
  rotate: number;
  rotateY: number;
  rotateX: number;
  blur: number;
  delay: number;
  opacityFrom: number;
  stagger: number;
  bezier: [number, number, number, number];
  exportTab: "motion" | "css" | "variants" | "raf120";
  content: string;
}

const DEFAULT: MotionSettings = {
  presetId: "silk",
  stiffness: 120,
  damping: 22,
  mass: 1,
  target: "type",
  mode: "spring",
  distance: 80,
  liftY: 0,
  durationS: 0.6,
  scale: 1.02,
  initialScale: 0.94,
  rotate: 0,
  rotateY: 0,
  rotateX: 0,
  blur: 10,
  delay: 0,
  opacityFrom: 0,
  stagger: 0.06,
  bezier: [0.22, 1, 0.36, 1],
  exportTab: "motion",
  content: "حرکت، زبانِ رابط است",
};

/** Bespoke animated SVG emblem for Motion Studio header (oscillating spring coil + kinetic particle). */
const MotionStudioLogo: React.FC<{ active?: boolean }> = ({ active = false }) => {
  const reduced = useReducedMotion();
  return (
    <span
      aria-hidden="true"
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-gradient-to-b from-cyan-400/15 via-cyan-500/5 to-transparent shadow-[0_0_24px_-8px_rgba(34,211,238,0.85)]"
    >
      <svg viewBox="0 0 36 36" fill="none" className="h-6 w-6 overflow-visible">
        <motion.path
          d="M5 24C9.5 10 13 10 16.5 22C19.5 31 22 14 26 16C28.5 17 30 14 31.5 11"
          stroke="#22D3EE"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={reduced ? undefined : active ? { pathLength: [0.35, 1] } : { pathLength: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.circle
          cx="31"
          cy="11.5"
          r="2.6"
          fill="#F5C542"
          animate={
            reduced
              ? undefined
              : active
                ? { scale: [1, 1.4, 1], y: [0, -2, 0] }
                : { scale: 1, y: 0 }
          }
          transition={{ duration: 0.45 }}
        />
      </svg>
    </span>
  );
};

/** Bespoke animated SVG icon for bottom-right Curve & Bezier corner trigger. */
const CurveTriggerSvg: React.FC<{ open: boolean }> = ({ open }) => (
  <svg viewBox="0 0 22 22" fill="none" className="h-4.5 w-4.5 overflow-visible" aria-hidden="true">
    <motion.path
      d="M3.5 17C7 17 7.5 5 11 5C14.5 5 15 14 18.5 6"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      animate={open ? { pathLength: [0.5, 1] } : { pathLength: 1 }}
      transition={{ duration: 0.4 }}
    />
    <motion.circle
      cx="11"
      cy="5"
      r="1.7"
      fill="#22D3EE"
      animate={open ? { scale: 1.3 } : { scale: 1 }}
    />
    <circle cx="18.5" cy="6" r="1.4" fill="#F5C542" />
  </svg>
);

/** Bespoke animated SVG toggle icon for Preset Popover pill. */
const PresetDrawerSvg: React.FC<{ open: boolean }> = ({ open }) => (
  <svg viewBox="0 0 22 22" fill="none" className="h-4 w-4 overflow-visible" aria-hidden="true">
    <motion.rect
      x="3"
      y="4.5"
      width="7"
      height="5.5"
      rx="1.8"
      stroke="currentColor"
      strokeWidth="1.5"
      animate={open ? { x: 1, fill: "rgba(34,211,238,0.22)" } : { x: 0 }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
    />
    <motion.rect
      x="12"
      y="4.5"
      width="7"
      height="5.5"
      rx="1.8"
      stroke="#F5C542"
      strokeWidth="1.5"
      animate={open ? { x: -1 } : { x: 0 }}
    />
    <motion.rect
      x="3"
      y="12.5"
      width="16"
      height="5"
      rx="2"
      stroke="currentColor"
      strokeWidth="1.5"
      opacity="0.85"
      animate={open ? { scaleX: 1.05 } : { scaleX: 1 }}
      style={{ originX: "11px" }}
    />
  </svg>
);

const MiniSpringGraph: React.FC<{ samples: number[]; accent: string }> = ({ samples, accent }) => {
  const W = 100;
  const H = 40;
  const min = Math.min(...samples, 0);
  const max = Math.max(...samples, 1);
  const range = max - min || 1;
  const path = samples
    .map((v, i) => {
      const x = (i / (samples.length - 1)) * W;
      const y = H - ((v - min) / range) * H;
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  const targetY = H - ((1 - min) / range) * H;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-20 w-full"
      preserveAspectRatio="none"
      aria-label="منحنی حرکت"
    >
      <line
        x1="0"
        y1={targetY}
        x2={W}
        y2={targetY}
        stroke="rgba(255,255,255,0.12)"
        strokeDasharray="2 2"
        strokeWidth="0.4"
      />
      <path
        d={path}
        fill="none"
        stroke={accent}
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
};

export const MotionStudio: React.FC = () => {
  const [raw, set, reset] = usePersisted<MotionSettings>("studio-motion", DEFAULT);
  const s = { ...DEFAULT, ...raw };
  const { motionScale, settings: appSettings } = useAppSettings();
  const prefersReducedMotion = useReducedMotion() === true;
  const durationScale =
    prefersReducedMotion || appSettings.reduceMotion || appSettings.motionLevel === 1
      ? 0.1
      : motionScale;

  const [replay, setReplay] = useState(0);
  const [codeOpen, setCodeOpen] = useState(false);
  const [curveOpen, setCurveOpen] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [headerHover, setHeaderHover] = useState(false);
  const [mobileTab, setMobileTab] = useState<"stage" | "settings" | "list">("stage");

  const curvePopoverRef = useRef<HTMLDivElement | null>(null);
  const presetsPopoverRef = useRef<HTMLElement | null>(null);
  const codeTriggerRef = useRef<HTMLButtonElement | null>(null);
  const codeDialogRef = useRef<HTMLElement | null>(null);
  const codeCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  // W3C APG Modal Dialog focus management, Tab trap & Escape handling
  useEffect(() => {
    if (!codeOpen) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    const triggerEl = codeTriggerRef.current;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      codeCloseBtnRef.current?.focus();
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setCodeOpen(false);
        return;
      }
      if (e.key === "Tab" && codeDialogRef.current) {
        const focusables = Array.from(
          codeDialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      (triggerEl ?? prevFocus)?.focus();
    };
  }, [codeOpen]);

  // Bezier curve corner popover dismissal
  useEffect(() => {
    if (!curveOpen) return;
    const onDown = (e: PointerEvent) => {
      if (curvePopoverRef.current && !curvePopoverRef.current.contains(e.target as Node)) {
        setCurveOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCurveOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [curveOpen]);

  // Preset popover dismissal
  useEffect(() => {
    if (!presetsOpen) return;
    const onDown = (e: PointerEvent) => {
      if (presetsPopoverRef.current && !presetsPopoverRef.current.contains(e.target as Node)) {
        setPresetsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPresetsOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [presetsOpen]);

  const analysis = useMemo(
    () => simulateSpring({ stiffness: s.stiffness, damping: s.damping, mass: s.mass }),
    [s.stiffness, s.damping, s.mass]
  );

  const cssEasing = useMemo(() => springToCssLinear(analysis, 20), [analysis]);

  const delaySec = Math.max(0, s.delay ?? 0) * durationScale;

  const transition =
    s.mode === "spring"
      ? {
          type: "spring" as const,
          stiffness: s.stiffness,
          damping: s.damping,
          mass: s.mass,
          delay: delaySec,
        }
      : {
          type: "tween" as const,
          duration: Math.max(0.01, s.durationS * durationScale),
          ease: s.bezier as [number, number, number, number],
          delay: delaySec,
        };

  // Automatic RTL right-to-center physics trajectory
  const initial = {
    x: s.distance,
    y: s.liftY ?? 0,
    opacity: s.opacityFrom,
    scale: s.initialScale ?? 0.94,
    rotate: s.rotate,
    rotateY: s.rotateY ?? 0,
    rotateX: s.rotateX ?? 0,
    filter: `blur(${s.blur}px)`,
  };
  const animate = {
    x: 0,
    y: 0,
    opacity: 1,
    scale: 1,
    rotate: 0,
    rotateY: 0,
    rotateX: 0,
    filter: "blur(0px)",
  };
  const hover = { scale: s.scale, rotate: s.rotate * 0.4 };

  const replayAll = () => {
    setReplay((r) => r + 1);
    soundEngine.playSpring();
  };

  const applyPreset = (p: MotionPreset) => {
    soundEngine.playTick(1.1);
    set({
      presetId: p.id,
      mode: p.mode,
      stiffness: p.params.stiffness,
      damping: p.params.damping,
      mass: p.params.mass,
      durationS: p.durationS,
      bezier: p.bezier,
      distance: p.distance,
      liftY: 0,
      rotate: p.rotate,
      rotateX: 0,
      rotateY: p.rotate > 0 ? Math.min(24, p.rotate * 1.4) : 0,
      blur: p.blur,
      delay: 0,
      opacityFrom: p.opacityFrom,
      scale: p.scale,
      target: p.target,
    });
    setReplay((r) => r + 1);
    setPresetsOpen(false);
    if (mobileTab === "list") setMobileTab("stage");
  };

  /* ------------------------------------------------------------- exports */

  const motionSnippet = `const transition = ${
    s.mode === "spring"
      ? `{
  type: "spring",
  stiffness: ${s.stiffness},
  damping: ${s.damping},
  mass: ${s.mass},${s.delay > 0 ? `\n  delay: ${s.delay},` : ""}
}`
      : `{
  type: "tween",
  duration: ${s.durationS},
  ease: [${s.bezier.join(", ")}],${s.delay > 0 ? `\n  delay: ${s.delay},` : ""}
}`
  };

<motion.div
  style={{ transformPerspective: 600 }}
  initial={{ x: ${initial.x}, y: ${initial.y}, opacity: ${initial.opacity}, scale: ${initial.scale}, rotateX: ${initial.rotateX}, rotateY: ${initial.rotateY}, filter: "blur(${s.blur}px)" }}
  animate={{ x: 0, y: 0, opacity: 1, scale: 1, rotateX: 0, rotateY: 0, filter: "blur(0px)" }}
  whileHover={{ scale: ${s.scale} }}
  transition={transition}
/>`;

  const cssSnippet = `/* فنر ${s.stiffness}/${s.damping}/${s.mass} → ${analysis.settleTime.toFixed(2)}s (${analysis.regimeLabelFa}) */
.enter {
  transition: transform ${analysis.settleTime.toFixed(2)}s ${cssEasing} ${s.delay}s,
              opacity ${analysis.settleTime.toFixed(2)}s ${cssEasing} ${s.delay}s,
              filter ${analysis.settleTime.toFixed(2)}s ${cssEasing} ${s.delay}s;
  transform: perspective(600px) translate3d(0, 0, 0) scale(1) rotateX(0deg) rotateY(0deg);
  filter: blur(0px);
  opacity: 1;
}

.enter[data-state="hidden"] {
  transform: perspective(600px) translate3d(${initial.x}px, ${initial.y}px, 0) scale(${initial.scale}) rotateX(${initial.rotateX}deg) rotateY(${initial.rotateY}deg);
  filter: blur(${s.blur}px);
  opacity: ${s.opacityFrom};
}

@media (prefers-reduced-motion: reduce) {
  .enter { transition-duration: 0.01ms; }
}`;

  const variantsSnippet = `import type { Variants } from "framer-motion";

export const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: ${s.stagger}, delayChildren: ${s.delay} } },
};

export const item: Variants = {
  hidden: { x: ${initial.x}, y: ${initial.y}, opacity: ${s.opacityFrom}, scale: ${initial.scale}, rotateX: ${initial.rotateX}, rotateY: ${initial.rotateY} },
  show: {
    x: 0,
    y: 0,
    opacity: 1,
    scale: 1,
    rotateX: 0,
    rotateY: 0,
    transition: ${
      s.mode === "spring"
        ? `{ type: "spring", stiffness: ${s.stiffness}, damping: ${s.damping}, mass: ${s.mass} }`
        : `{ type: "tween", duration: ${s.durationS}, ease: [${s.bezier.join(", ")}] }`
    },
  },
};`;

  const raf120Snippet = `// Frame-Rate Independent Exponential Damping (120Hz Calibrated)
// Natural Frequency: ${analysis.naturalFreq.toFixed(2)}Hz · Damping Ratio ζ: ${analysis.dampingRatio.toFixed(2)} (${analysis.regimeLabelFa})
export function dampRtlFrameIndependent(
  current: number,
  target: number,
  dtSeconds = ${(1 / 120).toFixed(5)}
): number {
  const decay = ${(analysis.naturalFreq * 4.2).toFixed(2)};
  return current + (target - current) * (1 - Math.exp(-decay * dtSeconds));
}`;

  const exportCode = {
    motion: motionSnippet,
    css: cssSnippet,
    variants: variantsSnippet,
    raf120: raf120Snippet,
  }[s.exportTab];

  const preset = MOTION_PRESETS.find((p) => p.id === s.presetId);

  const downloadConfig = () =>
    saveKit(`rtl-motion-${s.presetId}`, [
      { name: "MotionCard.tsx", content: `${motionSnippet}\n\n// متن نمونه: ${s.content}\n` },
      {
        name: "motion.css",
        content: `${cssSnippet}\n\n/* easing تولیدشده از شبیه‌سازی فنر */\n.enter { --easing: ${cssEasing}; }\n`,
      },
      {
        name: "tokens.json",
        content: JSON.stringify(
          {
            preset: s.presetId,
            mode: s.mode,
            spring: { stiffness: s.stiffness, damping: s.damping, mass: s.mass },
            durationS: s.durationS,
            distance: s.distance,
            liftY: s.liftY,
            initialScale: s.initialScale,
            hoverScale: s.scale,
            rotateX: s.rotateX,
            rotateY: s.rotateY,
            blurPx: s.blur,
            delayS: s.delay,
            opacityFrom: s.opacityFrom,
            rtl: true,
          },
          null,
          2
        ),
      },
      {
        name: "README.txt",
        content: `RTL Motion Lab — ${preset?.labelFa ?? "حرکت سفارشی"}\n${preset?.hintFa ?? ""}\n`,
      },
    ]);

  /* --------------------------------------------------------------- stage */

  const stage = (
    <Panel
      padded={false}
      className="relative overflow-visible rounded-[24px] border-white/[0.09] shadow-[0_24px_70px_-30px_rgba(0,0,0,0.96)]"
    >
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-[24px] border-b border-white/[0.07] bg-white/[0.015] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Segmented
            size="sm"
            value={s.target}
            onChange={(v) => set({ target: v })}
            options={[
              { value: "card", label: "کارت" },
              { value: "type", label: "متن" },
              { value: "orb", label: "گوی" },
            ]}
          />
          <Segmented
            size="sm"
            value={s.mode}
            onChange={(v) => set({ mode: v })}
            options={[
              { value: "spring", label: "فنر" },
              { value: "tween", label: "بیزی" },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            value={s.content}
            onChange={(e) => set({ content: e.target.value })}
            dir="rtl"
            aria-label="متن پیش‌نمایش"
            placeholder="متن خودت را بنویس…"
            className="w-[140px] max-w-full rounded-xl border border-white/[0.09] bg-black/45 px-2.5 py-1 text-[11.5px] text-zinc-200 outline-none focus:border-[color:var(--accent)]/55 sm:w-[185px]"
          />
          <motion.button
            type="button"
            whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
            onClick={replayAll}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[color:var(--accent)]/45 bg-[color:var(--accent)]/15 px-3 text-[11px] font-bold text-[color:var(--accent)] transition-colors hover:bg-[color:var(--accent)]/25 hover:text-white"
          >
            <Play className="h-3 w-3" />
            <span>پخش حرکت</span>
          </motion.button>
        </div>
      </div>

      {/* Larger Stage Viewport */}
      <div className="relative flex min-h-[300px] items-center justify-center overflow-visible rounded-b-[24px] bg-[#07080E] bg-engineering-dots px-6 py-12 desk:min-h-[340px]">
        <div
          className="pointer-events-none absolute inset-0 rounded-b-[24px]"
          style={{
            background:
              "radial-gradient(68% 85% at 50% 60%, rgba(var(--accent-glow),0.14), transparent 72%)",
          }}
        />

        {/* Corner Curve & Bezier Popover Trigger (Bottom-Right in RTL: bottom-3 start-3) */}
        <div ref={curvePopoverRef} className="pointer-events-none absolute bottom-3 start-3 z-30">
          <div className="pointer-events-auto relative">
            <AnimatePresence>
              {curveOpen && (
                <motion.div
                  initial={{ opacity: 0, x: -8, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -6, scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  className="absolute bottom-0 start-11 z-40 w-[390px] max-w-[calc(100vw-8rem)] space-y-2.5 rounded-2xl border border-white/[0.14] bg-[#0B0E17]/97 p-3 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.96)] backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-zinc-200">
                    <span>منحنی حرکت و تنظیمات بیزی</span>
                    <button
                      type="button"
                      onClick={() => setCurveOpen(false)}
                      aria-label="بستن"
                      className="rounded-md p-0.5 text-zinc-500 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-white/[0.06] bg-black/40 p-2">
                      <MiniSpringGraph samples={analysis.samples} accent="var(--accent)" />
                      <div
                        className="font-numeric mt-1 flex items-center justify-between text-[9.5px] text-zinc-500"
                        dir="ltr"
                      >
                        <span>{faNum(0)}s</span>
                        <span>{faNum(analysis.settleTime.toFixed(2))}s</span>
                        <span>{faNum(3)}s</span>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-xl border border-white/[0.06] bg-black/40 p-2">
                      <svg viewBox="0 0 100 100" className="mx-auto h-20 w-24">
                        <rect
                          x="0"
                          y="0"
                          width="100"
                          height="100"
                          fill="none"
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth="0.6"
                        />
                        <path
                          d={`M0,100 C${s.bezier[0] * 100},${100 - s.bezier[1] * 100} ${s.bezier[2] * 100},${100 - s.bezier[3] * 100} 100,0`}
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth="1.5"
                        />
                        <circle
                          cx={s.bezier[0] * 100}
                          cy={100 - s.bezier[1] * 100}
                          r="2.6"
                          fill="#22D3EE"
                        />
                        <circle
                          cx={s.bezier[2] * 100}
                          cy={100 - s.bezier[3] * 100}
                          r="2.6"
                          fill="#F5C542"
                        />
                      </svg>
                      <div
                        className="font-numeric text-center text-[9.5px] text-zinc-400"
                        dir="ltr"
                      >
                        [{s.bezier.map((b) => faNum(b.toFixed(2))).join(", ")}]
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {(["x1", "y1", "x2", "y2"] as const).map((axis, i) => (
                      <RotaryKnob
                        key={axis}
                        label={axis}
                        value={s.bezier[i]}
                        min={axis.startsWith("x") ? 0 : -0.5}
                        max={axis.startsWith("x") ? 1 : 1.5}
                        step={0.05}
                        format={(v) => faNum(v.toFixed(2))}
                        size="sm"
                        onChange={(v) => {
                          const next = [...s.bezier] as [number, number, number, number];
                          next[i] = v;
                          set({ bezier: next });
                        }}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.08, y: -1 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              onClick={() => {
                soundEngine.playTick(1);
                setCurveOpen((o) => !o);
              }}
              aria-label="نمودار منحنی حرکت و تنظیمات بیزی"
              aria-expanded={curveOpen}
              title="منحنی حرکت و بیزی"
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-colors",
                curveOpen
                  ? "border-[color:var(--accent)]/60 bg-[color:var(--accent)]/20 text-white shadow-[0_0_24px_-6px_rgba(var(--accent-glow),0.8)]"
                  : "border-white/[0.14] bg-[#0B0E17]/88 text-zinc-300 hover:border-white/30 hover:text-white"
              )}
            >
              <CurveTriggerSvg open={curveOpen} />
            </motion.button>
          </div>
        </div>

        {/* Animated Motion Subject */}
        <motion.div
          key={`${replay}-${s.target}-${s.mode}`}
          style={{ transformPerspective: 600 }}
          initial={initial}
          animate={animate}
          whileHover={hover}
          transition={transition}
          className="relative z-10"
        >
          {s.target === "card" && (
            <div className="relative h-48 w-80 max-w-full overflow-hidden rounded-2xl border border-white/14 bg-gradient-to-br from-[#171923] to-[#0B0C11] p-5 shadow-2xl">
              <div
                className="absolute inset-0 opacity-45"
                style={{
                  background:
                    "radial-gradient(120% 120% at 100% 0%, rgba(var(--accent-glow),0.3), transparent 60%)",
                }}
              />
              <div className="relative flex h-full flex-col justify-between">
                <div className="flex items-start justify-between">
                  <span className="h-3 w-3 rounded-full bg-[color:var(--accent)] shadow-[0_0_12px_rgba(var(--accent-glow),0.8)]" />
                  <span className="h-6 w-8 rounded-md bg-gradient-to-br from-[color:var(--accent)]/75 to-transparent" />
                </div>
                <div>
                  <p className="font-hasti text-[23px] leading-snug text-white">
                    {s.content || DEFAULT.content}
                  </p>
                  <p className="font-numeric mt-1 text-[11px] text-zinc-400">
                    {s.mode === "spring"
                      ? `فنر · k=${faNum(s.stiffness)} · d=${faNum(s.damping)}`
                      : `بیزی · ${faNum(s.durationS)}s`}
                  </p>
                </div>
              </div>
            </div>
          )}

          {s.target === "type" && (
            <div className="px-4 text-center">
              <p className="font-nastaliq text-[38px] leading-[1.95] text-white sm:text-[44px]">
                {s.content || DEFAULT.content}
              </p>
            </div>
          )}

          {s.target === "orb" && (
            <div className="relative flex h-44 w-44 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,var(--accent),#6366F1,#EC4899,var(--accent))] opacity-80 blur-2xl" />
              <div className="relative h-32 w-32 rounded-full border border-white/25 bg-[#0B0B0E] shadow-inner">
                <div className="absolute inset-3.5 rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.26),transparent_60%)]" />
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </Panel>
  );

  /* Compact Preset Pill & Floating Grid Popover ([data-rail="list"]) anchored at stage top-left on desktop */
  const presetListRail = (
    <section
      ref={presetsPopoverRef}
      data-rail="list"
      className={cn(
        "min-w-0 desk:pointer-events-none desk:absolute desk:top-[58px] desk:end-3 desk:z-30",
        mobileTab !== "list" && "hidden desk:block"
      )}
    >
      {/* Desktop Top-Left Stage Pill Trigger */}
      <div className="pointer-events-auto hidden justify-end desk:flex">
        <motion.button
          type="button"
          whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
          onClick={() => {
            soundEngine.playTick(1);
            setPresetsOpen((o) => !o);
          }}
          aria-expanded={presetsOpen}
          aria-controls="motion-presets-popover"
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-bold backdrop-blur-md transition-colors",
            presetsOpen
              ? "border-[color:var(--accent)]/60 bg-[#0B0E17]/95 text-white shadow-[0_12px_30px_-10px_rgba(var(--accent-glow),0.65)]"
              : "border-white/[0.14] bg-[#0B0E17]/88 text-zinc-200 hover:border-white/30 hover:text-white"
          )}
        >
          <PresetDrawerSvg open={presetsOpen} />
          <span>
            حرکت‌های آماده ·{" "}
            <span className="text-[color:var(--accent)]">{preset?.labelFa ?? "سفارشی"}</span>
          </span>
        </motion.button>
      </div>

      {/* Desktop Floating Spring Popover / Mobile Full List Panel */}
      <AnimatePresence>
        {(presetsOpen || mobileTab === "list") && (
          <motion.div
            id="motion-presets-popover"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className={cn(
              "pointer-events-auto rounded-2xl border border-white/[0.14] bg-[#0B0E17]/97 p-3 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.96)] backdrop-blur-xl",
              "desk:mt-2 desk:w-[340px]"
            )}
          >
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-zinc-200">
              <span>الگوهای آمادهٔ فیزیک حرکت</span>
              <button
                type="button"
                onClick={() => {
                  setPresetsOpen(false);
                  if (mobileTab === "list") setMobileTab("stage");
                }}
                aria-label="بستن فهرست حرکت‌های آماده"
                className="hidden rounded-md p-0.5 text-zinc-500 hover:text-white desk:inline-flex"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 desk:grid-cols-2">
              {MOTION_PRESETS.map((p) => {
                const active = p.id === s.presetId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-motion-preset={p.id}
                    onClick={() => applyPreset(p)}
                    aria-pressed={active}
                    className={cn(
                      "flex flex-col items-start rounded-xl border px-2.5 py-2 text-start transition-all active:scale-95",
                      active
                        ? "border-[color:var(--accent)]/60 bg-[color:var(--accent)]/16 text-white shadow-[0_6px_18px_-8px_rgba(var(--accent-glow),0.7)]"
                        : "border-white/[0.07] bg-white/[0.02] text-zinc-300 hover:border-white/25 hover:text-white"
                    )}
                  >
                    <span className="text-[11.5px] font-bold">{p.labelFa}</span>
                    <span className="mt-0.5 line-clamp-1 text-[9.5px] text-zinc-400">
                      {p.hintFa}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  set({ presetId: "custom" });
                  setReplay((r) => r + 1);
                  setPresetsOpen(false);
                  if (mobileTab === "list") setMobileTab("stage");
                }}
                aria-pressed={s.presetId === "custom"}
                className={cn(
                  "col-span-2 flex items-center justify-center rounded-xl border border-dashed px-3 py-1.5 text-[11px] font-semibold transition-colors sm:col-span-3 desk:col-span-2",
                  s.presetId === "custom"
                    ? "border-[color:var(--accent)]/55 bg-[color:var(--accent)]/10 text-[color:var(--accent)]"
                    : "border-white/15 text-zinc-400 hover:text-white"
                )}
              >
                حالت سفارشی فعلی
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );

  /* Bottom Row Settings Deck: Right = Path/3D/Effects, Left = Spring Core Physics */
  const settings = (
    <div className="grid grid-cols-1 gap-3 desk:grid-cols-12">
      {/* Bottom-Right: Path, 3D Dimensions & Effects */}
      <Panel
        className="desk:col-span-7"
        title="مسیر، ابعاد سه‌بعدی و جلوه‌ها"
        subtitle="جهت ورود RTL، پرش عمودی، مقیاس، محوشدگی و چرخش فضایی"
      >
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <RotaryKnob
            label="فاصله افقی"
            value={s.distance}
            min={0}
            max={320}
            step={4}
            defaultValue={DEFAULT.distance}
            unit="px"
            size="sm"
            accent="#22D3EE"
            onChange={(v) => set({ distance: v })}
          />
          <RotaryKnob
            label="پرش عمودی"
            value={s.liftY ?? 0}
            min={-120}
            max={120}
            step={4}
            defaultValue={0}
            unit="px"
            size="sm"
            accent="#22D3EE"
            onChange={(v) => set({ liftY: v })}
          />
          <RotaryKnob
            label="مقیاس"
            value={s.initialScale ?? 0.94}
            min={0.5}
            max={1.35}
            step={0.02}
            defaultValue={DEFAULT.initialScale}
            size="sm"
            accent="#A78BFA"
            onChange={(v) => set({ initialScale: v })}
          />
          <RotaryKnob
            label="محوشدگی Blur"
            value={s.blur}
            min={0}
            max={30}
            defaultValue={DEFAULT.blur}
            unit="px"
            size="sm"
            accent="#F5C542"
            onChange={(v) => set({ blur: v })}
          />
          <RotaryKnob
            label="چرخش Y"
            value={s.rotateY ?? 0}
            min={-45}
            max={45}
            step={2}
            defaultValue={0}
            unit="°"
            size="sm"
            accent="#FB7185"
            onChange={(v) => set({ rotateY: v })}
          />
          <RotaryKnob
            label="چرخش X"
            value={s.rotateX ?? 0}
            min={-45}
            max={45}
            step={2}
            defaultValue={0}
            unit="°"
            size="sm"
            accent="#FB7185"
            onChange={(v) => set({ rotateX: v })}
          />
          <RotaryKnob
            label="تأخیر"
            value={s.delay ?? 0}
            min={0}
            max={1}
            step={0.05}
            defaultValue={0}
            unit="s"
            size="sm"
            accent="#22D3EE"
            onChange={(v) => set({ delay: v })}
          />
          <RotaryKnob
            label="بزرگ‌نمایی هاور"
            value={s.scale}
            min={1}
            max={1.35}
            step={0.01}
            defaultValue={DEFAULT.scale}
            size="sm"
            accent="#A78BFA"
            onChange={(v) => set({ scale: v })}
          />
        </div>
      </Panel>

      {/* Bottom-Left: Core Spring Physics & Timing */}
      <Panel
        className="flex flex-col justify-between desk:col-span-5"
        title="هستهٔ فیزیک فنر و زمان‌بندی"
        subtitle="قدرت کشش، میزان توقف نوسان، جرم جسم و مدت زمان"
      >
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <RotaryKnob
            label="سختی فنر"
            value={s.stiffness}
            min={40}
            max={900}
            step={10}
            defaultValue={DEFAULT.stiffness}
            size="sm"
            accent="#22D3EE"
            onChange={(v) => set({ stiffness: v })}
          />
          <RotaryKnob
            label="میرایی"
            value={s.damping}
            min={4}
            max={70}
            defaultValue={DEFAULT.damping}
            size="sm"
            accent="#22D3EE"
            onChange={(v) => set({ damping: v })}
          />
          <RotaryKnob
            label="جرم جسم"
            value={s.mass}
            min={0.2}
            max={3}
            step={0.05}
            defaultValue={DEFAULT.mass}
            size="sm"
            accent="#22D3EE"
            onChange={(v) => set({ mass: v })}
          />
          <RotaryKnob
            label="مدت زمان"
            value={s.durationS}
            min={0.1}
            max={2}
            step={0.05}
            defaultValue={DEFAULT.durationS}
            unit="s"
            size="sm"
            accent="#F5C542"
            onChange={(v) => set({ durationS: v })}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
            <span className="rounded-lg border border-white/[0.06] bg-black/35 px-2.5 py-1">
              فرکانس طبیعی:{" "}
              <strong className="font-numeric text-cyan-300" dir="ltr">
                {faNum(analysis.naturalFreq.toFixed(2))} Hz
              </strong>
            </span>
            <span className="rounded-lg border border-white/[0.06] bg-black/35 px-2.5 py-1">
              سرعت اوج:{" "}
              <strong className="font-numeric text-amber-300" dir="ltr">
                {faNum(analysis.peakVelocity.toFixed(2))}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={replayAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition-colors hover:border-[color:var(--accent)]/45 hover:text-white"
          >
            <Play className="h-3 w-3 text-[color:var(--accent)]" />
            <span>اجرای مجدد</span>
          </button>
        </div>
      </Panel>
    </div>
  );

  return (
    <div className="flex min-h-0 flex-col gap-3 desk:h-full">
      {/* Clean Minimal Motion Studio Header with Bespoke Logo + Code Export Modal Button */}
      <header
        onMouseEnter={() => setHeaderHover(true)}
        onMouseLeave={() => setHeaderHover(false)}
        className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-gradient-to-l from-[#0C131C]/92 via-[#090B13]/92 to-[#0A0C14]/92 px-4 py-2.5 shadow-[0_12px_36px_-22px_rgba(34,211,238,0.45)] backdrop-blur-xl"
      >
        <div className="flex min-w-0 items-center gap-3">
          <MotionStudioLogo active={headerHover} />
          <h1 className="font-hasti truncate text-[20px] font-extrabold leading-snug text-white sm:text-[24px]">
            استودیو فیزیک حرکت
          </h1>
        </div>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <motion.button
            ref={codeTriggerRef}
            type="button"
            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
            onClick={() => {
              soundEngine.playTick(1);
              setCodeOpen(true);
            }}
            className="group flex h-9 items-center gap-2 rounded-xl border border-[color:var(--accent)]/40 bg-[color:var(--accent)]/12 px-3.5 text-[11.5px] font-bold text-[color:var(--accent)] transition-colors hover:border-[color:var(--accent)] hover:bg-[color:var(--accent)]/20"
          >
            <Code2 className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-12" />
            <span>کد خروجی</span>
          </motion.button>

          <DownloadButton
            label="دانلود کیت"
            filename={`rtl-motion-${s.presetId}.zip`}
            onDownload={downloadConfig}
            variant="outline"
          />

          <motion.button
            type="button"
            whileHover={prefersReducedMotion ? undefined : { rotate: -180 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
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

      {/* Mobile Tab Sheet Bar */}
      <nav
        aria-label="پنل‌های استودیو"
        className="sticky top-14 z-20 flex shrink-0 items-center gap-1 rounded-2xl border border-white/[0.09] bg-[#090B12]/95 p-1 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.95)] backdrop-blur-xl lg:top-2 desk:hidden"
      >
        {[
          { id: "stage", label: "پیش‌نمایش" },
          { id: "settings", label: "پارامترها" },
          { id: "list", label: "حرکت‌های آماده" },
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

      {/* Studio Workspace: Top Row = Stage (Right 7 col) + 2 Live Monitors (Left 5 col); Bottom Row = Settings (12 col) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto studio-scroll desk:grid-cols-12">
        {/* Top-Right: Preview Stage + Top-Left Floating Preset Popover */}
        <div className="relative min-w-0 desk:col-span-7">
          <section
            data-rail="stage"
            className={cn("min-w-0", mobileTab !== "stage" && "hidden desk:block")}
          >
            {stage}
          </section>
          {presetListRail}
        </div>

        {/* Top-Left: Two Live Physics & 3D Wireframe Monitors */}
        <div
          className={cn(
            "flex min-w-0 flex-col justify-between gap-3 desk:col-span-5",
            mobileTab !== "stage" && "hidden desk:flex"
          )}
        >
          <SpringImpulseMonitor
            mode={s.mode}
            params={{ stiffness: s.stiffness, damping: s.damping, mass: s.mass }}
            durationS={s.durationS}
            bezier={s.bezier}
            analysis={analysis}
            replayKey={replay}
          />
          <TrajectoryWireframeMonitor
            distance={s.distance}
            liftY={s.liftY ?? 0}
            scale={s.initialScale ?? 0.94}
            blurPx={s.blur}
            rotateY={s.rotateY ?? 0}
            rotateX={s.rotateX ?? 0}
            delayS={s.delay ?? 0}
          />
        </div>

        {/* Bottom Row: Path/3D/Effects (Right) & Core Spring Physics (Left) */}
        <section
          data-rail="settings"
          className={cn(
            "min-w-0 desk:col-span-12",
            mobileTab !== "settings" && "hidden desk:block"
          )}
        >
          {settings}
        </section>
      </div>

      {/* Code Export Modal Dialog */}
      {codeOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-md sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCodeOpen(false);
          }}
        >
          <motion.section
            ref={codeDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="motion-code-title"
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
                  <h2 id="motion-code-title" className="text-[13px] font-bold text-zinc-100">
                    کد آمادهٔ حرکت
                  </h2>
                  <p className="mt-0.5 text-[10px] text-zinc-500">
                    {preset?.labelFa ?? "سفارشی"} · همان اعداد شبیه‌سازی‌شده
                  </p>
                </div>
              </div>
              <button
                ref={codeCloseBtnRef}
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
                  { value: "motion", label: "Motion" },
                  { value: "css", label: "CSS" },
                  { value: "variants", label: "Variants" },
                  { value: "raf120", label: "120Hz Damp" },
                ]}
              />
              <div className="flex items-center gap-2">
                <CopyButton text={exportCode} label="کپی کد" />
                <DownloadButton
                  compact
                  label="دانلود"
                  filename={`${s.presetId}.${s.exportTab === "css" ? "css" : "tsx"}`}
                  onDownload={() =>
                    saveText(
                      exportCode,
                      `${s.presetId}.${s.exportTab === "css" ? "css" : "tsx"}`,
                      s.exportTab === "css" ? "text/css" : "text/typescript"
                    )
                  }
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 studio-scroll">
              <CodeBlock
                code={exportCode}
                language={s.exportTab === "css" ? "css" : "tsx"}
                filename={s.exportTab === "css" ? "motion.css" : "motion.tsx"}
                maxLines={24}
              />
            </div>
          </motion.section>
        </div>
      )}
    </div>
  );
};

/** @alias */
export default MotionStudio;
