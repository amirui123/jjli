import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "../ui/kit";

interface BrandLogoProps {
  /** Pixel box size (`sm` = sidebar 36px, `md` = 44px, `lg` = sticky theater 116px). */
  size?: "sm" | "md" | "lg";
  /** Controlled hover/active trigger, or self-managed hover when omitted. */
  active?: boolean;
  /** Render pure SVG monogram without enclosing dark card/border. */
  bare?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: "h-9 w-9 rounded-xl",
  md: "h-11 w-11 rounded-2xl",
  lg: "h-28 w-28 sm:h-32 sm:w-32 rounded-[28px]",
} as const;

/**
 * Bespoke geometric-calligraphic platform monogram: an 8-fold Persian Girih
 * aperture framing a stylized «م» arc with kinetic luminous path-draw strokes.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = "sm",
  active = false,
  bare = false,
  className,
}) => {
  const reduced = useReducedMotion();

  const svgMark = (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={cn(
        "relative z-10 overflow-visible",
        bare
          ? size === "lg"
            ? "h-28 w-28 sm:h-32 sm:w-32 drop-shadow-[0_0_26px_rgba(var(--accent-glow),0.55)]"
            : size === "md"
              ? "h-10 w-10"
              : "h-8 w-8"
          : size === "lg"
            ? "h-[76%] w-[76%]"
            : "h-[74%] w-[74%]",
        bare && className
      )}
    >
      {/* Outer rotating 8-fold Girih diamond frame */}
      <motion.g
        style={{ originX: "24px", originY: "24px" }}
        animate={
          reduced ? undefined : active ? { rotate: 45, scale: 1.04 } : { rotate: 0, scale: 1 }
        }
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
      >
        <rect
          x="9.5"
          y="9.5"
          width="29"
          height="29"
          rx="6"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.25"
        />
        <rect
          x="9.5"
          y="9.5"
          width="29"
          height="29"
          rx="6"
          transform="rotate(45 24 24)"
          stroke="var(--accent)"
          strokeOpacity={active ? "0.95" : "0.6"}
          strokeWidth="1.25"
        />
      </motion.g>

      {/* Stylized Calligraphic «م» (Meem) Arc + Tail */}
      <motion.path
        d="M17.5 23.5C17.5 18.8 21.3 15.8 25.8 16.4C29.6 16.9 31.8 20.1 30.8 23.8C29.8 27.3 25.5 28.4 21.8 26.8C19.6 25.8 18.2 27.4 18.2 30.8V35.2"
        stroke="url(#brand-logo-grad)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={false}
        animate={reduced ? undefined : { pathLength: active ? [0.65, 1] : 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Luminous Nuqta Focal Point */}
      <motion.circle
        cx="24.4"
        cy="21.4"
        r="2.1"
        fill="var(--accent)"
        initial={false}
        animate={reduced ? undefined : { scale: active ? 1.35 : 1 }}
        style={{ originX: "24.4px", originY: "21.4px" }}
        transition={{ type: "spring", stiffness: 420, damping: 20 }}
      />

      <defs>
        <linearGradient
          id="brand-logo-grad"
          x1="17"
          y1="15"
          x2="32"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
    </svg>
  );

  if (bare) {
    return (
      <span aria-hidden className="relative inline-flex shrink-0 items-center justify-center">
        {svgMark}
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-white/[0.14] bg-gradient-to-b from-[#161B28] via-[#0B0E17] to-[#06070C]",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_10px_28px_-10px_rgba(var(--accent-glow),0.55)]",
        SIZE_MAP[size],
        className
      )}
    >
      {/* Subtle internal radial glow */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            "radial-gradient(circle at 50% 25%, rgba(var(--accent-glow),0.26), transparent 72%)",
        }}
      />
      {svgMark}
    </span>
  );
};
