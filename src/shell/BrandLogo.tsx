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
 * Refined Nastaliq calligraphic «م» monogram with delicate tapered stroke
 * and subtle orbital shimmer — clean and non-clunky at every scale.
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
      viewBox="0 0 64 64"
      fill="none"
      className={cn(
        "relative z-10 overflow-visible",
        bare
          ? size === "lg"
            ? "h-32 w-32 sm:h-36 sm:w-36 drop-shadow-[0_0_24px_rgba(var(--accent-glow),0.45)]"
            : size === "md"
              ? "h-10 w-10"
              : "h-8 w-8"
          : size === "lg"
            ? "h-[78%] w-[78%]"
            : "h-[72%] w-[72%]",
        bare && className
      )}
    >
      {/* Delicate hairline calligraphic orbit */}
      <motion.circle
        cx="32"
        cy="32"
        r="26"
        stroke="url(#brand-orbit-grad)"
        strokeWidth="0.9"
        strokeDasharray="3 6"
        style={{ originX: "32px", originY: "32px" }}
        animate={
          reduced ? undefined : active ? { rotate: 60, opacity: 0.9 } : { rotate: 0, opacity: 0.4 }
        }
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Flowing Nastaliq «م» (Meem) — delicate loop + sweeping calligraphic descender tail */}
      <motion.path
        d="M27.5 23.5C23.5 20.5 29.5 15.8 34.8 18.2C39.2 20.2 38.6 26.8 33.4 28.6C28.8 30.2 22.8 28.4 21.4 33.2C20.2 37.4 20.6 43.2 21.2 48.2"
        stroke="url(#brand-logo-grad)"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={false}
        animate={reduced ? undefined : { pathLength: active ? [0.6, 1] : 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Fine calligraphic ink accent stroke inside the Meem crown */}
      <motion.path
        d="M36.5 16.5C39.5 14.8 42.8 15.6 44.2 18.2"
        stroke="var(--accent)"
        strokeOpacity={active ? 0.95 : 0.65}
        strokeWidth="1.6"
        strokeLinecap="round"
        initial={false}
        animate={reduced ? undefined : { scale: active ? 1.08 : 1 }}
        style={{ originX: "40px", originY: "17px" }}
        transition={{ type: "spring", stiffness: 320, damping: 22 }}
      />

      {/* Subtle Diamond Nuqta */}
      <motion.rect
        x="30.2"
        y="22.1"
        width="3.2"
        height="3.2"
        rx="0.6"
        transform="rotate(45 31.8 23.7)"
        fill="var(--accent)"
        initial={false}
        animate={reduced ? undefined : { scale: active ? 1.3 : 1 }}
        style={{ originX: "31.8px", originY: "23.7px" }}
        transition={{ type: "spring", stiffness: 380, damping: 22 }}
      />

      <defs>
        <linearGradient
          id="brand-logo-grad"
          x1="20"
          y1="16"
          x2="38"
          y2="49"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="52%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="#6E9BB5" />
        </linearGradient>
        <linearGradient
          id="brand-orbit-grad"
          x1="6"
          y1="6"
          x2="58"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="#6E9BB5" />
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
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-white/[0.12] bg-gradient-to-b from-[#141824] via-[#0B0E17] to-[#06070C]",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_24px_-10px_rgba(var(--accent-glow),0.45)]",
        SIZE_MAP[size],
        className
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-75"
        style={{
          background:
            "radial-gradient(circle at 50% 25%, rgba(var(--accent-glow),0.22), transparent 72%)",
        }}
      />
      {svgMark}
    </span>
  );
};
