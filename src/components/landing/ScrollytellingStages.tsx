import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowLeft, BookOpen, Brain, Gauge, Sparkles, Type, Waves } from "lucide-react";
import { DESIGN_LAB_PILLARS, DESIGN_LAB_TOTAL_FILES } from "../../data/designLabManifest";
import { TOOLKIT_STATS } from "../../data/toolkitStats";
import { SHADERS, type ShaderDef } from "../../engines/shaderLab";
import { soundEngine } from "../../engines/soundEngine";
import { faCount } from "../../lib/format";
import { navigate } from "../../lib/router";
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
  { id: "fonts", label: "فونت", path: "/studio/fonts", icon: Type, accent: "#C9A45C" },
  { id: "motion", label: "موشن", path: "/studio/motion", icon: Gauge, accent: "#52A69F" },
  { id: "sounds", label: "صدا", path: "/studio/sounds", icon: Waves, accent: "#FB7185" },
  {
    id: "skills",
    label: `${faCount(DESIGN_LAB_TOTAL_FILES)} اسکیل`,
    path: "/studio/skills",
    icon: BookOpen,
    accent: "#9D8BBF",
  },
  {
    id: "engines",
    label: "شیدر و RTL",
    path: "/studio/engines",
    icon: Sparkles,
    accent: "#6E9BB5",
  },
  { id: "ai", label: "هوش مصنوعی", path: "/studio/ai", icon: Brain, accent: "#B584A8" },
] as const;

export const SPRING_PRESETS = [
  {
    id: "silk",
    label: "ابریشمی",
    zeta: 0.24,
    omega: 14,
    accent: "#52A69F",
  },
  {
    id: "snappy",
    label: "شلاقی",
    zeta: 0.42,
    omega: 24,
    accent: "#C9A45C",
  },
  {
    id: "damped",
    label: "مهار خطی",
    zeta: 0.9,
    omega: 16,
    accent: "#9D8BBF",
  },
] as const;

/** Evaluates 2nd-order damped harmonic oscillator displacement + velocity at normalized time t (seconds). */
function evalSpringSample(zeta: number, omega: number, t: number): { val: number; vel: number } {
  if (t <= 0) return { val: 0, vel: 0 };
  const clampedZ = Math.max(0.08, Math.min(0.99, zeta));
  const sq = Math.sqrt(1 - clampedZ * clampedZ);
  const wd = omega * sq;
  const env = Math.exp(-clampedZ * omega * t);
  const val = 1 - env * (Math.cos(wd * t) + (clampedZ / Math.max(0.08, sq)) * Math.sin(wd * t));
  // Derivative x'(t) = (omega / sq) * exp(-z*omega*t) * sin(wd*t)
  const vel = (omega / Math.max(0.08, sq)) * env * Math.sin(wd * t);
  return { val, vel };
}

/** Secondary silk ribbon layer definitions blended with the active spring preset accent. */
const SILK_LAYERS = [
  { mul: 1.0, phase: 0, amp: 1.0, width: 3.1, fillAlpha: 0.14, strokeAlpha: 0.92, tint: "" },
  {
    mul: 0.88,
    phase: 0.14,
    amp: 0.84,
    width: 1.9,
    fillAlpha: 0.08,
    strokeAlpha: 0.58,
    tint: "#D4AF63",
  },
  {
    mul: 1.12,
    phase: -0.18,
    amp: 0.72,
    width: 1.4,
    fillAlpha: 0.06,
    strokeAlpha: 0.48,
    tint: "#9D8BBF",
  },
] as const;

const AMBIENT_DUST = Array.from({ length: 18 }, (_, i) => ({
  bx: ((i * 73 + 19) % 100) / 100,
  by: ((i * 41 + 29) % 100) / 100,
  r: 0.9 + (i % 3) * 0.55,
  spd: 0.35 + (i % 5) * 0.14,
  phase: i * 1.17,
}));

function drawSmoothRibbon(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<{ x: number; y: number }>,
  closeToY?: number
) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
  if (closeToY !== undefined) {
    ctx.lineTo(last.x, closeToY);
    ctx.lineTo(pts[0].x, closeToY);
    ctx.closePath();
  }
}

/**
 * Artistic silk-ribbon & coupled spring-pearl choreography:
 * 7 luminous glass pearls coupled via the real 2nd-order damped spring equation,
 * wrapped in 3 flowing additive silk ribbons with interactive cursor magnetism
 * and click-to-impulse wave propagation.
 */
export const SpringHarmonicCanvas: React.FC<{
  preset: (typeof SPRING_PRESETS)[number];
  compact?: boolean;
}> = ({ preset, compact = false }) => {
  const reduced = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inViewRef = useRef(false);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });
  const pulseStartRef = useRef<number>(0);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    };
    resize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    let raf = 0;
    const loopMs = 3600;
    pulseStartRef.current = performance.now();

    const pearlCount = 7;
    const smoothPtr = { x: 0.5, y: 0.5, force: 0 };

    const drawStage = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;
      if (w < 20 || h < 20) {
        if (!reduced) raf = requestAnimationFrame(drawStage);
        return;
      }

      const elapsed = reduced ? 1350 : (now - pulseStartRef.current) % loopMs;
      const sec = now * 0.001;
      const tNorm = elapsed / loopMs;
      const cycleDir = Math.floor((now - pulseStartRef.current) / loopMs) % 2 === 0 ? 1 : -1;

      // Smooth magnetic cursor follow
      const targetForce = pointerRef.current.active && !reduced ? 1 : 0;
      smoothPtr.force += (targetForce - smoothPtr.force) * 0.09;
      smoothPtr.x += (pointerRef.current.x - smoothPtr.x) * 0.14;
      smoothPtr.y += (pointerRef.current.y - smoothPtr.y) * 0.14;

      ctx.clearRect(0, 0, w, h);

      const scaleX = w / 540;
      const scaleY = h / 230;
      ctx.save();
      ctx.scale(scaleX, scaleY);

      const centerY = 116;
      const marginX = 48;
      const spanW = 540 - marginX * 2;
      const ampBase = 56;
      const secondaryTone = preset.id === "snappy" ? "#6E9BB5" : "#D4AF63";
      const tertiaryTone = preset.id === "damped" ? "#5FA882" : "#9D8BBF";

      // 1. Soft atmospheric focal halo shifting gently with the wave center
      const auraX = 270 + Math.sin(sec * 0.55) * 90;
      const bgAura = ctx.createRadialGradient(auraX, centerY, 8, auraX, centerY, 210);
      bgAura.addColorStop(0, `${preset.accent}24`);
      bgAura.addColorStop(0.55, `${tertiaryTone}12`);
      bgAura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bgAura;
      ctx.fillRect(0, 0, 540, 230);

      // 2. Delicate floating ambient stardust motes
      for (const d of AMBIENT_DUST) {
        const dx = d.bx * 540 + Math.sin(sec * d.spd + d.phase) * 14;
        const dy = d.by * 230 + Math.cos(sec * d.spd * 0.8 + d.phase) * 10;
        const tw = reduced ? 0.28 : 0.14 + 0.28 * (0.5 + 0.5 * Math.sin(sec * 1.4 + d.phase));
        ctx.fillStyle = `rgba(255, 251, 235, ${tw.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Minimal horizon hairline (whisper-soft reference axis)
      const railGrad = ctx.createLinearGradient(marginX, 0, 540 - marginX, 0);
      railGrad.addColorStop(0, "rgba(255,255,255,0)");
      railGrad.addColorStop(0.5, "rgba(255,255,255,0.12)");
      railGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = railGrad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(marginX - 18, centerY);
      ctx.lineTo(540 - marginX + 18, centerY);
      ctx.stroke();

      // 4. Three additive flowing silk spline ribbons driven by exact active spring equation
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const sampleCount = 46;
      const horizonSec = 1.45;

      for (const layer of SILK_LAYERS) {
        const pts: { x: number; y: number }[] = [];
        for (let i = 0; i <= sampleCount; i++) {
          const u = i / sampleCount; // 0..1 left-to-right
          const x = marginX - 16 + (spanW + 32) * u;
          // Wave launches RTL (right pearl leads!)
          const rtlDelay = (1 - u) * 0.42;
          const localT = reduced
            ? 0.42 + u * 0.45 + layer.phase
            : Math.max(0, tNorm * horizonSec - rtlDelay + layer.phase * 0.25);

          const sp = evalSpringSample(
            preset.zeta * (layer.mul === 1 ? 1 : 0.92),
            preset.omega * layer.mul,
            localT
          );
          const breath = reduced
            ? Math.sin(u * Math.PI * 2 + layer.phase * 4) * 14
            : Math.sin(sec * 1.45 + u * 4.4 + layer.phase * 5) * 13;
          const springWave = (sp.val - 0.52) * ampBase * 1.38 * cycleDir * layer.amp;
          const envelope = Math.sin(u * Math.PI * 0.92 + 0.04);

          // Cursor magnetism gently bends the silk toward pointer
          const px = smoothPtr.x * 540;
          const py = smoothPtr.y * 230;
          const dist = Math.abs(x - px);
          const mag = Math.exp(-(dist * dist) / 9500) * smoothPtr.force;
          const pullY = (py - centerY) * mag * 0.58 * layer.amp;

          const y = centerY - (springWave + breath) * envelope + pullY;
          pts.push({ x, y });
        }

        const ribbonColor = layer.tint || preset.accent;

        // Soft vertical gossamer silk fill
        drawSmoothRibbon(ctx, pts, centerY);
        const veil = ctx.createLinearGradient(0, centerY - 76, 0, centerY + 76);
        veil.addColorStop(
          0,
          `${ribbonColor}${Math.round(layer.fillAlpha * 255)
            .toString(16)
            .padStart(2, "0")}`
        );
        veil.addColorStop(0.5, "rgba(0,0,0,0)");
        veil.addColorStop(
          1,
          `${ribbonColor}${Math.round(layer.fillAlpha * 200)
            .toString(16)
            .padStart(2, "0")}`
        );
        ctx.fillStyle = veil;
        ctx.fill();

        // Luminous edge stroke
        drawSmoothRibbon(ctx, pts);
        const strokeGrad = ctx.createLinearGradient(marginX, 0, 540 - marginX, 0);
        strokeGrad.addColorStop(0, `${secondaryTone}22`);
        strokeGrad.addColorStop(0.32, ribbonColor);
        strokeGrad.addColorStop(0.68, "#FFFBEB");
        strokeGrad.addColorStop(1, `${tertiaryTone}44`);
        ctx.strokeStyle = strokeGrad;
        ctx.lineWidth = layer.width;
        ctx.globalAlpha = layer.strokeAlpha;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();

        // Extra wide halo pass for the hero silk ribbon
        if (layer.mul === 1) {
          ctx.lineWidth = 9.5;
          ctx.globalAlpha = 0.2;
          ctx.strokeStyle = ribbonColor;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // 5. Seven Coupled Frosted Glass & Pearl Kinetic Nodes (RTL Staggered Spring Chain)
      const nodes: { x: number; y: number; r: number; energy: number; vel: number }[] = [];
      for (let i = 0; i < pearlCount; i++) {
        // Rightmost pearl (i=0) leads; cascade sweeps cleanly right-to-left
        const u = 1 - i / (pearlCount - 1);
        const x = marginX + spanW * u;
        const stagger = i * 0.068;
        const localT = reduced ? 0.36 + i * 0.14 : Math.max(0, tNorm * horizonSec - stagger);
        const sp = evalSpringSample(preset.zeta, preset.omega, localT);
        const breath = reduced ? 0 : Math.sin(sec * 1.45 + u * 4.4) * 11;
        const px = smoothPtr.x * 540;
        const py = smoothPtr.y * 230;
        const dist = Math.abs(x - px);
        const mag = Math.exp(-(dist * dist) / 7200) * smoothPtr.force;
        const y =
          centerY -
          ((sp.val - 0.52) * ampBase * 1.38 * cycleDir + breath) +
          (py - centerY) * mag * 0.7;
        const velNorm = Math.min(1, Math.abs(sp.vel) / Math.max(4, preset.omega * 0.75));
        const r = (i === 0 || i === pearlCount - 1 ? 6.4 : 7.8) + velNorm * 2.2 + mag * 3;
        nodes.push({ x, y, r, energy: Math.max(mag, velNorm), vel: sp.vel });
      }

      // Draw faint harmonic vertical drop stems connecting each pearl to the horizon
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const stemGrad = ctx.createLinearGradient(n.x, n.y, n.x, centerY);
        stemGrad.addColorStop(0, `${preset.accent}55`);
        stemGrad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = stemGrad;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(n.x, centerY);
        ctx.stroke();
      }

      // Draw pearl orbs with layered bloom halo + crisp crescent specular highlight
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const orbTone =
          i === 0
            ? "#FFFBEB"
            : i % 3 === 1
              ? preset.accent
              : i % 3 === 2
                ? secondaryTone
                : tertiaryTone;

        // Soft outer luminous halo scaled by real velocity energy
        const haloR = 20 + n.energy * 22;
        const halo = ctx.createRadialGradient(n.x, n.y, 1, n.x, n.y, haloR);
        halo.addColorStop(0, `${orbTone}88`);
        halo.addColorStop(0.42, `${preset.accent}2e`);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(n.x, n.y, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Delicate orbital pulse ring around leading node
        if (i === 0 || n.energy > 0.55) {
          const ringR = n.r + 5 + (reduced ? 2 : Math.sin(sec * 3 + i) * 3.5);
          ctx.strokeStyle = `${orbTone}55`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(n.x, n.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Translucent frosted glass core + ivory inner glint
        const coreGrad = ctx.createRadialGradient(
          n.x - n.r * 0.32,
          n.y - n.r * 0.34,
          0.5,
          n.x,
          n.y,
          n.r
        );
        coreGrad.addColorStop(0, "#FFFFFF");
        coreGrad.addColorStop(0.48, orbTone);
        coreGrad.addColorStop(1, "rgba(8, 12, 22, 0.92)");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      ctx.restore();

      if (!reduced && inViewRef.current && !document.documentElement.dataset.introOpen) {
        raf = requestAnimationFrame(drawStage);
      }
    };

    const startLoop = () => {
      cancelAnimationFrame(raf);
      if (reduced) {
        drawStage(performance.now());
        return;
      }
      if (inViewRef.current && !document.documentElement.dataset.introOpen) {
        raf = requestAnimationFrame(drawStage);
      }
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              inViewRef.current = Boolean(entry?.isIntersecting);
              if (inViewRef.current) startLoop();
              else cancelAnimationFrame(raf);
            },
            { threshold: 0.05 }
          )
        : null;

    inViewRef.current = typeof IntersectionObserver === "undefined";
    io?.observe(wrap);
    const onIntroChange = () => startLoop();
    window.addEventListener("rtmlab:intro-visibility", onIntroChange);

    pulseStartRef.current = performance.now();
    drawStage(pulseStartRef.current);
    startLoop();

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      window.removeEventListener("rtmlab:intro-visibility", onIntroChange);
    };
  }, [preset, reduced]);

  return (
    <motion.div
      ref={wrapRef}
      initial={reduced ? undefined : { opacity: 0, x: -46, y: -24, rotate: -1.6, scale: 0.95 }}
      whileInView={reduced ? undefined : { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.25 }}
      transition={{ type: "spring", stiffness: 105, damping: 22, mass: 1.05 }}
      onPointerMove={(e) => {
        if (e.pointerType === "touch") return;
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
          y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      onClick={() => {
        pulseStartRef.current = performance.now();
        soundEngine.playTick(1.08);
      }}
      title="با حرکت موس یا کلیک موج فنری را هدایت کنید"
      className={cn(
        "group relative cursor-pointer overflow-hidden rounded-[30px] border border-white/[0.11] bg-[#060810] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,255,255,0.09)] will-change-transform",
        compact ? "p-3" : "p-4 sm:p-5"
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-75"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 25%, rgba(82,166,159,0.14), transparent 55%), radial-gradient(circle at 82% 75%, rgba(201,164,92,0.12), transparent 56%)",
        }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        className={cn("relative z-10 w-full", compact ? "h-44" : "h-56 sm:h-64")}
      />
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

/* Precomputed 12-fold Persian Shamsa / Girih rosette SVG path for Manifesto scroll reveal. */
const SHAMSA_STAR_PATH = (() => {
  const pts: string[] = [];
  const total = 24;
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 185 : 108;
    const x = 220 + Math.cos(a) * r;
    const y = 220 + Math.sin(a) * r;
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `${pts.join(" ")} Z`;
})();

const SHAMSA_INNER_STAR_PATH = (() => {
  const pts: string[] = [];
  const total = 24;
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2 - Math.PI / 2 + Math.PI / 12;
    const r = i % 2 === 0 ? 152 : 76;
    const x = 220 + Math.cos(a) * r;
    const y = 220 + Math.sin(a) * r;
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `${pts.join(" ")} Z`;
})();

const SHAMSA_VERTICES = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
  return { x: 220 + Math.cos(a) * 185, y: 220 + Math.sin(a) * 185, gold: i % 2 === 0 };
});

/* ============================================================================
   ACT 02: PINNED STICKY SCROLL-SCRUBBED KINETIC MANIFESTO + SHAMSA OBSERVATORY
   ============================================================================ */
const StickyGirihTheater: React.FC = () => {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 95, damping: 24, mass: 0.55 });

  const ribbonTopX = useTransform(smooth, [0, 1], [140, -180]);
  const ribbonBottomX = useTransform(smooth, [0, 1], [-140, 180]);
  const rosetteRotate = useTransform(smooth, [0, 1], [-18, 28]);
  const innerRotate = useTransform(smooth, [0, 1], [24, -32]);
  const rosetteDraw = useTransform(smooth, [0.05, 0.72], [0.06, 1]);
  const rosetteOpacity = useTransform(smooth, [0.02, 0.28, 0.85, 1], [0.12, 0.55, 0.5, 0.16]);
  const haloScale = useTransform(smooth, [0.08, 0.55, 1], [0.65, 1.25, 0.92]);
  const haloOpacity = useTransform(smooth, [0.04, 0.45, 1], [0.22, 0.88, 0.28]);
  const lineScale = useTransform(smooth, [0.1, 0.78], [0, 1]);

  return (
    <section
      ref={ref}
      aria-label="مانیفست مهندسی حرکت"
      className="relative h-[200vh] bg-gradient-to-b from-[#05060A] via-[#080A12] to-[#05060A]"
    >
      <div className="sticky top-0 flex h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 sm:px-8">
        {/* Scroll-Drawn Persian Sacred-Geometry Shamsa Rosette Backdrop */}
        <motion.div
          aria-hidden
          style={reduced ? { opacity: 0.35, scale: 1 } : { scale: haloScale, opacity: haloOpacity }}
          className="pointer-events-none absolute h-[32rem] w-[32rem] rounded-full sm:h-[42rem] sm:w-[42rem]"
        >
          <div
            className="h-full w-full rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(212,175,99,0.13) 0%, rgba(82,166,159,0.08) 38%, rgba(157,139,191,0.04) 62%, transparent 78%)",
            }}
          />
        </motion.div>

        <motion.svg
          viewBox="0 0 440 440"
          aria-hidden
          style={reduced ? { opacity: 0.28 } : { opacity: rosetteOpacity }}
          className="pointer-events-none absolute h-[24rem] w-[24rem] sm:h-[34rem] sm:w-[34rem]"
          fill="none"
        >
          <defs>
            <linearGradient id="manifesto-shamsa-gold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#52A69F" />
              <stop offset="100%" stopColor="#9D8BBF" />
            </linearGradient>
          </defs>

          {/* Outer Orbital Calibration Ring */}
          <motion.circle
            cx="220"
            cy="220"
            r="204"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.9"
            strokeDasharray="4 6"
          />

          {/* Primary 12-Fold Rotating Shamsa Star */}
          <motion.g
            style={
              reduced
                ? { transformOrigin: "220px 220px" }
                : { rotate: rosetteRotate, transformOrigin: "220px 220px" }
            }
          >
            <motion.path
              d={SHAMSA_STAR_PATH}
              stroke="url(#manifesto-shamsa-gold)"
              strokeWidth="1.2"
              strokeLinejoin="round"
              style={reduced ? { pathLength: 1 } : { pathLength: rosetteDraw }}
            />
            {SHAMSA_VERTICES.map((v, i) => (
              <circle
                key={i}
                cx={v.x}
                cy={v.y}
                r={v.gold ? 2.4 : 1.8}
                fill={v.gold ? "#FDE68A" : "#67E8F9"}
                fillOpacity={0.78}
              />
            ))}
          </motion.g>

          {/* Counter-Rotating Inner Geometric Star */}
          <motion.g
            style={
              reduced
                ? { transformOrigin: "220px 220px" }
                : { rotate: innerRotate, transformOrigin: "220px 220px" }
            }
          >
            <motion.path
              d={SHAMSA_INNER_STAR_PATH}
              stroke="rgba(255,251,235,0.22)"
              strokeWidth="0.9"
              strokeLinejoin="round"
              style={reduced ? { pathLength: 1 } : { pathLength: rosetteDraw }}
            />
            <circle cx="220" cy="220" r="64" stroke="rgba(212,175,99,0.18)" strokeWidth="0.8" />
          </motion.g>
        </motion.svg>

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

        {/* Focused Scroll-Scrubbed Manifesto Headline + Hairline Light Threads */}
        <div className="relative z-10 flex w-full max-w-5xl flex-col items-center text-center">
          <motion.span
            aria-hidden
            style={reduced ? { scaleX: 1 } : { scaleX: lineScale }}
            className="mb-7 h-px w-36 bg-gradient-to-l from-transparent via-[#FDE68A]/70 to-transparent sm:w-52"
          />

          <h2 className="font-hasti flex max-w-[54rem] flex-wrap items-center justify-center gap-x-2.5 gap-y-2 text-[26px] font-extrabold leading-[1.68] text-white drop-shadow-[0_12px_40px_rgba(0,0,0,0.8)] sm:gap-x-3.5 sm:text-[38px] lg:text-[46px]">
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

          <motion.span
            aria-hidden
            style={reduced ? { scaleX: 1 } : { scaleX: lineScale }}
            className="mt-7 h-px w-36 bg-gradient-to-l from-transparent via-cyan-300/65 to-transparent sm:w-52"
          />
        </div>
      </div>
    </section>
  );
};

/* ============================================================================
   ACT 03: INTERACTIVE SPECIMEN LABS (SPRING · TYPOGRAPHY · SHUFFLE SHADERS)
   ============================================================================ */
interface ScrollDeckCardProps {
  index: number;
  total: number;
  shader: ShaderDef;
  progress: MotionValue<number>;
  frontIdx: number;
  paused: boolean;
  compact?: boolean;
  onJumpTo: (idx: number) => void;
}

const ScrollDeckShaderCard: React.FC<ScrollDeckCardProps> = ({
  index,
  total,
  shader,
  progress,
  frontIdx,
  paused,
  compact = false,
  onJumpTo,
}) => {
  const reduced = useReducedMotion();
  const isFront = index === frontIdx;

  // Continuous 3D fan-deck driven by scroll:
  // Front sits dead-center; next & previous shaders visibly fan out left/right
  // from frame 1 so every card reads immediately, and scrolling sweeps them
  // smoothly left -> center -> right -> tucked behind.
  const steps = Math.max(1, total - 1);
  const wingX = compact ? 74 : 210;

  const computeState = (v: number) => {
    const pos = Math.max(0, Math.min(steps, v * steps));
    // Signed shortest cyclic offset in (-total/2, total/2]
    let offset = index - pos;
    while (offset > total / 2) offset -= total;
    while (offset <= -total / 2) offset += total;

    const abs = Math.abs(offset);
    if (abs <= 1.05) {
      // Primary sweep zone between left wing, center front, and right wing
      const side = offset; // -1 (right) .. 0 (center) .. +1 (left)
      const ease = Math.min(1, abs);
      const smooth = ease * ease * (3 - 2 * ease);
      return {
        x: -side * wingX,
        y: smooth * (compact ? 14 : 20),
        scale: 1 - smooth * (compact ? 0.17 : 0.16),
        rotateZ: -side * (compact ? 5.5 : 7),
        opacity: 1 - smooth * 0.14,
        z: Math.round(32 - smooth * 14),
      };
    }

    // Back card tucked softly above/behind the active center card
    const backT = Math.min(1, abs - 1);
    const sign = offset >= 0 ? -1 : 1;
    return {
      x: sign * wingX * (1 - backT * 0.9),
      y: (compact ? 14 : 20) - backT * (compact ? 30 : 38),
      scale: (compact ? 0.83 : 0.84) - backT * 0.1,
      rotateZ: sign * (compact ? 5.5 : 7) * (1 - backT),
      opacity: Math.max(0.45, 0.86 - backT * 0.36),
      z: 10,
    };
  };

  const x = useTransform(progress, (v) => (reduced ? computeState(0).x : computeState(v).x));
  const y = useTransform(progress, (v) => (reduced ? computeState(0).y : computeState(v).y));
  const scale = useTransform(progress, (v) =>
    reduced ? computeState(0).scale : computeState(v).scale
  );
  const rotateZ = useTransform(progress, (v) =>
    reduced ? computeState(0).rotateZ : computeState(v).rotateZ
  );
  const opacity = useTransform(progress, (v) =>
    reduced ? computeState(0).opacity : computeState(v).opacity
  );
  const zIndex = useTransform(progress, (v) => (reduced ? computeState(0).z : computeState(v).z));

  const hueVal =
    shader.id === "kaleidoscope"
      ? 0.62
      : shader.id === "synth-grid"
        ? 0.78
        : shader.id === "neon-rings"
          ? 0.48
          : 0.38;

  const isNear = Math.abs(index - frontIdx) <= 1 || (frontIdx === 0 && index === total - 1);

  return (
    <motion.div
      style={{ x, y, scale, rotateZ, opacity, zIndex }}
      onClick={() => {
        if (!isFront) onJumpTo(index);
        else {
          soundEngine.playSnap();
          navigate("/studio/engines");
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={shader.nameFa}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onJumpTo((index + 1) % total);
        }
      }}
      className={cn(
        "group absolute inset-x-1 cursor-pointer overflow-hidden rounded-[26px] border p-[1.5px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.96)] will-change-transform sm:inset-x-0",
        compact ? "h-[235px]" : "h-[268px] sm:h-[304px]",
        isFront
          ? "border-white/25 bg-gradient-to-br from-cyan-400/50 via-white/10 to-amber-300/45 shadow-[0_32px_90px_-22px_rgba(82,166,159,0.3)]"
          : "border-white/[0.12] bg-[#0B0E17]"
      )}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[24.5px] bg-[#070910]">
        {/* Architectural Corner Calibration Notches */}
        <span
          aria-hidden
          className="pointer-events-none absolute start-2.5 top-2.5 z-20 h-3 w-3 rounded-ss-sm border-s border-t border-white/40"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute end-2.5 top-2.5 z-20 h-3 w-3 rounded-se-sm border-e border-t border-white/40"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-2.5 start-2.5 z-20 h-3 w-3 rounded-es-sm border-b border-s border-white/40"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-2.5 end-2.5 z-20 h-3 w-3 rounded-ee-sm border-b border-e border-white/40"
        />

        <ShaderSurface
          def={shader}
          paused={paused || !isNear}
          speed={isFront ? 0.58 : 0.34}
          scale={shader.preset.scale}
          hue={hueVal}
          warp={shader.preset.warp}
          grain={0.08}
          interactive={false}
          className="h-full w-full"
        />

        {/* Top Specular Shader Title Chip */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/75 via-black/30 to-transparent px-4 pb-8 pt-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--accent)]" />
            <span>{shader.nameFa}</span>
          </span>
        </div>

        {/* Bottom Glass CTA Pill */}
        {isFront && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playSnap();
              navigate("/studio/engines");
            }}
            className="absolute bottom-3.5 end-3.5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/70 px-3.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition-colors hover:border-cyan-300/70 hover:bg-black/90"
          >
            <span>باز کردن در آزمایشگاه</span>
            <ArrowLeft className="h-3 w-3" />
          </button>
        )}
      </div>
    </motion.div>
  );
};

export const ScrollShaderDeck: React.FC<{ compact?: boolean; title?: string }> = ({
  compact = false,
  title = "پس‌زمینه‌های شیدر زنده در مرورگر",
}) => {
  const deckSectionRef = useRef<HTMLDivElement | null>(null);
  const shaderDeckInView = useInView(deckSectionRef, { amount: 0.08 });
  const [activeShaderIdx, setActiveShaderIdx] = useState(0);

  const shaderCards = useMemo(() => {
    const ids = ["kaleidoscope", "synth-grid", "neon-rings", "aurora-curtain"];
    return ids.map((id) => SHADERS.find((s) => s.id === id) ?? SHADERS[0]);
  }, []);

  const { scrollYProgress: deckRaw } = useScroll({
    target: deckSectionRef,
    offset: ["start start", "end end"],
  });
  const deckScroll = useSpring(deckRaw, { stiffness: 120, damping: 24, mass: 0.55 });

  useMotionValueEvent(deckScroll, "change", (v) => {
    const total = shaderCards.length;
    const pos = Math.max(0, Math.min(total - 1, v * (total - 1)));
    const nextIdx = Math.min(total - 1, Math.max(0, Math.round(pos)));
    if (nextIdx !== activeShaderIdx) setActiveShaderIdx(nextIdx);
  });

  const scrollToCard = (idx: number) => {
    soundEngine.playTick(1.06);
    setActiveShaderIdx(idx);
    const el = deckSectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetFrac = idx / Math.max(1, shaderCards.length - 1);
    window.scrollTo({ top: docTop + scrollable * targetFrac, behavior: "smooth" });
  };

  return (
    <div ref={deckSectionRef} className={cn("relative", compact ? "h-[185vh]" : "h-[245vh]")}>
      <div className="sticky top-0 flex h-[100dvh] flex-col items-center justify-center overflow-x-clip px-3">
        <div
          className={cn(
            "w-full space-y-6 text-center",
            compact ? "max-w-[300px]" : "max-w-[520px]"
          )}
        >
          <h2
            className={cn(
              "font-hasti text-white",
              compact ? "text-[24px] leading-[1.45]" : "text-[30px] sm:text-[38px]"
            )}
          >
            {title}
          </h2>

          <div
            className={cn(
              "relative mx-auto flex w-full items-center justify-center",
              compact ? "h-[270px]" : "h-[310px] sm:h-[345px]"
            )}
          >
            {shaderCards.map((shader, idx) => (
              <ScrollDeckShaderCard
                key={shader.id}
                index={idx}
                total={shaderCards.length}
                shader={shader}
                progress={deckScroll}
                frontIdx={activeShaderIdx}
                paused={!shaderDeckInView}
                compact={compact}
                onJumpTo={scrollToCard}
              />
            ))}
          </div>

          <div className="flex items-center justify-center gap-2 pt-1">
            {shaderCards.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={s.nameFa}
                onClick={() => scrollToCard(idx)}
                className={cn(
                  "h-2 rounded-full transition-all duration-300",
                  idx === activeShaderIdx
                    ? "w-7 bg-[color:var(--accent)]"
                    : "w-2 bg-white/20 hover:bg-white/40"
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const SpecimenLabs: React.FC<{ onOpenFont: (fontId: string) => void }> = ({ onOpenFont }) => {
  const reduced = useReducedMotion();
  const [presetIdx, setPresetIdx] = useState(0);
  const activePreset = SPRING_PRESETS[presetIdx] ?? SPRING_PRESETS[0];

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
                  ? "border-cyan-400/60 bg-cyan-400/15 text-white shadow-[0_0_24px_-6px_rgba(82,166,159,0.6)]"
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
                  ? "border-amber-400/65 bg-amber-400/15 text-amber-100 shadow-[0_0_24px_-6px_rgba(201,164,92,0.6)]"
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
                  ? "border-violet-400/65 bg-violet-400/15 text-violet-100 shadow-[0_0_24px_-6px_rgba(157,139,191,0.6)]"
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
                  "radial-gradient(circle at 20% 20%, rgba(82,166,159,0.14), transparent 65%)",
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

      {/* ── LAB C: STICKY SCROLL-SCRUBBED SHUFFLE SHADER DECK ─ */}
      <ScrollShaderDeck />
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
        className="group relative flex h-24 w-[166px] shrink-0 flex-col justify-end overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0E17]/95 p-3.5 text-start transition-all duration-300 hover:-translate-y-1.5 hover:scale-[1.02] hover:border-white/25 sm:h-28 sm:w-56 sm:rounded-3xl sm:p-4"
      >
        {/* Subtle Colored Ambient Halo Inside Card */}
        <span
          aria-hidden
          className="pointer-events-none absolute -end-8 -top-8 h-24 w-24 rounded-full opacity-15 blur-2xl transition-opacity duration-300 group-hover:opacity-35"
          style={{ backgroundColor: p.accent }}
        />

        {/* Large Engraved Background Numeral — Behind White Persian Title */}
        <span
          aria-hidden
          className="font-numeric pointer-events-none absolute -top-1 end-3 select-none text-[52px] font-bold leading-none text-white/[0.05] transition-colors duration-300 group-hover:text-white/[0.095] sm:text-[62px]"
        >
          {cleanNum}
        </span>

        <div className="relative z-10 text-[12px] font-bold leading-snug text-zinc-100 group-hover:text-white sm:text-[13.5px]">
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
        contentVisibility: "auto",
        containIntrinsicSize: "auto 460px",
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
            "radial-gradient(70% 55% at 50% 50%, rgba(157,139,191,0.075) 0%, transparent 72%)",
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

      {/* Desktop: Automatic Continuous Counter-Flowing Left/Right Lanes (generous vertical clearance so hovered lifted cards never clip) */}
      <div
        className="vault-lane relative z-10 hidden space-y-5 overflow-x-clip px-0 pb-6 pt-8 sm:block"
        dir="ltr"
        style={{
          maskImage: "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)",
          WebkitMaskImage: "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)",
        }}
      >
        <div className={cn("flex w-max gap-3.5 py-2", !reduced && "vault-marquee-right")}>
          {topPillars.map((p) => renderPillarCard(p, false))}
          {topPillars.map((p) => renderPillarCard(p, true))}
        </div>
        <div className={cn("flex w-max gap-3.5 py-2", !reduced && "vault-marquee-left")}>
          {bottomPillars.map((p) => renderPillarCard(p, false))}
          {bottomPillars.map((p) => renderPillarCard(p, true))}
        </div>
      </div>

      {/* Mobile-Native Design: Compact Staggered Glowing Obsidian Constellation Index */}
      <div className="relative z-10 mx-auto grid max-w-md grid-cols-2 gap-2 px-4 sm:hidden">
        {DESIGN_LAB_PILLARS.map((p, idx) => {
          const cleanNum = faCount(parseInt(p.code, 10));
          return (
            <motion.button
              key={`mob-${p.id}`}
              type="button"
              onClick={() => onOpenPillar(p.id)}
              initial={reduced ? undefined : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: (idx % 4) * 0.04 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              className={cn(
                "group relative flex min-h-[54px] items-center gap-2 overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0B0E18]/92 px-2.5 py-2 text-start",
                idx % 2 === 1 && "translate-y-1.5"
              )}
            >
              <span
                aria-hidden
                className="absolute inset-y-2 start-0 w-[2.5px] rounded-e-full"
                style={{
                  backgroundColor: p.accent,
                  boxShadow: `0 0 10px ${p.accent}`,
                }}
              />
              <span
                className="font-numeric inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold"
                style={{ backgroundColor: `${p.accent}1f`, color: p.accent }}
              >
                {cleanNum}
              </span>
              <span className="line-clamp-2 text-[10.5px] font-bold leading-snug text-zinc-100">
                {p.titleFa}
              </span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
};

/* ============================================================================
   ACT 05: BESPOKE SOUND & AI STUDIO SHOWCASE (ACOUSTIC SCULPTURE + NEURAL BRAIN)
   ============================================================================ */
export const SamsungWaveVisualizer: React.FC<{
  reduced: boolean | null;
  compact?: boolean;
}> = ({ reduced, compact = false }) => (
  <svg
    viewBox="0 0 180 96"
    className={cn("w-full overflow-visible", compact ? "h-16" : "h-24")}
    fill="none"
    aria-hidden
  >
    <defs>
      <radialGradient id="sonic-disc-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(194,118,108,0.38)" />
        <stop offset="55%" stopColor="rgba(212,175,99,0.12)" />
        <stop offset="100%" stopColor="rgba(0,0,0,0)" />
      </radialGradient>
      <radialGradient id="sonic-vinyl-body" cx="42%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#262936" />
        <stop offset="55%" stopColor="#101219" />
        <stop offset="100%" stopColor="#07080D" />
      </radialGradient>
      <linearGradient id="sonic-arc-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="50%" stopColor="#FDE68A" />
        <stop offset="100%" stopColor="#6E9BB5" />
      </linearGradient>
    </defs>

    {/* Warm Atmospheric Halo */}
    <motion.circle
      cx="90"
      cy="48"
      r="44"
      fill="url(#sonic-disc-glow)"
      animate={reduced ? undefined : { scale: [0.92, 1.14, 0.92], opacity: [0.7, 1, 0.7] }}
      transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
      style={{ originX: "90px", originY: "48px" }}
    />

    {/* Expanding Acoustic Sound-Pulse Ripples */}
    {!reduced &&
      [0, 1].map((i) => (
        <motion.circle
          key={`sonic-wave-${i}`}
          cx="90"
          cy="48"
          r="31"
          stroke={i === 0 ? "#FB7185" : "#6E9BB5"}
          strokeWidth="1"
          initial={{ scale: 0.98, opacity: 0.48 }}
          animate={{ scale: 1.54, opacity: 0 }}
          transition={{ duration: 2.4, delay: i * 1.2, repeat: Infinity, ease: "easeOut" }}
          style={{ originX: "90px", originY: "48px" }}
        />
      ))}

    {/* Outer Spatial Acoustic Segmented Arcs (smoothly counter-rotating) */}
    <motion.g
      animate={reduced ? undefined : { rotate: -360, scale: [0.98, 1.05, 0.98] }}
      transition={{
        rotate: { duration: 11, repeat: Infinity, ease: "linear" },
        scale: { duration: 2.6, repeat: Infinity, ease: "easeInOut" },
      }}
      style={{ originX: "90px", originY: "48px" }}
    >
      <path
        d="M 52 34 A 40 40 0 0 1 90 8"
        stroke="#FB7185"
        strokeOpacity="0.72"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M 128 62 A 40 40 0 0 1 90 88"
        stroke="#6E9BB5"
        strokeOpacity="0.58"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </motion.g>

    {/* Main Spinning Obsidian Acoustic Vinyl Disc */}
    <motion.g
      animate={reduced ? undefined : { rotate: 360 }}
      transition={{ duration: 4.8, repeat: Infinity, ease: "linear" }}
      style={{ originX: "90px", originY: "48px" }}
    >
      <circle
        cx="90"
        cy="48"
        r="31"
        fill="url(#sonic-vinyl-body)"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1.15"
      />
      {/* Ultra-fine Vinyl Micro-Grooves */}
      {[25.5, 21.5, 17.5, 13.5].map((r) => (
        <circle
          key={r}
          cx="90"
          cy="48"
          r={r}
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="0.75"
          strokeDasharray={r === 21.5 ? "14 7" : undefined}
        />
      ))}
      {/* Rotating Diagonal Specular Sheen Wedges */}
      <path
        d="M 90 17 A 31 31 0 0 1 116 32"
        stroke="url(#sonic-arc-sheen)"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M 90 79 A 31 31 0 0 1 64 64"
        stroke="url(#sonic-arc-sheen)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.68"
      />
    </motion.g>

    {/* Breathing Rose-Gold Center Spindle Label */}
    <motion.circle
      cx="90"
      cy="48"
      r="9.2"
      fill="rgba(194,118,108,0.28)"
      stroke="#FB7185"
      strokeWidth="1.3"
      animate={reduced ? undefined : { scale: [0.95, 1.24, 0.95], opacity: [0.75, 1, 0.75] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      style={{ originX: "90px", originY: "48px" }}
    />
    <circle cx="90" cy="48" r="2.8" fill="#FFFBEB" />

    {/* Floating Minimal Hardware Tonearm Stylus */}
    <motion.g
      animate={reduced ? undefined : { rotate: [-4.8, 4.8, -4.8] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
      style={{ originX: "136px", originY: "18px" }}
    >
      <circle
        cx="136"
        cy="18"
        r="5.2"
        fill="#12141D"
        stroke="rgba(255,255,255,0.26)"
        strokeWidth="1.2"
      />
      <circle cx="136" cy="18" r="1.8" fill="#FDE68A" />
      <path
        d="M 134 22 L 121 44 L 111 52"
        stroke="rgba(255,251,235,0.82)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <motion.circle
        cx="111"
        cy="52"
        r="2.6"
        fill="#FB7185"
        animate={reduced ? undefined : { scale: [0.9, 1.4, 0.9], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        style={{ originX: "111px", originY: "52px" }}
      />
    </motion.g>
  </svg>
);

export const NeuralBrainArtwork: React.FC<{
  reduced: boolean | null;
  compact?: boolean;
}> = ({ reduced, compact = false }) => (
  <svg
    viewBox="0 0 120 76"
    className={cn("overflow-visible", compact ? "h-16 w-28" : "h-20 w-36")}
    fill="none"
    aria-hidden
  >
    <defs>
      <linearGradient
        id="neural-brain-grad"
        x1="20"
        y1="8"
        x2="100"
        y2="68"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#C97A8A" />
        <stop offset="50%" stopColor="#9D8BBF" />
        <stop offset="100%" stopColor="#6E9BB5" />
      </linearGradient>
    </defs>
    {/* Left & Right Organic Hemispheres without Box Card */}
    <motion.path
      d="M58 18C49 12 34 15 31 27C24 30 22 42 29 48C28 58 40 65 52 59C55 57 58 53 58 48V18Z"
      stroke="url(#neural-brain-grad)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={reduced ? undefined : { pathLength: [0.85, 1, 0.85] }}
      transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
    />
    <motion.path
      d="M62 18C71 12 86 15 89 27C96 30 98 42 91 48C92 58 80 65 68 59C65 57 62 53 62 48V18Z"
      stroke="url(#neural-brain-grad)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={reduced ? undefined : { pathLength: [0.85, 1, 0.85] }}
      transition={{ duration: 4.5, delay: 0.4, repeat: Infinity, ease: "easeInOut" }}
    />
    {/* Internal Synaptic Curves */}
    <path
      d="M42 27C46 31 46 38 40 42M78 27C74 31 74 38 80 42M38 50C44 48 50 50 53 45M82 50C76 48 70 50 67 45"
      stroke="rgba(181,132,168,0.55)"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Travelling Synaptic Sparks */}
    {[
      { cx: 43, cy: 29, delay: 0 },
      { cx: 77, cy: 29, delay: 0.5 },
      { cx: 60, cy: 36, delay: 1.0 },
    ].map((pt, idx) => (
      <motion.circle
        key={idx}
        cx={pt.cx}
        cy={pt.cy}
        r="2.2"
        fill="#F5F3FF"
        animate={reduced ? undefined : { opacity: [0.25, 1, 0.25], scale: [0.8, 1.35, 0.8] }}
        transition={{ duration: 2.2, delay: pt.delay, repeat: Infinity, ease: "easeInOut" }}
      />
    ))}
  </svg>
);

const StudioBentoShowcase: React.FC = () => {
  const reduced = useReducedMotion();

  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <section
      aria-label="سایر استودیوها"
      className="cv-auto mx-auto max-w-5xl px-4 py-20 sm:px-8 sm:py-24"
    >
      <div className="grid gap-5 md:grid-cols-2">
        {/* Card 1: Web Audio Synthesizer with Samsung OneUI Fluid Wave */}
        <motion.button
          type="button"
          onPointerMove={onMove}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ type: "spring", stiffness: 120, damping: 24 }}
          onClick={() => {
            soundEngine.playSnap();
            navigate("/studio/sounds");
          }}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[32px_18px_32px_18px] border border-white/[0.09] bg-[#0B0D14] p-7 text-start transition-colors hover:border-rose-400/45"
          style={{
            backgroundImage:
              "radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(194,118,108, 0.14), transparent 65%)",
          }}
        >
          <div className="flex items-center justify-end">
            <ArrowLeft className="h-4 w-4 text-zinc-500 transition-transform group-hover:-translate-x-1 group-hover:text-rose-300" />
          </div>

          <div className="my-7 flex items-center justify-center">
            <SamsungWaveVisualizer reduced={reduced} />
          </div>

          <div>
            <h3 className="font-hasti text-[21px] text-white">سینت‌سایزر صدای رابط</h3>
            <p className="mt-1.5 text-[12px] text-zinc-400">
              سنتز زندهٔ افکت‌های تعاملی و ریتم اقلیدسی در مرورگر.
            </p>
          </div>
        </motion.button>

        {/* Card 2: AI Prompt Studio with Unboxed Neural Brain Art */}
        <motion.button
          type="button"
          onPointerMove={onMove}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ type: "spring", stiffness: 120, damping: 24, delay: 0.08 }}
          onClick={() => {
            soundEngine.playSnap();
            navigate("/studio/ai");
          }}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[18px_32px_18px_32px] border border-white/[0.09] bg-[#0B0D14] p-7 text-start transition-colors hover:border-fuchsia-400/45"
          style={{
            backgroundImage:
              "radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(181,132,168, 0.14), transparent 65%)",
          }}
        >
          <div className="flex items-center justify-end">
            <ArrowLeft className="h-4 w-4 text-zinc-500 transition-transform group-hover:-translate-x-1 group-hover:text-fuchsia-300" />
          </div>

          <div className="my-7 flex items-center justify-center transition-transform duration-500 group-hover:scale-105">
            <NeuralBrainArtwork reduced={reduced} />
          </div>

          <div>
            <h3 className="font-hasti text-[21px] text-white">کارگاه پرامپت و هوش مصنوعی</h3>
            <p className="mt-1.5 text-[12px] text-zinc-400">
              تولید دستورهای مهندسی موشن و تایپوگرافی RTL.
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
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 680px" }}
      className="relative overflow-x-clip bg-gradient-to-b from-[#05060A] via-[#070912] to-[#030407] px-4 pb-0 pt-28 text-center sm:px-8 sm:pt-36"
    >
      {/* Seamless Upward Solar Glow Feathering into Section Above (No Hard Top Seam) */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-44 inset-x-0 z-0 h-[44rem] overflow-visible"
      >
        <motion.div style={reduced ? undefined : { opacity: sunOpacity }} className="h-full w-full">
          <div
            className="h-full w-full"
            style={{
              background:
                "radial-gradient(62% 55% at 50% 56%, rgba(201,154,92,0.14) 0%, rgba(234,88,12,0.07) 36%, rgba(110,155,181,0.03) 64%, transparent 86%)",
            }}
          />
        </motion.div>

        {/* Travelling Soft Volumetric Solar Orb */}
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
          className="absolute start-1/2 top-44 flex -translate-x-1/2 items-center justify-center will-change-transform"
        >
          <div
            className="absolute h-[36rem] w-[36rem] rounded-full sm:h-[44rem] sm:w-[44rem]"
            style={{
              background:
                "radial-gradient(circle, rgba(254,240,138,0.22) 0%, rgba(201,154,92,0.12) 32%, rgba(234,88,12,0.04) 58%, transparent 78%)",
            }}
          />

          <motion.div
            style={
              reduced
                ? undefined
                : {
                    rotate: beamRotate,
                    background:
                      "repeating-conic-gradient(from 0deg, rgba(253,224,71,0.09) 0deg 5deg, transparent 5deg 20deg)",
                    maskImage:
                      "radial-gradient(circle, rgba(0,0,0,0.85) 12%, rgba(0,0,0,0.3) 42%, transparent 70%)",
                    WebkitMaskImage:
                      "radial-gradient(circle, rgba(0,0,0,0.85) 12%, rgba(0,0,0,0.3) 42%, transparent 70%)",
                  }
            }
            className="absolute h-[26rem] w-[26rem] rounded-full mix-blend-screen sm:h-[32rem] sm:w-[32rem]"
          />

          <div
            className="relative h-44 w-44 rounded-full sm:h-52 sm:w-52"
            style={{
              background:
                "radial-gradient(circle at 48% 45%, rgba(255,251,235,0.92) 0%, rgba(254,240,138,0.72) 26%, rgba(251,191,36,0.42) 54%, rgba(234,88,12,0.12) 78%, transparent 100%)",
              boxShadow:
                "0 0 90px 24px rgba(251,191,36,0.28), 0 0 180px 60px rgba(201,154,92,0.14)",
            }}
          />
        </motion.div>
      </div>

      <div className="relative z-10 mx-auto max-w-4xl">
        {/* Frosted Translucent Cloud Gateway Container Catching Solar Rim-Light Behind It */}
        <div
          className="relative z-10 border border-amber-200/[0.15] bg-gradient-to-b from-[#0D101B]/86 via-[#070911]/90 to-[#05060B]/94 px-6 py-14 shadow-[0_36px_110px_-24px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(254,243,199,0.2)] backdrop-blur-md sm:px-14"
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

          {/* 6 Studio Quick-Jump Buttons — Single Clean Horizontal Line on Desktop */}
          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-2 sm:flex-nowrap">
            {QUICK_STUDIOS.map((st) => {
              const Icon = st.icon;
              const customShape =
                st.id === "fonts"
                  ? "rounded-[18px_8px_18px_8px] hover:rotate-1"
                  : st.id === "motion"
                    ? "rounded-full hover:-translate-y-1"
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
                    "group relative inline-flex shrink-0 items-center gap-2 border border-white/[0.12] bg-[#0B0E18]/85 px-3.5 py-2 text-[11.5px] font-semibold text-zinc-200 backdrop-blur-md transition-colors hover:border-white/30 hover:text-white",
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
                  <span className="font-numeric whitespace-nowrap">{st.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Serene Minimal Colored Horizon Halo at Footer Bottom */}
      <motion.div
        aria-hidden
        style={reduced ? undefined : { y: horizonGlowY }}
        className="pointer-events-none relative z-10 mt-14 h-36 w-full overflow-hidden sm:h-44"
      >
        <div
          className="absolute inset-x-0 bottom-0 h-full"
          style={{
            background:
              "radial-gradient(68% 95% at 50% 108%, rgba(95,168,130,0.34) 0%, rgba(82,166,159,0.18) 28%, rgba(212,175,99,0.12) 52%, transparent 80%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-20"
          style={{
            background:
              "linear-gradient(to top, rgba(95,168,130,0.18) 0%, rgba(110,155,181,0.08) 45%, transparent 100%)",
          }}
        />
      </motion.div>
    </footer>
  );
};

/* ============================================================================
   ACT 05.5: PRISM AURORA MIRROR STAGE
   Full-width obsidian glass horizon split at 64%: layered silk aurora spline
   ribbons sweep across the upper sky, refracted by an interactive vertical
   optical prism beam that follows the pointer, while the lower 36% reflects
   the ribbons as a true inverted dark-glass mirror with gentle water ripples.
   ============================================================================ */
type RgbTuple = readonly [number, number, number];

interface AuroraPalette {
  bgTop: string;
  skyGlow: RgbTuple;
  ribbons: readonly [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
  beam: RgbTuple;
  dotClass: string;
}

const AURORA_PALETTES: readonly [AuroraPalette, AuroraPalette, AuroraPalette] = [
  {
    // Glacier Cyan & Champagne Gold
    bgTop: "#040812",
    skyGlow: [82, 166, 159],
    ribbons: [
      [82, 166, 159],
      [110, 155, 181],
      [95, 168, 130],
      [212, 175, 99],
    ],
    beam: [212, 175, 99],
    dotClass: "w-7 bg-cyan-300 shadow-[0_0_12px_#52A69F]",
  },
  {
    // Amethyst Velvet & Rose Quartz
    bgTop: "#080614",
    skyGlow: [157, 139, 191],
    ribbons: [
      [157, 139, 191],
      [166, 139, 184],
      [201, 122, 138],
      [125, 211, 252],
    ],
    beam: [201, 122, 138],
    dotClass: "w-7 bg-violet-300 shadow-[0_0_12px_#9D8BBF]",
  },
  {
    // Persian Amber & Sunset Coral
    bgTop: "#0B070C",
    skyGlow: [201, 154, 92],
    ribbons: [
      [201, 154, 92],
      [194, 118, 108],
      [253, 224, 71],
      [129, 140, 248],
    ],
    beam: [212, 175, 99],
    dotClass: "w-7 bg-amber-300 shadow-[0_0_12px_#F59E0B]",
  },
];

const rgba = (c: readonly [number, number, number], a: number) =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

const lerpRgb = (out: [number, number, number], target: RgbTuple, t: number) => {
  out[0] += (target[0] - out[0]) * t;
  out[1] += (target[1] - out[1]) * t;
  out[2] += (target[2] - out[2]) * t;
};

const PrismAuroraMirrorStage: React.FC = () => {
  const reduced = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inViewRef = useRef(false);
  const [paletteIdx, setPaletteIdx] = useState<0 | 1 | 2>(0);
  const paletteRef = useRef<0 | 1 | 2>(0);
  const rippleRef = useRef(0);
  const rippleOriginRef = useRef(0.5);
  const wakeRef = useRef<(() => void) | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.4,
    active: false,
  });

  useEffect(() => {
    paletteRef.current = paletteIdx;
    rippleRef.current = 1;
    wakeRef.current?.();
  }, [paletteIdx]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const skyCanvas = document.createElement("canvas");
    const skyCtx = skyCanvas.getContext("2d", { alpha: true });
    if (!skyCtx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      skyCanvas.width = canvas.width;
      skyCanvas.height = Math.max(10, Math.round(canvas.height * 0.64));
    };
    resize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const p0 = AURORA_PALETTES[0];
    const curGlow: [number, number, number] = [...p0.skyGlow];
    const curBeam: [number, number, number] = [...p0.beam];
    const curRibbons: [number, number, number][] = p0.ribbons.map((r) => [...r]);
    let beamX = 0.5;
    let beamBoost = 0;
    let raf = 0;

    const drawRibbon = (
      g: CanvasRenderingContext2D,
      sw: number,
      sh: number,
      sec: number,
      color: [number, number, number],
      idx: number,
      prismX: number,
      energy: number
    ) => {
      const baseFrac = 0.44 + idx * 0.115;
      const ampA = sh * (0.14 - idx * 0.012);
      const ampB = sh * (0.065 + idx * 0.008);
      const speed = 0.42 + idx * 0.13;
      const phase = idx * 1.47;
      const steps = 42;

      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * sw;
        const distBeam = Math.abs(u - prismX);
        const prismLift = Math.exp(-distBeam * distBeam * 28) * sh * (0.09 + energy * 0.08);
        const wave =
          Math.sin(u * 4.4 + sec * speed + phase) * ampA +
          Math.cos(u * 8.1 - sec * speed * 0.68 + phase * 1.2) * ampB;
        const y = sh * baseFrac + wave - prismLift;
        pts.push({ x, y });
      }

      // Soft translucent vertical silk curtain hanging toward the horizon
      g.beginPath();
      g.moveTo(0, sh);
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) g.lineTo(pts[0].x, pts[0].y);
        else {
          const prev = pts[i - 1];
          const curr = pts[i];
          const mx = (prev.x + curr.x) * 0.5;
          const my = (prev.y + curr.y) * 0.5;
          g.quadraticCurveTo(prev.x, prev.y, mx, my);
        }
      }
      const last = pts[pts.length - 1];
      g.lineTo(last.x, last.y);
      g.lineTo(sw, sh);
      g.closePath();

      const grad = g.createLinearGradient(0, sh * 0.08, 0, sh);
      grad.addColorStop(0, rgba(color, 0.02));
      grad.addColorStop(0.42, rgba(color, 0.21 + idx * 0.02 + energy * 0.1));
      grad.addColorStop(0.84, rgba(color, 0.1 + energy * 0.06));
      grad.addColorStop(1, rgba(color, 0.02));
      g.fillStyle = grad;
      g.fill();

      // Luminous silk crest edge highlighting the liquid curve
      g.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) g.moveTo(pts[0].x, pts[0].y);
        else {
          const prev = pts[i - 1];
          const curr = pts[i];
          const mx = (prev.x + curr.x) * 0.5;
          const my = (prev.y + curr.y) * 0.5;
          g.quadraticCurveTo(prev.x, prev.y, mx, my);
        }
      }
      g.lineTo(last.x, last.y);
      const crestGrad = g.createLinearGradient(0, 0, sw, 0);
      crestGrad.addColorStop(0, rgba(color, 0));
      crestGrad.addColorStop(Math.max(0.08, Math.min(0.92, prismX - 0.18)), rgba(color, 0.36));
      crestGrad.addColorStop(
        Math.max(0.05, Math.min(0.95, prismX)),
        rgba([255, 255, 255], 0.55 + energy * 0.28)
      );
      crestGrad.addColorStop(Math.max(0.08, Math.min(0.92, prismX + 0.18)), rgba(color, 0.36));
      crestGrad.addColorStop(1, rgba(color, 0));
      g.strokeStyle = crestGrad;
      g.lineWidth = idx === 3 ? 1.8 : 1.3;
      g.stroke();
    };

    const renderFrame = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const sh = skyCanvas.height;
      if (w < 20 || h < 20 || sh < 10) {
        if (!reduced) raf = requestAnimationFrame(renderFrame);
        return;
      }

      const sec = now * 0.001;
      const target = AURORA_PALETTES[paletteRef.current];
      const colorEase = reduced ? 1 : 0.045;
      lerpRgb(curGlow, target.skyGlow, colorEase);
      lerpRgb(curBeam, target.beam, colorEase);
      for (let i = 0; i < 4; i++) {
        lerpRgb(curRibbons[i], target.ribbons[i], colorEase);
      }

      rippleRef.current = Math.max(0, rippleRef.current * 0.955);
      const autoBeamX = 0.5 + Math.sin(sec * 0.33) * 0.26;
      const targetBeamX = pointerRef.current.active && !reduced ? pointerRef.current.x : autoBeamX;
      beamX += (targetBeamX - beamX) * (pointerRef.current.active ? 0.09 : 0.04);
      beamBoost +=
        ((pointerRef.current.active ? 1 : 0) + rippleRef.current * 0.9 - beamBoost) * 0.08;

      const horizonY = sh;
      const prismPx = beamX * w;

      // 1. Render crisp liquid aurora sky into offscreen skyCanvas
      skyCtx.clearRect(0, 0, w, sh);
      skyCtx.save();
      skyCtx.globalCompositeOperation = "lighter";

      // Atmospheric upper sky dome wash
      const dome = skyCtx.createRadialGradient(
        prismPx,
        sh * 0.95,
        8,
        prismPx,
        sh * 0.72,
        Math.max(w * 0.52, sh * 1.45)
      );
      dome.addColorStop(0, rgba(curGlow, 0.24 + beamBoost * 0.08));
      dome.addColorStop(0.45, rgba(curRibbons[1], 0.09));
      dome.addColorStop(1, "rgba(0,0,0,0)");
      skyCtx.fillStyle = dome;
      skyCtx.fillRect(0, 0, w, sh);

      // 4 layered flowing liquid ribbons
      for (let i = 0; i < 4; i++) {
        drawRibbon(skyCtx, w, sh, reduced ? 1.2 : sec, curRibbons[i], i, beamX, beamBoost);
      }

      // Interactive vertical optical prism refraction rays fanning from the horizon point
      const raySpread = w * (0.14 + beamBoost * 0.06);
      const rayColors = [curRibbons[0], curBeam, curRibbons[2]];
      for (let r = -1; r <= 1; r++) {
        const topX = prismPx + r * raySpread * (0.9 + Math.sin(sec * 0.55 + r) * 0.12);
        const rayGrad = skyCtx.createLinearGradient(prismPx, sh, topX, 0);
        rayGrad.addColorStop(0, rgba(rayColors[r + 1], 0.28 + beamBoost * 0.18));
        rayGrad.addColorStop(0.5, rgba(rayColors[r + 1], 0.08));
        rayGrad.addColorStop(1, "rgba(0,0,0,0)");
        skyCtx.fillStyle = rayGrad;
        skyCtx.beginPath();
        skyCtx.moveTo(prismPx - 1.5, sh);
        skyCtx.lineTo(prismPx + 1.5, sh);
        skyCtx.lineTo(topX + w * 0.025, 0);
        skyCtx.lineTo(topX - w * 0.025, 0);
        skyCtx.closePath();
        skyCtx.fill();
      }

      // Crisp razor center glass beam line
      const beamLine = skyCtx.createLinearGradient(prismPx, 0, prismPx, sh);
      beamLine.addColorStop(0, "rgba(255,255,255,0)");
      beamLine.addColorStop(0.65, rgba(curBeam, 0.2 + beamBoost * 0.22));
      beamLine.addColorStop(1, rgba([255, 255, 255], 0.65 + beamBoost * 0.25));
      skyCtx.strokeStyle = beamLine;
      skyCtx.lineWidth = 1.4;
      skyCtx.beginPath();
      skyCtx.moveTo(prismPx, 0);
      skyCtx.lineTo(prismPx, sh);
      skyCtx.stroke();
      skyCtx.restore();

      // 2. Compose final scene on main canvas
      ctx.clearRect(0, 0, w, h);

      // Deep velvet obsidian vertical backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, target.bgTop);
      bg.addColorStop(0.64, "#05070E");
      bg.addColorStop(1, "#03040A");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Draw upper aurora sky
      ctx.drawImage(skyCanvas, 0, 0);

      // 3. Draw true inverted dark-glass mirror reflection in the lower 36% with gentle scanline ripples
      const waterH = h - horizonY;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonY, w, waterH);
      ctx.clip();

      const bandCount = 58;
      const bandH = waterH / bandCount;
      for (let b = 0; b < bandCount; b++) {
        const frac = b / bandCount;
        const destY = horizonY + b * bandH;
        const srcY = Math.max(0, Math.floor((1 - frac) * (sh - 2)));
        const srcSliceH = Math.max(2, Math.ceil(sh / bandCount) + 1);
        const shift = reduced
          ? 0
          : Math.sin(sec * 1.7 + frac * 14) * (0.9 + frac * 3.6) +
            Math.sin(sec * 0.85 - frac * 9) * (frac * 1.9);
        const alpha = (0.52 - frac * 0.4) * (0.92 + beamBoost * 0.12);
        ctx.globalAlpha = Math.max(0.05, alpha);
        ctx.drawImage(skyCanvas, 0, srcY, w, srcSliceH, shift, destY, w, bandH + 1.5);
      }
      ctx.globalAlpha = 1;

      // Subtle glossy caustic horizontal sheen lines on water surface
      for (let l = 0; l < 6; l++) {
        const lf = (l + 0.5) / 6;
        const ly = horizonY + lf * lf * waterH * 0.92;
        const lw = w * (0.28 + lf * 0.45);
        const lx = prismPx - lw * 0.5 + (reduced ? 0 : Math.sin(sec * 1.4 + l * 1.8) * 14);
        const lg = ctx.createLinearGradient(lx, ly, lx + lw, ly);
        lg.addColorStop(0, "rgba(255,255,255,0)");
        lg.addColorStop(0.5, rgba(curBeam, (0.2 - lf * 0.12) * (0.85 + beamBoost * 0.35)));
        lg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = lg;
        ctx.fillRect(lx, ly, lw, 1.1 + lf * 0.8);
      }

      // Click-triggered elliptical ripple ring expanding across mirror water
      if (rippleRef.current > 0.03 && !reduced) {
        const rx = (1 - rippleRef.current) * w * 0.46;
        const ry = (1 - rippleRef.current) * waterH * 0.85;
        ctx.strokeStyle = rgba(curBeam, rippleRef.current * 0.55);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(
          rippleOriginRef.current * w,
          horizonY + 8 + ry * 0.18,
          Math.max(8, rx),
          Math.max(2, ry * 0.24),
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      // Smoked obsidian bottom fade for luxurious depth
      const poolFade = ctx.createLinearGradient(0, horizonY, 0, h);
      poolFade.addColorStop(0, "rgba(5,6,10,0.08)");
      poolFade.addColorStop(0.6, "rgba(4,5,10,0.48)");
      poolFade.addColorStop(1, "rgba(3,4,9,0.88)");
      ctx.fillStyle = poolFade;
      ctx.fillRect(0, horizonY, w, waterH);
      ctx.restore();

      // 4. Razor-sharp glowing horizon line + traveling specular pearl
      const hLine = ctx.createLinearGradient(0, horizonY, w, horizonY);
      hLine.addColorStop(0, "rgba(255,255,255,0)");
      hLine.addColorStop(Math.max(0.08, beamX - 0.22), rgba(curRibbons[0], 0.22));
      hLine.addColorStop(beamX, rgba([255, 255, 255], 0.78 + beamBoost * 0.18));
      hLine.addColorStop(Math.min(0.92, beamX + 0.22), rgba(curRibbons[2], 0.22));
      hLine.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = hLine;
      ctx.fillRect(0, horizonY - 0.75, w, 1.5);

      const bead = ctx.createRadialGradient(prismPx, horizonY, 0, prismPx, horizonY, 34);
      bead.addColorStop(0, rgba([255, 255, 255], 0.85));
      bead.addColorStop(0.28, rgba(curBeam, 0.42));
      bead.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bead;
      ctx.beginPath();
      ctx.arc(prismPx, horizonY, 34, 0, Math.PI * 2);
      ctx.fill();

      if (!reduced && inViewRef.current && !document.documentElement.dataset.introOpen) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    const startLoop = () => {
      cancelAnimationFrame(raf);
      if (reduced) {
        renderFrame(performance.now());
        return;
      }
      if (inViewRef.current && !document.documentElement.dataset.introOpen) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              inViewRef.current = Boolean(entry?.isIntersecting);
              if (inViewRef.current) startLoop();
              else cancelAnimationFrame(raf);
            },
            { threshold: 0.05 }
          )
        : null;

    inViewRef.current = typeof IntersectionObserver === "undefined";
    io?.observe(wrap);
    wakeRef.current = startLoop;
    const onIntroChange = () => startLoop();
    window.addEventListener("rtmlab:intro-visibility", onIntroChange);

    renderFrame(performance.now());
    startLoop();

    return () => {
      wakeRef.current = null;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      window.removeEventListener("rtmlab:intro-visibility", onIntroChange);
    };
  }, [reduced]);

  return (
    <section
      aria-label="آینه منشوری موج مایع"
      className="cv-auto relative mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-14"
    >
      <div
        ref={wrapRef}
        onPointerMove={(e) => {
          if (e.pointerType === "touch") return;
          const r = e.currentTarget.getBoundingClientRect();
          pointerRef.current = {
            x: Math.max(0.06, Math.min(0.94, (e.clientX - r.left) / Math.max(1, r.width))),
            y: Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height))),
            active: true,
          };
        }}
        onPointerLeave={() => {
          pointerRef.current.active = false;
        }}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          rippleOriginRef.current = Math.max(
            0.08,
            Math.min(0.92, (e.clientX - r.left) / Math.max(1, r.width))
          );
          soundEngine.playTick(1.08);
          setPaletteIdx((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
        }}
        role="button"
        tabIndex={0}
        aria-label="تغییر طیف آینه منشوری شفق"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            rippleOriginRef.current = 0.5;
            soundEngine.playTick(1.08);
            setPaletteIdx((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
          }
        }}
        className="relative flex h-[280px] w-full cursor-pointer items-center justify-center overflow-hidden rounded-[34px] border border-white/[0.08] bg-[#04060D] shadow-[0_28px_80px_-34px_rgba(0,0,0,0.95)] sm:h-[380px]"
      >
        <canvas ref={canvasRef} aria-hidden className="h-full w-full" />

        {/* Whisper-quiet 3-dot palette selector */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-5 flex items-center justify-center gap-2"
        >
          {AURORA_PALETTES.map((pal, idx) => (
            <span
              key={idx}
              className={cn(
                "h-1.5 rounded-full transition-all duration-500",
                paletteIdx === idx ? pal.dotClass : "w-1.5 bg-white/25"
              )}
            />
          ))}
        </div>
      </div>
    </section>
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
    <PrismAuroraMirrorStage />
    <GrandGatewayFinale onEnterWorkspace={onEnterWorkspace} />
  </>
);
