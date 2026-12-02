import React, { useId, useRef, useState } from "react";
import { cn } from "./kit";

export interface RotaryKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  unit?: string;
  format?: (v: number) => string;
  accent?: string;
  onChange: (v: number) => void;
  size?: "sm" | "md";
  className?: string;
}

const START_DEG = 135;
const SWEEP_DEG = 270;
const END_DEG = START_DEG + SWEEP_DEG;

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polar(cx, cy, r, startDeg);
  const end = polar(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg <= 180 ? 0 : 1;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function snapValue(raw: number, min: number, max: number, step: number) {
  const clamped = Math.min(max, Math.max(min, raw));
  const stepped = Math.round((clamped - min) / step) * step + min;
  const decimals = step < 1 ? Math.max(1, Math.min(4, Math.ceil(-Math.log10(step)))) : 0;
  return Number(Math.min(max, Math.max(min, stepped)).toFixed(decimals));
}

const TICKS = Array.from({ length: 11 }, (_, i) => START_DEG + (i / 10) * SWEEP_DEG);
const TRACK_PATH = describeArc(32, 32, 24.5, START_DEG, END_DEG);

/** Calibrated DAW-style 270° rotary knob with vertical pointer-capture drag, keyboard input, and inner numeric readout. */
export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue,
  unit,
  format,
  accent = "var(--accent)",
  onChange,
  size = "md",
  className,
}) => {
  const id = useId();
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startY: number; startVal: number } | null>(null);

  const safeSpan = Math.max(1e-6, max - min);
  const ratio = Math.min(1, Math.max(0, (value - min) / safeSpan));
  const currentDeg = START_DEG + ratio * SWEEP_DEG;
  const indicator = polar(32, 32, 16.5, currentDeg);
  const arcTip = polar(32, 32, 24.5, currentDeg);

  const displayText = format
    ? format(value)
    : Number.isInteger(step)
      ? Math.round(value).toLocaleString("fa-IR")
      : value.toLocaleString("fa-IR", {
          minimumFractionDigits: step < 0.1 ? 2 : 1,
          maximumFractionDigits: step < 0.1 ? 2 : 1,
        });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { startY: e.clientY, startVal: value };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const active = dragRef.current;
    if (!active) return;
    const dy = active.startY - e.clientY;
    const sensitivity = e.shiftKey ? 340 : 140;
    const next = snapValue(active.startVal + (dy / sensitivity) * safeSpan, min, max, step);
    if (next !== value) onChange(next);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    }
  };

  const handleDoubleClick = () => {
    if (defaultValue !== undefined) {
      onChange(snapValue(defaultValue, min, max, step));
    }
  };

  const dialSize = size === "sm" ? "h-[58px] w-[58px]" : "h-[68px] w-[68px]";

  return (
    <div
      className={cn(
        "group relative flex flex-col items-center gap-1.5 select-none rounded-2xl border border-white/[0.06] bg-white/[0.015] px-2 py-2.5 transition-colors hover:border-white/[0.14] hover:bg-white/[0.03]",
        dragging && "border-white/25 bg-white/[0.05]",
        className
      )}
    >
      <label
        htmlFor={id}
        className="w-full truncate text-center text-[11px] font-semibold leading-tight text-zinc-300 group-hover:text-zinc-100"
      >
        {label}
      </label>

      <div
        role="presentation"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={handleDoubleClick}
        title="برای تنظیم به بالا یا پایین بکشید · دوکلیک برای بازنشانی"
        className={cn(
          "relative flex cursor-ns-resize touch-none items-center justify-center rounded-full focus-within:ring-2 focus-within:ring-white/30",
          dialSize
        )}
      >
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          aria-valuetext={unit ? `${displayText} ${unit}` : displayText}
          onChange={(e) => onChange(Number(e.target.value))}
          className="sr-only"
        />

        <svg viewBox="0 0 64 64" className="h-full w-full overflow-visible" aria-hidden="true">
          {/* Outer calibrated hardware ticks */}
          {TICKS.map((deg, idx) => {
            const p1 = polar(32, 32, 28.2, deg);
            const p2 = polar(32, 32, idx % 5 === 0 ? 30.8 : 29.8, deg);
            const active = deg <= currentDeg + 0.5;
            return (
              <line
                key={deg}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={active ? accent : "rgba(255,255,255,0.16)"}
                strokeWidth={idx % 5 === 0 ? 1.4 : 1}
                strokeLinecap="round"
                opacity={active ? 0.9 : 0.65}
              />
            );
          })}

          {/* Track arc */}
          <path
            d={TRACK_PATH}
            fill="none"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="3.6"
            strokeLinecap="round"
          />

          {/* Active illuminated value arc */}
          <path
            d={TRACK_PATH}
            pathLength={1}
            fill="none"
            stroke={accent}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(0.002, ratio)} 1`}
            style={{
              opacity: ratio <= 0.002 ? 0.15 : 1,
              filter: dragging
                ? `drop-shadow(0 0 6px ${accent})`
                : `drop-shadow(0 0 3px ${accent}80)`,
              transition: dragging ? "none" : "stroke-dasharray 160ms cubic-bezier(0.22,1,0.36,1)",
            }}
          />

          {/* Inner brushed metallic cap */}
          <circle
            cx="32"
            cy="32"
            r="19.5"
            fill="rgba(12,13,18,0.95)"
            stroke={dragging ? accent : "rgba(255,255,255,0.1)"}
            strokeWidth={dragging ? "1.3" : "1"}
          />
          <circle
            cx="32"
            cy="32"
            r="17.8"
            fill="none"
            stroke="rgba(255,255,255,0.04)"
            strokeWidth="0.75"
          />

          {/* Pointer notch dot on inner bezel + arc head pip */}
          <circle cx={indicator.x} cy={indicator.y} r="1.7" fill={accent} opacity="0.85" />
          {ratio > 0.01 && (
            <circle
              cx={arcTip.x}
              cy={arcTip.y}
              r="2.2"
              fill="#fff"
              opacity={dragging ? 0.95 : 0.7}
            />
          )}
        </svg>

        {/* Centered numeric readout inside the dial */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span
            dir="ltr"
            className={cn(
              "font-numeric font-bold text-white transition-transform",
              size === "sm" ? "text-[11px]" : "text-[12px]",
              dragging && "scale-105"
            )}
          >
            {displayText}
          </span>
          {unit && <span className="mt-0.5 text-[8.5px] font-medium text-zinc-400">{unit}</span>}
        </div>
      </div>
    </div>
  );
};
