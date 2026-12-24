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

function snapValue(raw: number, min: number, max: number, step: number) {
  const clamped = Math.min(max, Math.max(min, raw));
  const stepped = Math.round((clamped - min) / step) * step + min;
  const decimals = step < 1 ? Math.max(1, Math.min(4, Math.ceil(-Math.log10(step)))) : 0;
  return Number(Math.min(max, Math.max(min, stepped)).toFixed(decimals));
}

/**
 * Tactile Glass Liquid Vessel Control — replaces rotary dials with a cylindrical
 * glass vessel whose illuminated liquid level rises and falls smoothly via
 * vertical pointer drag, mouse wheel, touch, or keyboard.
 */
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
  const [sloshDir, setSloshDir] = useState(0);
  const dragRef = useRef<{ startY: number; startVal: number; lastY: number } | null>(null);

  const safeSpan = Math.max(1e-6, max - min);
  const ratio = Math.min(1, Math.max(0, (value - min) / safeSpan));
  const fillPct = Math.max(4, ratio * 100);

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
    dragRef.current = { startY: e.clientY, startVal: value, lastY: e.clientY };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const active = dragRef.current;
    if (!active) return;
    const dy = active.startY - e.clientY;
    const delta = active.lastY - e.clientY;
    active.lastY = e.clientY;
    setSloshDir(Math.max(-6, Math.min(6, delta * 0.45)));
    const sensitivity = e.shiftKey ? 320 : 130;
    const next = snapValue(active.startVal + (dy / sensitivity) * safeSpan, min, max, step);
    if (next !== value) onChange(next);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    setSloshDir(0);
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const dir = e.deltaY < 0 ? 1 : -1;
    const mult = e.shiftKey ? 1 : Math.max(1, Math.round(safeSpan / step / 28));
    const next = snapValue(value + dir * step * mult, min, max, step);
    if (next !== value) {
      e.preventDefault();
      onChange(next);
    }
  };

  const handleDoubleClick = () => {
    if (defaultValue !== undefined) {
      onChange(snapValue(defaultValue, min, max, step));
    }
  };

  const vesselHeight = size === "sm" ? "h-[64px] w-[52px]" : "h-[74px] w-[58px]";

  return (
    <div
      className={cn(
        "group relative flex flex-col items-center gap-1.5 select-none rounded-2xl border border-white/[0.07] bg-white/[0.015] px-2 py-2.5 transition-colors hover:border-white/[0.16] hover:bg-white/[0.03]",
        dragging && "border-white/25 bg-white/[0.05]",
        className
      )}
    >
      <label
        htmlFor={id}
        className="w-full truncate text-center text-[10.5px] font-semibold leading-tight text-zinc-300 group-hover:text-zinc-100"
      >
        {label}
      </label>

      <div
        role="presentation"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
        title="برای تنظیم روی ظرف بکشید یا اسکرول کنید · دوکلیک برای بازنشانی"
        className={cn(
          "relative flex cursor-ns-resize touch-none items-end justify-center overflow-hidden rounded-b-[16px] rounded-t-[10px] border border-white/[0.16] bg-gradient-to-b from-[#0E1119]/90 to-[#06070B]/95 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65),0_6px_16px_-8px_rgba(0,0,0,0.85)] focus-within:ring-2 focus-within:ring-white/30",
          vesselHeight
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

        {/* Dynamic Illuminated Liquid Body */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 transition-[height] duration-150 ease-out"
          style={{
            height: `${fillPct}%`,
            background: `linear-gradient(180deg, color-mix(in srgb, ${accent} 88%, transparent) 0%, color-mix(in srgb, ${accent} 48%, transparent) 58%, color-mix(in srgb, ${accent} 22%, transparent) 100%)`,
            boxShadow: dragging
              ? `0 0 18px color-mix(in srgb, ${accent} 42%, transparent)`
              : `0 0 10px color-mix(in srgb, ${accent} 22%, transparent)`,
            transition: dragging ? "none" : "height 180ms cubic-bezier(0.22,1,0.36,1)",
          }}
        >
          {/* Curved Liquid Meniscus Wave Cap */}
          <svg
            viewBox="0 0 60 12"
            preserveAspectRatio="none"
            className="absolute -top-[6px] inset-x-0 h-[8px] w-full overflow-visible"
            aria-hidden="true"
          >
            <path
              d={`M0,6 Q15,${(6 - sloshDir).toFixed(1)} 30,6 T60,6 L60,12 L0,12 Z`}
              fill={accent}
              fillOpacity="0.9"
            />
            <path
              d={`M0,6 Q15,${(6 - sloshDir).toFixed(1)} 30,6 T60,6`}
              fill="none"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="1.2"
            />
          </svg>
        </div>

        {/* Glass Specular Reflection Highlight (Left Edge) */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-1.5 start-1 w-[4px] rounded-full bg-gradient-to-b from-white/30 via-white/10 to-white/5"
        />

        {/* Subtle Measurement Ticks on Right Edge */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-2 end-1 flex flex-col justify-between opacity-35"
        >
          <span className="h-px w-2 bg-white/70" />
          <span className="h-px w-1.5 bg-white/60" />
          <span className="h-px w-2 bg-white/70" />
          <span className="h-px w-1.5 bg-white/60" />
        </div>

        {/* Crisp Centered Value Readout */}
        <div className="pointer-events-none relative z-10 flex h-full w-full flex-col items-center justify-center leading-none">
          <span
            dir="ltr"
            className={cn(
              "font-numeric whitespace-nowrap rounded-md bg-black/50 px-1.5 py-0.5 font-bold text-white backdrop-blur-[2px] transition-transform",
              size === "sm" ? "text-[10px]" : "text-[11px]",
              dragging && "scale-105"
            )}
          >
            {displayText}
          </span>
          {unit && (
            <span className="mt-0.5 text-[8px] font-medium text-zinc-200/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {unit}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
