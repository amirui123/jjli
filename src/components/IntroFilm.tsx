import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { soundEngine } from "../engines/soundEngine";
import { publicUrl } from "../lib/base";
import {
  getPreloaderSnapshot,
  startAdaptivePreload,
  subscribePreloader,
  type PreloaderState,
} from "../lib/adaptivePreloader";
import { useAppSettings } from "../lib/store";
import { cn } from "../ui/kit";

/* ---------------------------------------------------------------- constants */

/**
 * Full 6-act cinema choreography (7.6s + 1.2s curved aperture reveal):
 * - [0.00 .. 0.31]: Calligraphic comet sweep, turquoise counter-rebound & 12-fold Persian Girih astrolabe
 * - [0.31 .. 0.39]: Six laser slashes & diamond shockwave fracturing the light bar into 7 luminous shards
 * - [0.39 .. 0.45/0.50]: Fluid parabolic flight of the 7 shards into their calligraphic word slots
 * - [0.45/0.50 .. 0.78/0.82]: Golden bloom & word-by-word IranNastaliq manifestation with musical chime notes
 * - [0.78/0.82 .. 1.00]: Cosmic prism wash, dashed orbital ring & calligraphic crown comet
 * - [Portal Exit 1.2s]: Central horizon flare followed by curved cosmic lens aperture reveal
 */
const TOTAL_MS = 7600;
const PORTAL_EXIT_MS = 1200;
const WORDS_START_DESKTOP = 0.5;
const WORDS_START_MOBILE = 0.45;
const WORD_STAGGER_DESKTOP = 0.042;
const WORD_STAGGER_MOBILE = 0.046;
const PRISM_START_DESKTOP = 0.82;
const PRISM_START_MOBILE = 0.78;

const CUT_POINTS_X = [700, 620, 540, 460, 380, 300];

interface WordSpec {
  id: number;
  text: string;
  gold: boolean;
  barCenterX: number;
  recoilY: number;
  recoilAngle: number;
  fallbackX: number;
  fallbackYMobile: number;
  fallbackXMobile: number;
  fallbackW: number;
}

const WORDS: WordSpec[] = [
  {
    id: 0,
    text: "در",
    gold: false,
    barCenterX: 740,
    recoilY: -18,
    recoilAngle: -11,
    fallbackX: 855,
    fallbackXMobile: 730,
    fallbackYMobile: 145,
    fallbackW: 68,
  },
  {
    id: 1,
    text: "امتدادِ",
    gold: false,
    barCenterX: 660,
    recoilY: 16,
    recoilAngle: 9,
    fallbackX: 735,
    fallbackXMobile: 515,
    fallbackYMobile: 145,
    fallbackW: 118,
  },
  {
    id: 2,
    text: "نور،",
    gold: true,
    barCenterX: 580,
    recoilY: -20,
    recoilAngle: -13,
    fallbackX: 595,
    fallbackXMobile: 295,
    fallbackYMobile: 145,
    fallbackW: 92,
  },
  {
    id: 3,
    text: "هر",
    gold: false,
    barCenterX: 500,
    recoilY: 18,
    recoilAngle: 12,
    fallbackX: 490,
    fallbackXMobile: 790,
    fallbackYMobile: 278,
    fallbackW: 66,
  },
  {
    id: 4,
    text: "خط",
    gold: true,
    barCenterX: 420,
    recoilY: -16,
    recoilAngle: -10,
    fallbackX: 390,
    fallbackXMobile: 625,
    fallbackYMobile: 278,
    fallbackW: 86,
  },
  {
    id: 5,
    text: "جان",
    gold: true,
    barCenterX: 340,
    recoilY: 20,
    recoilAngle: 11,
    fallbackX: 275,
    fallbackXMobile: 445,
    fallbackYMobile: 278,
    fallbackW: 92,
  },
  {
    id: 6,
    text: "می‌گیرد",
    gold: false,
    barCenterX: 260,
    recoilY: -17,
    recoilAngle: -9,
    fallbackX: 130,
    fallbackXMobile: 225,
    fallbackYMobile: 278,
    fallbackW: 138,
  },
];

/* ----------------------------------------------------- Responsive Detection */

function useIsMobilePortrait(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(max-width: 639px)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  return isMobile;
}

/* ------------------------------------------------------- Trajectory Builder */

interface TrajectorySample {
  x: number;
  y: number;
}

function buildMultiActTrajectorySamples(isMobile: boolean): TrajectorySample[] {
  const pts: TrajectorySample[] = [];
  const ampScale = isMobile ? 1.6 : 1.0;

  // Launch from center orb to right stage edge
  for (let i = 0; i <= 25; i++) {
    const u = i / 25;
    pts.push({
      x: 500 + 450 * (u * u),
      y: 210 - Math.sin(u * Math.PI) * 18 * ampScale,
    });
  }

  // Act 1A: Wide RTL calligraphic sweep
  for (let i = 1; i <= 85; i++) {
    const u = i / 85;
    const eased = 1 - Math.pow(1 - u, 2.0);
    pts.push({
      x: 950 - 900 * eased,
      y: 210 - Math.sin(u * Math.PI * 2) * 32 * ampScale,
    });
  }

  // Act 1B: Turquoise counter-rebound sweep
  for (let i = 1; i <= 85; i++) {
    const u = i / 85;
    const eased = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    pts.push({
      x: 50 + 870 * eased,
      y: 210 + Math.sin(u * Math.PI * 2) * 38 * ampScale,
    });
  }

  // Act 2: Full 360-deg astrolabe orbit spiraling into the center bar
  for (let i = 1; i <= 115; i++) {
    const v = i / 115;
    const theta = v * Math.PI * 3;
    const rx = 420 - 140 * v;
    const ry = (isMobile ? 195 : 156) * Math.sin(v * Math.PI * 0.9 + 0.12);
    pts.push({
      x: 500 + Math.cos(theta) * rx,
      y: 210 - Math.sin(theta) * ry,
    });
  }

  // Lock flat along center horizontal beam (indices 310..410, x=220..780)
  for (let i = 1; i <= 100; i++) {
    const w = i / 100;
    pts.push({
      x: 220 + 560 * w,
      y: 210,
    });
  }

  return pts;
}

function drawGirihStar(ctx: CanvasRenderingContext2D, outerR: number, innerR: number, points = 12) {
  const totalVerts = points * 2;
  ctx.beginPath();
  for (let i = 0; i < totalVerts; i++) {
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/* ------------------------------------------- Act 0: The Living Point Gate */

interface IgnitionPointGateProps {
  onIgnite: () => void;
}

const IgnitionPointGate: React.FC<IgnitionPointGateProps> = ({ onIgnite }) => {
  const orbRef = useRef<HTMLDivElement | null>(null);
  const [pressed, setPressed] = useState(false);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const el = orbRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-36, Math.min(36, (e.clientX - cx) * 0.1));
    const dy = Math.max(-36, Math.min(36, (e.clientY - cy) * 0.1));
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  }, []);

  const handlePointerLeave = useCallback(() => {
    const el = orbRef.current;
    if (el) el.style.transform = "translate3d(0px, 0px, 0)";
  }, []);

  const handlePointerDown = useCallback(() => {
    setPressed(true);
    soundEngine.enabled = true;
    void soundEngine.unlock();
  }, []);

  const triggerIgnite = useCallback(() => {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(16);
      }
    } catch {
      /* ignore */
    }
    onIgnite();
  }, [onIgnite]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onClick={triggerIgnite}
      role="button"
      tabIndex={0}
      aria-label="شروع انیمیشن ورود با صدا"
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerIgnite();
        }
      }}
      className="group relative flex h-full w-full cursor-pointer touch-manipulation items-center justify-center select-none"
    >
      {/* Subtle Ambient Radial Glow Behind Center Point */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(42% 38% at 50% 50%, rgba(245, 184, 65, 0.16) 0%, rgba(110,155,181, 0.09) 42%, transparent 80%)",
        }}
      />

      <div
        ref={orbRef}
        className="relative flex h-28 w-28 items-center justify-center transition-transform duration-200 ease-out will-change-transform"
      >
        <motion.span
          aria-hidden
          animate={{ scale: [1, 2.7, 1], opacity: [0.5, 0, 0.5] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute h-14 w-14 rounded-full border border-[#F5B841]/55"
        />
        <motion.span
          aria-hidden
          animate={{ scale: [1, 1.95, 1], opacity: [0.65, 0.12, 0.65] }}
          transition={{ duration: 2.6, delay: 0.45, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute h-10 w-10 rounded-full border border-[#6E9BB5]/65"
        />

        {/* Soft Inner Corona reacting to hover */}
        <span
          aria-hidden
          className="pointer-events-none absolute h-20 w-20 rounded-full opacity-75 transition-transform duration-300 group-hover:scale-150"
          style={{
            background:
              "radial-gradient(circle, rgba(245,184,65,0.45) 0%, rgba(110,155,181,0.2) 50%, transparent 74%)",
          }}
        />

        {/* Pure Blinking Living Point */}
        <motion.span
          animate={{ opacity: [0.62, 1, 0.62], scale: [0.88, 1.14, 0.88] }}
          transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
          className={cn(
            "relative z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#FFFBEB] transition-transform duration-300 group-hover:scale-125 sm:h-4 sm:w-4",
            pressed && "scale-90"
          )}
          style={{
            boxShadow:
              "0 0 22px 6px rgba(245, 184, 65, 0.95), 0 0 54px 18px rgba(110,155,181, 0.45)",
          }}
        />
      </div>
    </motion.div>
  );
};

/* ------------------------------------------- 120fps Canvas + Direct-DOM Stage */

interface MeasuredSlot {
  cx: number;
  cy: number;
  width: number;
}

interface PortalRefs {
  upperWingPath: React.RefObject<SVGPathElement | null>;
  lowerWingPath: React.RefObject<SVGPathElement | null>;
  upperLipPath: React.RefObject<SVGPathElement | null>;
  lowerLipPath: React.RefObject<SVGPathElement | null>;
  upperGlowPath: React.RefObject<SVGPathElement | null>;
  lowerGlowPath: React.RefObject<SVGPathElement | null>;
  lipGroup: React.RefObject<SVGGElement | null>;
  seamLine: React.RefObject<SVGLineElement | null>;
  seamGlow: React.RefObject<SVGLineElement | null>;
}

interface IntroStageProps {
  ignited: boolean;
  isMobile: boolean;
  onFinish: () => void;
  onPortalStart: () => void;
  portalRefs: PortalRefs;
}

const IntroStage: React.FC<IntroStageProps> = ({
  ignited,
  isMobile,
  onFinish,
  onPortalStart,
  portalRefs,
}) => {
  const samples = useMemo(() => buildMultiActTrajectorySamples(isMobile), [isMobile]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const measuredSlotsRef = useRef<MeasuredSlot[] | null>(null);
  const firedCuesRef = useRef<Set<string>>(new Set());
  const onPortalStartRef = useRef(onPortalStart);
  onPortalStartRef.current = onPortalStart;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const measureWordSlots = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const uniformScale = Math.max(1000 / rect.width, 420 / rect.height);
    const centerX = rect.left + rect.width * 0.5;
    const centerY = rect.top + rect.height * 0.5;

    measuredSlotsRef.current = WORDS.map((w, idx) => {
      const el = wordRefs.current[idx];
      if (!el) {
        return {
          cx: isMobile ? w.fallbackXMobile : w.fallbackX,
          cy: isMobile ? w.fallbackYMobile : 210,
          width: w.fallbackW,
        };
      }
      const prevTransform = el.style.transform;
      el.style.transform = "none";
      const r = el.getBoundingClientRect();
      el.style.transform = prevTransform;
      if (r.width < 2) {
        return {
          cx: isMobile ? w.fallbackXMobile : w.fallbackX,
          cy: isMobile ? w.fallbackYMobile : 210,
          width: w.fallbackW,
        };
      }
      const cx = 500 + (r.left + r.width * 0.5 - centerX) * uniformScale;
      const cy = 210 + (r.top + r.height * 0.52 - centerY) * uniformScale;
      const width = isMobile
        ? Math.max(48, Math.min(185, r.width * uniformScale * 0.86))
        : Math.max(48, Math.min(260, r.width * uniformScale));
      return { cx, cy, width };
    });
  }, [isMobile]);

  useLayoutEffect(() => {
    const rafId = window.requestAnimationFrame(() => measureWordSlots());
    const t1 = window.setTimeout(measureWordSlots, 180);
    const t2 = window.setTimeout(measureWordSlots, 500);
    if (typeof document !== "undefined" && "fonts" in document) {
      void document.fonts.ready.then(() => measureWordSlots());
    }
    window.addEventListener("resize", measureWordSlots);
    window.addEventListener("orientationchange", measureWordSlots);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("resize", measureWordSlots);
      window.removeEventListener("orientationchange", measureWordSlots);
    };
  }, [measureWordSlots]);

  useEffect(() => {
    if (!ignited) return;

    const canvas = canvasRef.current;
    const stageEl = stageRef.current;
    if (!canvas || !stageEl) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const resizeCanvas = () => {
      const rect = stageEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.35);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    let cancelled = false;
    firedCuesRef.current.clear();
    firedCuesRef.current.add("sweep");
    const sweepTimer = window.setTimeout(() => {
      if (cancelled) return;
      if (soundEngine.isUnlocked()) {
        soundEngine.playLineMorphCue("sweep");
      } else {
        void soundEngine.unlock().then((ok) => {
          if (ok && !cancelled) soundEngine.playLineMorphCue("sweep");
        });
      }
    }, 16);

    const appRoot = document.getElementById("root");
    const totalPts = samples.length - 1;
    const wordsStart = isMobile ? WORDS_START_MOBILE : WORDS_START_DESKTOP;
    const wordStagger = isMobile ? WORD_STAGGER_MOBILE : WORD_STAGGER_DESKTOP;
    const prismStart = isMobile ? PRISM_START_MOBILE : PRISM_START_DESKTOP;
    const strokeBoost = isMobile ? 1.45 : 1.0;

    const travelStart = isMobile ? 0.38 : 0.39;
    const travelDuration = isMobile ? 0.075 : 0.1;
    const desktopFlightStagger = isMobile ? 0 : 0.008;

    let raf = 0;
    let startTime: number | null = null;
    let exitStartTime: number | null = null;

    const drawFrame = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(1, Math.max(0, elapsed / TOTAL_MS));

      if (progress >= 1 && exitStartTime === null) {
        exitStartTime = now;
        onPortalStartRef.current();
        if (!firedCuesRef.current.has("portal")) {
          firedCuesRef.current.add("portal");
          soundEngine.playLineMorphCue("portal");
        }
      }

      const exitProgress =
        exitStartTime === null
          ? 0
          : Math.min(1, Math.max(0, (now - exitStartTime) / PORTAL_EXIT_MS));

      // All synchronized studio cues (zero React re-renders)
      if (progress >= 0.1 && !firedCuesRef.current.has("rebound")) {
        firedCuesRef.current.add("rebound");
        soundEngine.playLineMorphCue("rebound");
      }
      if (progress >= 0.18 && !firedCuesRef.current.has("astrolabe")) {
        firedCuesRef.current.add("astrolabe");
        soundEngine.playLineMorphCue("astrolabe");
      }
      if (progress >= 0.24 && !firedCuesRef.current.has("spin")) {
        firedCuesRef.current.add("spin");
        soundEngine.playLineMorphCue("spin");
      }
      if (progress >= 0.31 && !firedCuesRef.current.has("shatter")) {
        firedCuesRef.current.add("shatter");
        soundEngine.playLineMorphCue("shatter");
      }
      for (let idx = 0; idx < WORDS.length; idx++) {
        const key = `word-${idx}`;
        if (progress >= wordsStart + idx * wordStagger && !firedCuesRef.current.has(key)) {
          firedCuesRef.current.add(key);
          soundEngine.playLineMorphCue("word", idx);
        }
      }
      if (progress >= prismStart && !firedCuesRef.current.has("prism")) {
        firedCuesRef.current.add("prism");
        soundEngine.playLineMorphCue("prism");
      }

      // ── 1. Canvas2D Cinema-Grade Vector Stage
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const scale = Math.min(w / 1000, h / 420);
      const offsetX = (w - 1000 * scale) * 0.5;
      const offsetY = (h - 420 * scale) * 0.5;

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      const linePhase = Math.min(1, Math.max(0, progress / 0.31));
      const headIdx = Math.round(Math.min(1, linePhase * 1.03) * totalPts);
      const tailIdx = Math.round(Math.pow(linePhase, 1.62) * 310);
      const headPoint = samples[Math.min(totalPts, headIdx)] ?? { x: 780, y: 210 };

      // Act 2: Sacred 12-Fold Persian Girih Astrolabe Mandala + Core Supernova Glow
      const astrolabeRaw = Math.min(1, Math.max(0, (progress - 0.17) / 0.14));
      const astrolabeOpacity =
        astrolabeRaw <= 0 || astrolabeRaw >= 1 ? 0 : Math.sin(astrolabeRaw * Math.PI);
      if (astrolabeOpacity > 0.01) {
        const aScale =
          (0.38 + Math.sin(astrolabeRaw * Math.PI * 0.85) * 0.92) * (isMobile ? 1.38 : 1.0);
        const aRot = (astrolabeRaw * 120 * Math.PI) / 180;
        ctx.save();
        ctx.translate(500, 210);
        ctx.scale(aScale, aScale);
        ctx.globalAlpha = astrolabeOpacity;

        // Inner supernova gradient aura
        const coreGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, 145);
        coreGlow.addColorStop(0, "rgba(245, 184, 65, 0.34)");
        coreGlow.addColorStop(0.45, "rgba(110,155,181, 0.16)");
        coreGlow.addColorStop(1, "rgba(5, 6, 10, 0)");
        ctx.fillStyle = coreGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 145, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.rotate(aRot);
        ctx.setLineDash([8, 4]);
        ctx.strokeStyle = "#6E9BB5";
        ctx.lineWidth = 2.0 * strokeBoost;
        drawGirihStar(ctx, 132, 94, 12);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.strokeStyle = "rgba(245, 184, 65, 0.72)";
        ctx.lineWidth = 1.6 * strokeBoost;
        ctx.beginPath();
        ctx.arc(0, 0, 110, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.rotate(-aRot * 1.35);
        ctx.strokeStyle = "#F5B841";
        ctx.lineWidth = 2.4 * strokeBoost;
        drawGirihStar(ctx, 78, 54, 12);
        ctx.stroke();

        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = "#6E9BB5";
        ctx.lineWidth = 1.6 * strokeBoost;
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      }

      // Echo trail (iridescent turquoise secondary wake)
      if (progress >= 0.08 && progress < 0.29) {
        const echoStart = Math.max(0, tailIdx - 28);
        const echoEnd = Math.max(echoStart, headIdx - 14);
        if (echoEnd > echoStart) {
          ctx.save();
          ctx.globalAlpha = 0.74;
          ctx.strokeStyle = "#6E9BB5";
          ctx.lineWidth = 2.8 * strokeBoost;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          for (let i = echoStart; i <= echoEnd; i++) {
            const pt = samples[i];
            if (!pt) continue;
            if (i === echoStart) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      // Main luminous ribbon + micro-sparks
      if (progress < 0.31 && headIdx > tailIdx) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let i = tailIdx; i <= headIdx; i++) {
          const pt = samples[i];
          if (!pt) continue;
          if (i === tailIdx) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }

        const isTurq = progress >= 0.1 && progress < 0.2;
        ctx.strokeStyle = isTurq ? "rgba(110,155,181, 0.32)" : "rgba(245, 184, 65, 0.34)";
        ctx.lineWidth = 12 * strokeBoost;
        ctx.stroke();

        ctx.strokeStyle = isTurq ? "#6E9BB5" : "#F5B841";
        ctx.lineWidth = 4.0 * strokeBoost;
        ctx.stroke();

        // Trailing ember sparks behind comet head (deterministic positions)
        for (let s = 1; s <= 5; s++) {
          const si = Math.max(tailIdx, headIdx - s * 4);
          const sp = samples[si];
          if (!sp) continue;
          const jitterY = Math.sin(si * 0.9 + s * 2.1) * 8 * strokeBoost;
          ctx.fillStyle = s % 2 === 0 ? "rgba(110,155,181,0.75)" : "rgba(255,251,235,0.8)";
          ctx.beginPath();
          ctx.arc(sp.x, sp.y + jitterY, (2.4 - s * 0.3) * strokeBoost, 0, Math.PI * 2);
          ctx.fill();
        }

        const headGlow = ctx.createRadialGradient(
          headPoint.x,
          headPoint.y,
          1,
          headPoint.x,
          headPoint.y,
          22 * strokeBoost
        );
        headGlow.addColorStop(0, "#FFFBEB");
        headGlow.addColorStop(0.35, isTurq ? "rgba(110,155,181,0.68)" : "rgba(245,184,65,0.68)");
        headGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = headGlow;
        ctx.beginPath();
        ctx.arc(headPoint.x, headPoint.y, 22 * strokeBoost, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Laser fracture sparks & central shockwave ring
      if (progress >= 0.31 && progress <= (isMobile ? 0.39 : 0.375)) {
        const cutDuration = isMobile ? 0.08 : 0.065;
        const sparkP = Math.min(1, Math.max(0, (progress - 0.31) / cutDuration));
        const sparkOpacity = Math.sin(sparkP * Math.PI);
        const halfSlash = isMobile ? (14 + sparkP * 34) * strokeBoost : 8 + sparkP * 18;
        const cutTilt = isMobile ? 0 : (-14 * Math.PI) / 180;

        ctx.save();
        // Expanding shockwave ring from center impact
        ctx.strokeStyle = `rgba(110,155,181, ${(sparkOpacity * 0.42).toFixed(3)})`;
        ctx.lineWidth = 2.4 * (1 - sparkP * 0.6) * strokeBoost;
        ctx.beginPath();
        ctx.ellipse(
          500,
          210,
          40 + sparkP * 340,
          (16 + sparkP * 90) * strokeBoost,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();

        ctx.globalAlpha = sparkOpacity;
        for (const cutX of CUT_POINTS_X) {
          ctx.save();
          ctx.translate(cutX, 210);
          ctx.rotate(cutTilt);
          ctx.strokeStyle = "#FFFBEB";
          ctx.lineWidth = 3.2 * strokeBoost * (1 - sparkP * 0.55);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(0, -halfSlash);
          ctx.lineTo(0, halfSlash);
          ctx.stroke();

          ctx.fillStyle = "#6E9BB5";
          ctx.beginPath();
          ctx.arc(0, 0, 6.2 * strokeBoost * (1 - sparkP * 0.45), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // Shards fracture + arc to word slots + smooth word manifestation
      const fractureDuration = isMobile ? 0.075 : 0.08;
      const fractureRaw = Math.min(1, Math.max(0, (progress - 0.31) / fractureDuration));
      const fractureEased = 1 - Math.pow(1 - fractureRaw, 3.2);

      const prismRaw = Math.min(1, Math.max(0, (progress - prismStart) / (1 - prismStart)));
      const prismBell = prismRaw <= 0 ? 0 : Math.sin(prismRaw * Math.PI);

      // Words scatter gently outward right when center split begins and fade completely before wings open wide!
      const splitEase =
        exitProgress <= 0.02
          ? 0
          : Math.min(1, Math.pow(Math.max(0, (exitProgress - 0.02) / 0.24), 1.45));
      const splitOpacity = Math.max(0, 1 - splitEase);

      const slots = measuredSlotsRef.current;
      for (let idx = 0; idx < WORDS.length; idx++) {
        const spec = WORDS[idx];
        const slot = slots?.[idx] ?? {
          cx: isMobile ? spec.fallbackXMobile : spec.fallbackX,
          cy: isMobile ? spec.fallbackYMobile : 210,
          width: spec.fallbackW,
        };
        const wordStart = wordsStart + idx * wordStagger;

        // 7 shards flying along opposing arcs and bursting into warm gold aura halos behind words
        if (progress >= 0.31 && exitProgress < 0.2) {
          const morphDur = isMobile ? 0.05 : 0.058;
          const solidP = Math.min(1, Math.max(0, (progress - wordStart) / morphDur));
          const shardOpacity = (solidP >= 1 ? 0 : 1 - Math.pow(solidP, 1.5)) * splitOpacity;

          if (solidP > 0.02 && solidP < 0.94 && splitOpacity > 0.02) {
            const haloAlpha = Math.sin(solidP * Math.PI) * 0.65 * splitOpacity;
            const haloR = (slot.width * 0.62 + solidP * 28) * strokeBoost;
            const bloom = ctx.createRadialGradient(slot.cx, slot.cy, 2, slot.cx, slot.cy, haloR);
            bloom.addColorStop(0, `rgba(245, 184, 65, ${haloAlpha.toFixed(3)})`);
            bloom.addColorStop(0.55, `rgba(110,155,181, ${(haloAlpha * 0.32).toFixed(3)})`);
            bloom.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = bloom;
            ctx.beginPath();
            ctx.arc(slot.cx, slot.cy, haloR, 0, Math.PI * 2);
            ctx.fill();
          }

          if (shardOpacity > 0.01) {
            const pStart = travelStart + idx * desktopFlightStagger;
            const pRaw = Math.min(1, Math.max(0, (progress - pStart) / travelDuration));
            const pEased =
              pRaw <= 0
                ? 0
                : pRaw < 0.5
                  ? 4 * Math.pow(pRaw, 3)
                  : 1 - Math.pow(-2 * pRaw + 2, 3) / 2;

            const spreadX = (spec.barCenterX - 500) * (isMobile ? 1.18 : 1.24) + 500;
            const fx = spec.barCenterX + (spreadX - spec.barCenterX) * fractureEased;
            const fy = 210 + spec.recoilY * (isMobile ? strokeBoost : 1.15) * fractureEased;
            const fAngle = spec.recoilAngle * (isMobile ? 1 : 0.85) * fractureEased;
            const fWidth = 80 - (isMobile ? 26 : 16) * fractureEased;

            const cx = fx + (slot.cx - fx) * pEased;
            const arcAmp = isMobile ? 32 * strokeBoost : 42;
            const cy =
              fy +
              (slot.cy - fy) * pEased +
              Math.sin(pEased * Math.PI) * (idx % 2 === 0 ? -arcAmp : arcAmp);
            const cAngle = (fAngle * (1 - pEased) * Math.PI) / 180;
            const halfLen = (fWidth + (slot.width - fWidth) * pEased) * (1 - solidP * 0.65) * 0.5;
            const strokeW = (3.8 + solidP * 3.4) * strokeBoost;
            const color = spec.gold || solidP > 0.05 ? "#F5B841" : "#FFFBEB";

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(cAngle);
            ctx.globalAlpha = shardOpacity;
            ctx.lineCap = "round";

            ctx.strokeStyle = spec.gold ? "rgba(245,184,65,0.38)" : "rgba(255,251,235,0.38)";
            ctx.lineWidth = strokeW + 5.5 * strokeBoost;
            ctx.beginPath();
            ctx.moveTo(-halfLen, 0);
            ctx.lineTo(halfLen, 0);
            ctx.stroke();

            ctx.strokeStyle = color;
            ctx.lineWidth = strokeW;
            ctx.beginPath();
            ctx.moveTo(-halfLen, 0);
            ctx.lineTo(halfLen, 0);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Direct-DOM word reveal + musical prism wave + crisp pre-wing scatter fade
        const wordEl = wordRefs.current[idx];
        if (wordEl && (progress >= wordStart - 0.015 || exitStartTime !== null)) {
          const wordMorphDuration = isMobile ? 0.052 : 0.06;
          const solidP = Math.min(1, Math.max(0, (progress - wordStart) / wordMorphDuration));
          const eased =
            solidP <= 0
              ? 0
              : solidP >= 1
                ? 1
                : 1 - Math.pow(1 - solidP, 3) + Math.sin(solidP * Math.PI) * 0.05;

          const wavePhase = Math.max(0, Math.min(1, (prismRaw - idx * 0.08) / 0.45));
          const prismLiftY = Math.sin(wavePhase * Math.PI) * (isMobile ? -7 : -10);
          const prismScale = 1 + Math.sin(wavePhase * Math.PI) * 0.06;

          const dirY = isMobile ? (idx <= 2 ? -1 : 1) : idx % 2 === 0 ? -1 : 1;
          const splitY = dirY * splitEase * (isMobile ? 26 : 36);
          const splitX = (3 - idx) * splitEase * (isMobile ? 10 : 18);
          const startScale = isMobile ? 0.62 : 0.88;
          const finalScale =
            (startScale + (1 - startScale) * eased) * (1 + splitEase * 0.14) * prismScale;
          const finalY = (1 - Math.min(1, eased)) * (isMobile ? 12 : 10) + prismLiftY + splitY;

          const nextOp = (Math.min(1, solidP * 1.65) * splitOpacity).toFixed(3);
          const nextTf = `translate3d(${splitX.toFixed(1)}px, ${finalY.toFixed(1)}px, 0) scale(${finalScale.toFixed(3)})`;
          if (wordEl.style.opacity !== nextOp) wordEl.style.opacity = nextOp;
          if (wordEl.style.transform !== nextTf) wordEl.style.transform = nextTf;

          const inner = wordEl.firstElementChild as HTMLElement | null;
          if (inner) {
            const turnGold = spec.gold || prismBell > 0.25 || exitProgress > 0.04;
            const colorHex = turnGold ? "#F5B841" : "#F5F2EB";
            if (inner.style.color !== colorHex) inner.style.color = colorHex;
          }
        }
      }

      // Act 5: Full Cosmic Prism Wash + Dashed Turquoise Orbit + Golden Crown Comet
      if (prismBell > 0.01 && splitOpacity > 0.02) {
        const bellOpacity = prismBell * splitOpacity;
        ctx.save();
        ctx.globalAlpha = bellOpacity;

        const rx = 180 + prismRaw * 340;
        const ry = (isMobile ? 75 : 42) + prismRaw * (isMobile ? 140 : 95);
        ctx.save();
        ctx.translate(500, 210);
        ctx.scale(rx, ry);
        const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        halo.addColorStop(0, "rgba(245, 184, 65, 0.42)");
        halo.addColorStop(0.45, "rgba(110,155,181, 0.2)");
        halo.addColorStop(1, "rgba(5, 6, 10, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Dashed turquoise cosmic ellipse wave
        ctx.save();
        ctx.strokeStyle = "#6E9BB5";
        ctx.globalAlpha = bellOpacity * (isMobile ? 0.85 : 0.55);
        ctx.lineWidth = 2.5 * strokeBoost * (1 - prismRaw * 0.5);
        ctx.setLineDash([18, 10]);
        ctx.beginPath();
        ctx.ellipse(
          500,
          210,
          160 + prismRaw * 360,
          (isMobile ? 64 : 36) + prismRaw * (isMobile ? 120 : 82),
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();

        // Calligraphic crown sweep arc
        const baseY = isMobile ? 338 : 294;
        const ctrlY = (isMobile ? 372 : 326) - Math.sin(prismRaw * Math.PI) * 34;
        ctx.strokeStyle = "#F5B841";
        ctx.lineWidth = 3.0 * strokeBoost;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(880, baseY);
        ctx.quadraticCurveTo(500, ctrlY, 120, baseY);
        ctx.stroke();

        const crownX = 880 - prismRaw * 760;
        const crownY = isMobile ? 348 : 304;
        const crownGlow = ctx.createRadialGradient(
          crownX,
          crownY,
          1,
          crownX,
          crownY,
          18 * strokeBoost
        );
        crownGlow.addColorStop(0, "#FFFBEB");
        crownGlow.addColorStop(0.4, "rgba(245,184,65,0.6)");
        crownGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = crownGlow;
        ctx.beginPath();
        ctx.arc(crownX, crownY, 18 * strokeBoost, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      ctx.restore();

      // ── 2. Curved Diamond-Lens Aperture Curtain Exit + App Camera Push-Through (Zero React Renders!)
      if (exitStartTime !== null) {
        const seamIgnite = Math.min(1, Math.max(0, exitProgress / 0.24));
        const splitRaw = Math.min(1, Math.max(0, (exitProgress - 0.16) / 0.84));
        const centerOpen =
          splitRaw <= 0
            ? 0
            : splitRaw < 0.5
              ? 4 * Math.pow(splitRaw, 3)
              : 1 - Math.pow(-2 * splitRaw + 2, 3) / 2;
        const edgeOpen = Math.pow(centerOpen, 1.65);

        const upperEdgeY = (500 - edgeOpen * 540).toFixed(1);
        const upperCtrlY = (500 - centerOpen * 760).toFixed(1);
        const lowerEdgeY = (500 + edgeOpen * 540).toFixed(1);
        const lowerCtrlY = (500 + centerOpen * 760).toFixed(1);

        const upperD = `M 0,0 L 1000,0 L 1000,${upperEdgeY} Q 500,${upperCtrlY} 0,${upperEdgeY} Z`;
        const lowerD = `M 0,1000 L 1000,1000 L 1000,${lowerEdgeY} Q 500,${lowerCtrlY} 0,${lowerEdgeY} Z`;
        const upperLipD = `M 0,${upperEdgeY} Q 500,${upperCtrlY} 1000,${upperEdgeY}`;
        const lowerLipD = `M 0,${lowerEdgeY} Q 500,${lowerCtrlY} 1000,${lowerEdgeY}`;

        portalRefs.upperWingPath.current?.setAttribute("d", upperD);
        portalRefs.lowerWingPath.current?.setAttribute("d", lowerD);
        portalRefs.upperLipPath.current?.setAttribute("d", upperLipD);
        portalRefs.lowerLipPath.current?.setAttribute("d", lowerLipD);
        portalRefs.upperGlowPath.current?.setAttribute("d", upperLipD);
        portalRefs.lowerGlowPath.current?.setAttribute("d", lowerLipD);

        const lipGlowOp =
          exitProgress <= 0.01
            ? 0
            : exitProgress < 0.22
              ? exitProgress / 0.22
              : Math.max(0, 1 - (exitProgress - 0.26) / 0.72);
        if (portalRefs.lipGroup.current) {
          portalRefs.lipGroup.current.style.opacity = lipGlowOp.toFixed(3);
        }

        const seamHalf = 500 * (1 - Math.pow(1 - seamIgnite, 3));
        const seamOp = Math.max(0, 1 - splitRaw * 2.2);
        const seamSw = (2.8 + Math.sin(seamIgnite * Math.PI) * 5.2).toFixed(1);
        if (portalRefs.seamLine.current && portalRefs.seamGlow.current) {
          const x1 = (500 - seamHalf).toFixed(1);
          const x2 = (500 + seamHalf).toFixed(1);
          portalRefs.seamLine.current.setAttribute("x1", x1);
          portalRefs.seamLine.current.setAttribute("x2", x2);
          portalRefs.seamLine.current.setAttribute("stroke-width", seamSw);
          portalRefs.seamLine.current.style.opacity = seamOp.toFixed(3);

          portalRefs.seamGlow.current.setAttribute("x1", x1);
          portalRefs.seamGlow.current.setAttribute("x2", x2);
          portalRefs.seamGlow.current.style.opacity = (seamOp * 0.45).toFixed(3);
        }

        if (appRoot) {
          const settleP = Math.min(1, Math.max(0, (exitProgress - 0.14) / 0.86));
          const settleEase = 1 - Math.pow(1 - settleP, 3.2);
          const zoomScale = 0.96 + 0.04 * settleEase;
          if (exitProgress < 0.99) {
            appRoot.style.transform = `scale(${zoomScale.toFixed(4)})`;
            appRoot.style.transformOrigin = "50% 45%";
          } else {
            appRoot.style.transform = "";
            appRoot.style.transformOrigin = "";
          }
        }

        if (exitProgress >= 1) {
          if (appRoot) {
            appRoot.style.transform = "";
            appRoot.style.transformOrigin = "";
          }
          onFinishRef.current();
          return;
        }
      }

      raf = requestAnimationFrame(drawFrame);
    };

    raf = requestAnimationFrame(drawFrame);
    return () => {
      cancelled = true;
      window.clearTimeout(sweepTimer);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resizeCanvas);
      if (appRoot) {
        appRoot.style.transform = "";
        appRoot.style.transformOrigin = "";
      }
    };
  }, [ignited, isMobile, portalRefs, samples]);

  return (
    <div className="pointer-events-none relative flex h-full w-full flex-col items-center justify-center px-2.5 sm:px-4 select-none">
      <div
        ref={stageRef}
        className="relative flex h-[300px] w-full max-w-[1080px] items-center justify-center sm:h-[380px]"
      >
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden
        />

        <div
          dir="rtl"
          className="relative z-10 flex w-full flex-wrap items-center justify-center gap-x-2.5 gap-y-0 px-2 text-center sm:flex-nowrap sm:gap-x-3.5 sm:gap-y-2 sm:px-4 md:gap-x-5"
        >
          {WORDS.map((w, idx) => (
            <React.Fragment key={w.id}>
              <span
                ref={(el) => {
                  wordRefs.current[idx] = el;
                }}
                className="relative inline-flex shrink-0 items-center justify-center px-1 py-1 text-[clamp(36px,10.4vw,52px)] leading-[1.68] opacity-0 will-change-[transform,opacity] sm:px-1.5 sm:py-4 sm:text-[clamp(42px,6.1vw,80px)] sm:leading-[2.05]"
                style={{
                  fontFamily: "'IranNastaliq', 'GulzarNastaliq', serif",
                }}
              >
                <span
                  className={cn(
                    "relative z-10 block transition-colors duration-300",
                    w.gold ? "text-[#F5B841]" : "text-[#F5F2EB]"
                  )}
                >
                  {w.text}
                </span>
              </span>
              {idx === 2 && <span aria-hidden className="h-0 basis-full sm:hidden" />}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ----------------------------------------------------- Main Entrance Film */

interface IntroFilmProps {
  onClose: (reason: "skip" | "finish") => void;
}

const IntroFilm: React.FC<IntroFilmProps> = ({ onClose }) => {
  const reduced = useReducedMotion();
  const { settings, update } = useAppSettings();
  const isMobile = useIsMobilePortrait();
  const bgUrl = useMemo(() => publicUrl("/backgrounds/nebula-lapis-gold.jpg"), []);

  const [ignited, setIgnited] = useState(false);
  const [exiting, setExiting] = useState(false);

  const upperWingPath = useRef<SVGPathElement | null>(null);
  const lowerWingPath = useRef<SVGPathElement | null>(null);
  const upperLipPath = useRef<SVGPathElement | null>(null);
  const lowerLipPath = useRef<SVGPathElement | null>(null);
  const upperGlowPath = useRef<SVGPathElement | null>(null);
  const lowerGlowPath = useRef<SVGPathElement | null>(null);
  const lipGroup = useRef<SVGGElement | null>(null);
  const seamLine = useRef<SVGLineElement | null>(null);
  const seamGlow = useRef<SVGLineElement | null>(null);

  const portalRefs = useMemo<PortalRefs>(
    () => ({
      upperWingPath,
      lowerWingPath,
      upperLipPath,
      lowerLipPath,
      upperGlowPath,
      lowerGlowPath,
      lipGroup,
      seamLine,
      seamGlow,
    }),
    []
  );

  const [preload, setPreload] = useState<PreloaderState>(() => getPreloaderSnapshot());
  const [minHoldDone, setMinHoldDone] = useState<boolean>(() => Boolean(reduced));

  useEffect(() => {
    startAdaptivePreload();
    return subscribePreloader(setPreload);
  }, []);

  useEffect(() => {
    if (reduced) {
      setMinHoldDone(true);
      return;
    }
    const timer = window.setTimeout(() => setMinHoldDone(true), 650);
    return () => window.clearTimeout(timer);
  }, [reduced]);

  const loaderDone = reduced || (preload.ready && minHoldDone);

  useEffect(() => {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    void document.fonts.load('400 72px "IranNastaliq"');
    void document.fonts.load('700 48px "Hasti"');
  }, []);

  const handleIgnite = useCallback(() => {
    if (ignited) return;
    if (reduced) {
      onClose("finish");
      return;
    }
    soundEngine.enabled = true;
    setIgnited(true);
    if (!soundEngine.isUnlocked()) {
      void soundEngine.unlock();
    }
    if (!settings.sound) {
      window.setTimeout(() => update({ sound: true }), 400);
    }
  }, [ignited, onClose, reduced, settings.sound, update]);

  const handleSkip = useCallback(() => {
    soundEngine.playTick(1.1);
    onClose("skip");
  }, [onClose]);

  const handlePortalStart = useCallback(() => {
    setExiting(true);
  }, []);

  const handleFinish = useCallback(() => {
    onClose("finish");
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSkip]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="تیتراژ ورود به آزمایشگاه موشن فارسی"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.04 } }}
      className={cn(
        "fixed inset-0 z-[120] h-[100dvh] w-screen overflow-hidden overscroll-none touch-none text-[#F5F2EB]",
        exiting && "pointer-events-none"
      )}
    >
      {/* Curved Diamond-Lens Aperture Curtain Over Atmospheric Cosmic Nebula Image */}
      <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden
      >
        <defs>
          <pattern
            id="intro-nebula-pattern"
            patternUnits="userSpaceOnUse"
            width="1000"
            height="1000"
          >
            <rect width="1000" height="1000" fill="#05060A" />
            <image
              href={bgUrl}
              x="0"
              y="0"
              width="1000"
              height="1000"
              preserveAspectRatio="xMidYMid slice"
              opacity="0.48"
            />
            <rect width="1000" height="1000" fill="rgba(5, 6, 10, 0.44)" />
          </pattern>

          <linearGradient id="portal-lip-gold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(245, 184, 65, 0.1)" />
            <stop offset="22%" stopColor="#F5B841" />
            <stop offset="50%" stopColor="#FFFBEB" />
            <stop offset="78%" stopColor="#6E9BB5" />
            <stop offset="100%" stopColor="rgba(110,155,181, 0.1)" />
          </linearGradient>
        </defs>

        <path
          ref={upperWingPath}
          d="M 0,0 L 1000,0 L 1000,500 Q 500,500 0,500 Z"
          fill="url(#intro-nebula-pattern)"
        />
        <path
          ref={lowerWingPath}
          d="M 0,1000 L 1000,1000 L 1000,500 Q 500,500 0,500 Z"
          fill="url(#intro-nebula-pattern)"
        />

        {/* Fast Layered Seam Flare (Zero SVG Blur Filter Thrash) */}
        <line
          ref={seamGlow}
          x1="500"
          y1="500"
          x2="500"
          y2="500"
          stroke="url(#portal-lip-gold)"
          strokeWidth="15"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          ref={seamLine}
          x1="500"
          y1="500"
          x2="500"
          y2="500"
          stroke="url(#portal-lip-gold)"
          strokeWidth="3.5"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />

        <g ref={lipGroup} style={{ opacity: 0 }}>
          <path
            ref={upperGlowPath}
            d="M 0,500 Q 500,500 1000,500"
            fill="none"
            stroke="url(#portal-lip-gold)"
            strokeOpacity="0.28"
            strokeWidth={isMobile ? "14" : "11"}
          />
          <path
            ref={lowerGlowPath}
            d="M 0,500 Q 500,500 1000,500"
            fill="none"
            stroke="url(#portal-lip-gold)"
            strokeOpacity="0.28"
            strokeWidth={isMobile ? "14" : "11"}
          />
          <path
            ref={upperLipPath}
            d="M 0,500 Q 500,500 1000,500"
            fill="none"
            stroke="url(#portal-lip-gold)"
            strokeWidth={isMobile ? "5.5" : "4"}
          />
          <path
            ref={lowerLipPath}
            d="M 0,500 Q 500,500 1000,500"
            fill="none"
            stroke="url(#portal-lip-gold)"
            strokeWidth={isMobile ? "5.5" : "4"}
          />
        </g>
      </svg>

      {/* Subtle Colored Nebula Vignette Overlay */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            "radial-gradient(65% 58% at 50% 50%, transparent 45%, rgba(5, 6, 10, 0.85) 100%)",
        }}
      />

      {/* Minimal Bespoke Corner Skip Button (hidden during Stage 1 pure-black loader) */}
      {!exiting && loaderDone && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleSkip();
          }}
          aria-label="رد کردن تیتراژ ورود"
          className="group fixed bottom-5 start-5 z-[130] inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-[#0B0D14]/88 px-3.5 py-1.5 text-[11px] font-medium text-zinc-300 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.8)] transition-all hover:border-[#F5B841]/45 hover:bg-[#0F121C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B841]/60 sm:bottom-6 sm:start-6"
          style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <span>رد کردن</span>
          <ArrowLeft className="h-3.5 w-3.5 text-[#F5B841]/80 transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:text-[#F5B841]" />
        </button>
      )}

      {/* Stage 1: Pure Pitch-Black Screen with Only a Spinning Ring (zero text, zero numbers) */}
      <AnimatePresence>
        {!ignited && !loaderDone && (
          <motion.div
            key="pure-black-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            onClick={handleIgnite}
            role="button"
            tabIndex={0}
            aria-label="شروع انیمیشن ورود با صدا"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleIgnite();
              }
            }}
            className="fixed inset-0 z-[140] flex h-[100dvh] w-screen cursor-pointer items-center justify-center bg-[#000000]"
          >
            <svg
              viewBox="0 0 44 44"
              className="h-9 w-9 animate-spin"
              style={{ animationDuration: "0.85s" }}
              aria-hidden="true"
            >
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1.6"
              />
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="rgba(255,251,235,0.92)"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeDasharray="34 80"
              />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Stage */}
      <div className="relative z-10 flex h-full w-full items-center justify-center">
        {!ignited ? (
          loaderDone ? (
            <IgnitionPointGate onIgnite={handleIgnite} />
          ) : null
        ) : (
          <IntroStage
            ignited={ignited}
            isMobile={isMobile}
            onPortalStart={handlePortalStart}
            onFinish={handleFinish}
            portalRefs={portalRefs}
          />
        )}
      </div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------- Host */

const IntroHost: React.FC = () => {
  const isAutomatedSmoke =
    typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent || "");

  const reducedHost = useReducedMotion();
  const [open, setOpen] = useState<boolean>(() => !isAutomatedSmoke);

  useEffect(() => {
    const openFilm = () => {
      void soundEngine.unlock();
      setOpen(true);
    };
    window.addEventListener("rtmlab:open-intro", openFilm);
    window.addEventListener("rtl-lab:replay-intro", openFilm);
    return () => {
      window.removeEventListener("rtmlab:open-intro", openFilm);
      window.removeEventListener("rtl-lab:replay-intro", openFilm);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      delete document.documentElement.dataset.introOpen;
      window.dispatchEvent(new CustomEvent("rtmlab:intro-visibility"));
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.dataset.introOpen = "1";
    window.dispatchEvent(new CustomEvent("rtmlab:intro-visibility"));
    return () => {
      document.body.style.overflow = prev;
      delete document.documentElement.dataset.introOpen;
      window.dispatchEvent(new CustomEvent("rtmlab:intro-visibility"));
    };
  }, [open]);

  const close = useCallback(() => {
    setOpen(false);
  }, []);

  if (reducedHost) {
    return open ? <IntroFilm key="intro-point-ignition" onClose={close} /> : null;
  }

  return (
    <AnimatePresence>
      {open && <IntroFilm key="intro-point-ignition" onClose={close} />}
    </AnimatePresence>
  );
};

export default IntroHost;
