import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  SPRING_SAMPLE_RATE,
  evaluateAnalyticalSpring,
  evaluateCubicBezier,
  simulateBezier,
  type SpringAnalysis,
  type SpringParams,
} from "../lib/spring";
import { faNum } from "../lib/format";

export interface SpringImpulseMonitorProps {
  mode: "spring" | "tween";
  params: SpringParams;
  durationS: number;
  bezier: [number, number, number, number];
  analysis: SpringAnalysis;
  replayKey: number;
}

const OSC_W = 360;
const OSC_H = 114;
const PAD_X = 14;
const PAD_TOP = 16;
const PAD_BOTTOM = 18;
const MAX_T = 3;

function interpolateSample(samples: number[], tSec: number): number {
  if (samples.length === 0) return 0;
  const idxFloat = Math.max(0, Math.min(samples.length - 1, tSec * SPRING_SAMPLE_RATE));
  const lo = Math.floor(idxFloat);
  const hi = Math.min(samples.length - 1, lo + 1);
  const frac = idxFloat - lo;
  return samples[lo] + (samples[hi] - samples[lo]) * frac;
}

export const SpringImpulseMonitor: React.FC<SpringImpulseMonitorProps> = ({
  mode,
  params,
  durationS,
  bezier,
  analysis,
  replayKey,
}) => {
  const prefersReduced = useReducedMotion() === true;
  const uid = useId().replace(/:/g, "");

  const activeAnalysis = useMemo(
    () => (mode === "tween" ? simulateBezier(bezier, durationS, MAX_T) : analysis),
    [mode, bezier, durationS, analysis]
  );

  const [beadTime, setBeadTime] = useState<number>(() =>
    prefersReduced ? Math.min(MAX_T, activeAnalysis.settleTime) : 0
  );
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (prefersReduced) {
      setBeadTime(Math.min(MAX_T, activeAnalysis.settleTime));
      return;
    }

    const animWindow = Math.min(MAX_T, Math.max(0.45, activeAnalysis.settleTime * 1.1));
    let startTs: number | null = null;
    setBeadTime(0);

    const tick = (now: number) => {
      if (startTs === null) startTs = now;
      const elapsed = (now - startTs) / 1000;
      if (elapsed >= animWindow) {
        setBeadTime(animWindow);
        rafRef.current = null;
        return;
      }
      setBeadTime(elapsed);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [
    prefersReduced,
    replayKey,
    mode,
    params.stiffness,
    params.damping,
    params.mass,
    durationS,
    bezier,
    activeAnalysis.settleTime,
  ]);

  const geometry = useMemo(() => {
    const s = activeAnalysis.samples;
    const minVal = Math.min(0, ...s);
    const maxVal = Math.max(1.08, ...s);
    const range = maxVal - minVal || 1;
    const plotW = OSC_W - PAD_X * 2;
    const plotH = OSC_H - PAD_TOP - PAD_BOTTOM;

    const toX = (tSec: number) => PAD_X + (Math.min(MAX_T, Math.max(0, tSec)) / MAX_T) * plotW;
    const toY = (val: number) => PAD_TOP + plotH - ((val - minVal) / range) * plotH;

    const pts = s.map((v, i) => {
      const tSec = i / SPRING_SAMPLE_RATE;
      return { x: toX(tSec), y: toY(v) };
    });

    const linePath = pts
      .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(2)},${p.y.toFixed(2)}`)
      .join(" ");

    const zeroY = toY(0);
    const targetY = toY(1);
    const areaPath =
      pts.length > 1
        ? `${linePath} L${pts[pts.length - 1].x.toFixed(2)},${zeroY.toFixed(2)} L${pts[0].x.toFixed(2)},${zeroY.toFixed(2)} Z`
        : "";

    const settleX = toX(Math.min(MAX_T, activeAnalysis.settleTime));

    return { linePath, areaPath, zeroY, targetY, settleX, toX, toY };
  }, [activeAnalysis]);

  const beadValue = useMemo(() => {
    if (mode === "tween") {
      const safeDur = Math.max(0.05, durationS);
      return beadTime >= safeDur ? 1 : evaluateCubicBezier(bezier, beadTime / safeDur);
    }
    if (beadTime <= 0) return 0;
    const exact = evaluateAnalyticalSpring(params, beadTime);
    return Number.isFinite(exact) ? exact : interpolateSample(activeAnalysis.samples, beadTime);
  }, [mode, bezier, durationS, params, beadTime, activeAnalysis.samples]);

  const beadX = geometry.toX(beadTime);
  const beadY = geometry.toY(beadValue);

  return (
    <section
      aria-label="مانیتور اسیلوسکوپ پاسخ فنر"
      className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#090B12]/92 shadow-[0_18px_44px_-24px_rgba(0,0,0,0.9)] backdrop-blur-md"
    >
      <header className="flex items-center justify-between gap-2 border-b border-white/[0.06] bg-white/[0.015] px-3.5 py-2">
        <h3 className="truncate text-[12px] font-bold text-zinc-100">
          {mode === "tween" ? "اسیلوسکوپ منحنی بیزی" : "اسیلوسکوپ پاسخ فنر"}
        </h3>
      </header>

      {/* Compact Inline Telemetry Pill Badges */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.05] px-2.5 py-2">
        <div className="inline-flex flex-1 items-center justify-between gap-1.5 whitespace-nowrap rounded-lg border border-cyan-400/20 bg-cyan-400/[0.06] px-2 py-1">
          <span className="text-[9.5px] font-medium text-cyan-200/80">نسبت میرایی</span>
          <span className="font-numeric text-[11px] font-bold text-cyan-300" dir="ltr">
            {mode === "tween" ? "—" : faNum(activeAnalysis.dampingRatio.toFixed(2))}
          </span>
        </div>
        <div className="inline-flex flex-1 items-center justify-between gap-1.5 whitespace-nowrap rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-2 py-1">
          <span className="text-[9.5px] font-medium text-amber-200/80">پرش اضافه</span>
          <span className="font-numeric text-[11px] font-bold text-amber-300" dir="ltr">
            {faNum(activeAnalysis.overshoot.toFixed(1))}%
          </span>
        </div>
        <div className="inline-flex flex-1 items-center justify-between gap-1.5 whitespace-nowrap rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] px-2 py-1">
          <span className="text-[9.5px] font-medium text-emerald-200/80">زمان تثبیت</span>
          <span className="font-numeric text-[11px] font-bold text-emerald-300" dir="ltr">
            {faNum(activeAnalysis.settleTimeMs)} ms
          </span>
        </div>
      </div>

      {/* Oscilloscope SVG Viewport */}
      <div className="relative bg-[#06080D] px-2 py-2" dir="ltr">
        <svg
          viewBox={`0 0 ${OSC_W} ${OSC_H}`}
          shapeRendering="geometricPrecision"
          className="h-[112px] w-full overflow-visible"
          role="img"
          aria-label={`نمودار نوسان فنر با زمان تثبیت ${activeAnalysis.settleTimeMs} میلی‌ثانیه`}
        >
          <defs>
            <linearGradient id={`osc-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#52A69F" stopOpacity="0.28" />
              <stop offset="70%" stopColor="#9D8BBF" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#52A69F" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`osc-stroke-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="45%" stopColor="#52A69F" />
              <stop offset="100%" stopColor="#9D8BBF" />
            </linearGradient>
          </defs>

          {/* Vertical 0s..3s time grid */}
          {[0, 1, 2, 3].map((sec) => {
            const gx = geometry.toX(sec);
            return (
              <g key={sec}>
                <line
                  x1={gx}
                  y1={PAD_TOP - 4}
                  x2={gx}
                  y2={OSC_H - PAD_BOTTOM + 3}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
                <text
                  x={gx}
                  y={OSC_H - 4}
                  textAnchor="middle"
                  fill="rgba(161,161,170,0.65)"
                  fontSize="8.5"
                  className="font-numeric"
                >
                  {faNum(sec)}s
                </text>
              </g>
            );
          })}

          {/* Zero baseline */}
          <line
            x1={PAD_X}
            y1={geometry.zeroY}
            x2={OSC_W - PAD_X}
            y2={geometry.zeroY}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />

          {/* Target 1.0 reference line */}
          <line
            x1={PAD_X}
            y1={geometry.targetY}
            x2={OSC_W - PAD_X}
            y2={geometry.targetY}
            stroke="rgba(95,168,130,0.45)"
            strokeDasharray="4 3"
            strokeWidth="1"
          />
          <text
            x={OSC_W - PAD_X - 2}
            y={geometry.targetY - 4}
            textAnchor="end"
            fill="rgba(110,231,183,0.75)"
            fontSize="8.5"
            className="font-numeric"
          >
            {faNum("1.0")}
          </text>

          {/* Settle-time vertical marker */}
          <line
            x1={geometry.settleX}
            y1={PAD_TOP}
            x2={geometry.settleX}
            y2={geometry.zeroY}
            stroke="rgba(212,175,99,0.42)"
            strokeDasharray="2.5 2.5"
            strokeWidth="1"
          />

          {/* Glowing gradient fill */}
          {geometry.areaPath && <path d={geometry.areaPath} fill={`url(#osc-fill-${uid})`} />}

          {/* Ambient soft halo stroke + crisp primary curve */}
          <path
            d={geometry.linePath}
            fill="none"
            stroke="#52A69F"
            strokeOpacity="0.2"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={geometry.linePath}
            fill="none"
            stroke={`url(#osc-stroke-${uid})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Live animated glowing bead */}
          <g transform={`translate(${beadX.toFixed(2)}, ${beadY.toFixed(2)})`}>
            <circle r="10" fill="rgba(82,166,159,0.14)" />
            <circle r="6.5" fill="rgba(82,166,159,0.28)" />
            <circle r="3.8" fill="#FFFBEB" stroke="#52A69F" strokeWidth="1.6" />
          </g>
        </svg>
      </div>
    </section>
  );
};

export interface TrajectoryWireframeMonitorProps {
  distance: number;
  liftY: number;
  scale: number;
  blurPx: number;
  rotateY: number;
  rotateX: number;
  delayS: number;
}

const WIRE_W = 320;
const WIRE_H = 128;
const CX = WIRE_W / 2;
const CY = WIRE_H / 2 + 4;

export const TrajectoryWireframeMonitor: React.FC<TrajectoryWireframeMonitorProps> = ({
  distance,
  liftY,
  scale,
  blurPx,
  rotateY,
  rotateX,
  delayS,
}) => {
  const uid = useId().replace(/:/g, "");

  // Map RTL entry distance (0..320px) onto right half (+X) of coordinate plane
  const offsetX = Math.min(124, (distance / 320) * 116);
  const offsetY = Math.max(-44, Math.min(44, (liftY / 120) * 40));
  const startX = CX + offsetX;
  const startY = CY + offsetY;

  // Quadratic arc control point giving crisp parabolic lift into (0, 0)
  const ctrlX = CX + offsetX * 0.52;
  const ctrlY = Math.min(startY, CY) - Math.max(12, Math.abs(offsetX) * 0.18);

  const safeScale = Math.max(0.5, Math.min(1.35, scale));
  const haloSpread = Math.round(blurPx * 0.85);

  return (
    <section
      aria-label="مانیتور سه‌بعدی مسیر پرتاب و نمای سیمی"
      className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#090B12]/92 shadow-[0_18px_44px_-24px_rgba(0,0,0,0.9)] backdrop-blur-md"
    >
      <header className="flex items-center justify-between gap-2 border-b border-white/[0.06] bg-white/[0.015] px-3.5 py-2">
        <h3 className="truncate text-[12px] font-bold text-zinc-100">
          شبیه‌ساز هندسی کمان و سیمی 3D
        </h3>
      </header>

      {/* Coordinate Plane + Trajectory Arc + Live 3D CSS Wireframe Card */}
      <div
        className="relative flex h-[138px] items-center justify-center overflow-hidden bg-[#06080D]"
        dir="ltr"
      >
        {/* Subtle isometric grid backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
            backgroundPosition: "center center",
          }}
        />

        {/* SVG Trajectory Arc & (0,0) Coordinate Crosshairs */}
        <svg
          viewBox={`0 0 ${WIRE_W} ${WIRE_H}`}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <marker
              id={`traj-arrow-${uid}`}
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto"
            >
              <path d="M 1 1 L 9 5 L 1 9 z" fill="#52A69F" />
            </marker>
          </defs>

          {/* Center (0,0) axes */}
          <line
            x1="12"
            y1={CY}
            x2={WIRE_W - 12}
            y2={CY}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />
          <line
            x1={CX}
            y1="10"
            x2={CX}
            y2={WIRE_H - 10}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />

          {/* Origin marker */}
          <circle cx={CX} cy={CY} r="3" fill="rgba(255,255,255,0.4)" />

          {/* Dashed trajectory arc from RTL entry point to origin */}
          {(distance > 2 || Math.abs(liftY) > 2) && (
            <>
              <path
                d={`M ${startX.toFixed(1)},${startY.toFixed(1)} Q ${ctrlX.toFixed(1)},${ctrlY.toFixed(1)} ${CX.toFixed(1)},${CY.toFixed(1)}`}
                fill="none"
                stroke="#52A69F"
                strokeWidth="1.8"
                strokeDasharray="4 3"
                markerEnd={`url(#traj-arrow-${uid})`}
              />
              <circle
                cx={startX}
                cy={startY}
                r="4.5"
                fill="#D4AF63"
                stroke="#06080D"
                strokeWidth="1.5"
              />
            </>
          )}
        </svg>

        {/* Live 3D CSS Wireframe Card reacting instantaneously to bottom-right knobs */}
        <div
          aria-hidden="true"
          className="relative z-10 flex h-[68px] w-[108px] items-center justify-center rounded-xl border border-cyan-400/75 bg-cyan-400/[0.08] transition-transform duration-100 ease-out"
          style={{
            transform: `perspective(500px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${safeScale})`,
            boxShadow:
              haloSpread > 0
                ? `0 0 ${haloSpread}px ${Math.max(2, Math.round(haloSpread * 0.45))}px rgba(82,166,159, 0.38), inset 0 0 ${Math.round(haloSpread * 0.5)}px rgba(212,175,99, 0.22)`
                : "0 0 18px -6px rgba(82,166,159, 0.3)",
          }}
        >
          <svg viewBox="0 0 108 68" className="absolute inset-0 h-full w-full opacity-65">
            <line x1="0" y1="0" x2="108" y2="68" stroke="rgba(82,166,159,0.45)" strokeWidth="0.9" />
            <line x1="108" y1="0" x2="0" y2="68" stroke="rgba(82,166,159,0.45)" strokeWidth="0.9" />
            <rect
              x="16"
              y="12"
              width="76"
              height="44"
              rx="6"
              fill="none"
              stroke="rgba(212,175,99,0.55)"
              strokeDasharray="3 2"
              strokeWidth="0.9"
            />
            <circle cx="54" cy="34" r="3.5" fill="#D4AF63" />
          </svg>
        </div>
      </div>

      {/* Compact Inline Telemetry Pill Badges */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.05] px-2.5 py-2">
        <div className="inline-flex flex-1 items-center justify-between gap-1 whitespace-nowrap rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-2 py-1">
          <span className="text-[9px] font-medium text-rose-200/80">X/Y</span>
          <span className="font-numeric text-[10px] font-bold text-rose-300" dir="ltr">
            {faNum(Math.round(rotateX))}°/{faNum(Math.round(rotateY))}°
          </span>
        </div>
        <div className="inline-flex flex-1 items-center justify-between gap-1 whitespace-nowrap rounded-lg border border-violet-400/20 bg-violet-400/[0.06] px-2 py-1">
          <span className="text-[9px] font-medium text-violet-200/80">مقیاس</span>
          <span className="font-numeric text-[10px] font-bold text-violet-300" dir="ltr">
            ×{faNum(safeScale.toFixed(2))}
          </span>
        </div>
        <div className="inline-flex flex-1 items-center justify-between gap-1 whitespace-nowrap rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-2 py-1">
          <span className="text-[9px] font-medium text-amber-200/80">Blur</span>
          <span className="font-numeric text-[10px] font-bold text-amber-300" dir="ltr">
            {faNum(Math.round(blurPx))}px
          </span>
        </div>
        <div className="inline-flex flex-1 items-center justify-between gap-1 whitespace-nowrap rounded-lg border border-cyan-400/20 bg-cyan-400/[0.06] px-2 py-1">
          <span className="text-[9px] font-medium text-cyan-200/80">تأخیر</span>
          <span className="font-numeric text-[10px] font-bold text-cyan-300" dir="ltr">
            {faNum(delayS.toFixed(2))}s
          </span>
        </div>
      </div>
    </section>
  );
};
