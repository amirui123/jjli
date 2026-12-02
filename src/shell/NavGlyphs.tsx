import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { RouteId } from "../lib/router";

interface NavGlyphProps {
  routeId: RouteId;
  hovered: boolean;
  active: boolean;
  accent: string;
}

const GLYPH_SPRING = {
  type: "spring" as const,
  stiffness: 380,
  damping: 22,
  mass: 0.65,
};

/**
 * 9 bespoke vector SVG navigation marks — one crafted mark per route, each
 * with its own signature domain hover/active micro-animation running on GPU
 * transforms and SVG `pathLength` primitives.
 */
export const NavGlyph: React.FC<NavGlyphProps> = ({ routeId, hovered, active, accent }) => {
  const reduced = useReducedMotion();
  const animateHover = hovered && !reduced;
  const strokeMain = active ? accent : hovered ? "#F8FAFC" : "#94A3B8";
  const strokeAccent = active || hovered ? accent : "#64748B";

  switch (routeId) {
    /* 1. خانه — Persian 8-fold aperture star inside minimal portal frame */
    case "home":
      return (
        <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 overflow-visible" aria-hidden>
          <motion.rect
            x="3"
            y="3"
            width="14"
            height="14"
            rx="4"
            stroke={strokeMain}
            strokeWidth="1.4"
            animate={{ scale: animateHover ? 1.07 : 1 }}
            style={{ originX: "10px", originY: "10px" }}
            transition={GLYPH_SPRING}
          />
          <motion.path
            d="M10 5.2L11.4 8.6L14.8 10L11.4 11.4L10 14.8L8.6 11.4L5.2 10L8.6 8.6Z"
            stroke={strokeAccent}
            strokeWidth="1.35"
            strokeLinejoin="round"
            fill={active ? `${accent}26` : "transparent"}
            animate={{ rotate: animateHover ? 45 : 0, scale: animateHover ? 1.1 : 1 }}
            style={{ originX: "10px", originY: "10px" }}
            transition={GLYPH_SPRING}
          />
          <motion.circle
            cx="10"
            cy="10"
            r="1.15"
            fill={strokeAccent}
            animate={{ scale: animateHover || active ? 1.25 : 1 }}
            style={{ originX: "10px", originY: "10px" }}
            transition={GLYPH_SPRING}
          />
        </svg>
      );

    /* 2. داشبورد — Asymmetric 4-cell Bento matrix that stagger-pops cleanly */
    case "dashboard":
      return (
        <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 overflow-visible" aria-hidden>
          <motion.rect
            x="11"
            y="3"
            width="6"
            height="8.5"
            rx="1.6"
            stroke={strokeAccent}
            strokeWidth="1.4"
            fill={active ? `${accent}24` : "transparent"}
            animate={{ y: animateHover ? -1.4 : 0 }}
            transition={{ ...GLYPH_SPRING, delay: 0 }}
          />
          <motion.rect
            x="3"
            y="3"
            width="6"
            height="5"
            rx="1.5"
            stroke={strokeMain}
            strokeWidth="1.4"
            animate={{ y: animateHover ? -1.1 : 0, x: animateHover ? -0.6 : 0 }}
            transition={{ ...GLYPH_SPRING, delay: 0.03 }}
          />
          <motion.rect
            x="3"
            y="10"
            width="6"
            height="7"
            rx="1.5"
            stroke={strokeMain}
            strokeWidth="1.4"
            animate={{ y: animateHover ? 1.1 : 0, x: animateHover ? -0.6 : 0 }}
            transition={{ ...GLYPH_SPRING, delay: 0.06 }}
          />
          <motion.rect
            x="11"
            y="13.5"
            width="6"
            height="3.5"
            rx="1.3"
            stroke={strokeMain}
            strokeWidth="1.4"
            animate={{ y: animateHover ? 1.4 : 0 }}
            transition={{ ...GLYPH_SPRING, delay: 0.09 }}
          />
        </svg>
      );

    /* 3. استودیو فونت — Persian Qalam nib + floating diamond Nuqta + cursive stroke sweep */
    case "fonts":
      return (
        <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 overflow-visible" aria-hidden>
          <motion.path
            d="M14.8 3.2L16.8 5.2L9.2 12.8L6.2 13.8L7.2 10.8L14.8 3.2Z"
            stroke={strokeMain}
            strokeWidth="1.4"
            strokeLinejoin="round"
            fill={active ? `${accent}20` : "transparent"}
            animate={{
              x: animateHover ? 0.8 : 0,
              y: animateHover ? -0.9 : 0,
              rotate: animateHover ? -6 : 0,
            }}
            style={{ originX: "11px", originY: "9px" }}
            transition={GLYPH_SPRING}
          />
          <motion.rect
            x="12.6"
            y="12.2"
            width="2.6"
            height="2.6"
            rx="0.5"
            fill={strokeAccent}
            animate={{
              rotate: animateHover ? 90 : 45,
              y: animateHover ? -1.8 : 0,
              scale: animateHover ? 1.15 : 1,
            }}
            style={{ originX: "13.9px", originY: "13.5px" }}
            transition={GLYPH_SPRING}
          />
          <motion.path
            d="M3.5 16.5C6.5 16.5 9.5 15.2 16.5 16.2"
            stroke={strokeAccent}
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={false}
            animate={{
              pathLength: animateHover ? [0.2, 1] : active ? 1 : 0.72,
              opacity: animateHover || active ? 1 : 0.65,
            }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      );

    /* 4. استودیو موشن — Damped spring trajectory curve with tracer orb */
    case "motion":
      return (
        <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 overflow-visible" aria-hidden>
          <line
            x1="3"
            y1="10"
            x2="17"
            y2="10"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
          <motion.path
            d="M 3 13 C 6 5, 9 14, 12.5 8.5 C 14.2 6, 15.5 11.5, 17 10"
            stroke={strokeMain}
            strokeWidth="1.55"
            strokeLinecap="round"
            initial={false}
            animate={{
              d: animateHover
                ? "M 3 14.5 C 5.5 3.5, 8.5 3.5, 11 10 C 12.8 14.2, 14.8 7.5, 17 10"
                : "M 3 13 C 6 5, 9 14, 12.5 8.5 C 14.2 6, 15.5 11.5, 17 10",
            }}
            transition={GLYPH_SPRING}
          />
          <motion.circle
            cx="3"
            cy="13"
            r="1.4"
            fill={strokeMain}
            initial={false}
            animate={{ opacity: animateHover ? 0.6 : 1 }}
          />
          <motion.circle
            cx="10"
            cy="9.8"
            r="2.1"
            fill={strokeAccent}
            stroke="#06070B"
            strokeWidth="0.7"
            initial={false}
            animate={{
              x: animateHover ? 7 : 0,
              y: animateHover ? 0.2 : 0,
              scale: animateHover || active ? 1.15 : 0.9,
            }}
            style={{ originX: "10px", originY: "9.8px" }}
            transition={GLYPH_SPRING}
          />
        </svg>
      );

    /* 5. استودیو کامپوننت — 3 stacked modular glass slabs that expand on Z-axis */
    case "components":
      return (
        <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 overflow-visible" aria-hidden>
          <motion.path
            d="M10 11.8L17 14.5L10 17.2L3 14.5L10 11.8Z"
            stroke={strokeMain}
            strokeWidth="1.35"
            strokeLinejoin="round"
            initial={false}
            animate={{ y: animateHover ? 1.8 : 0, opacity: animateHover ? 0.65 : 0.85 }}
            transition={GLYPH_SPRING}
          />
          <motion.path
            d="M10 7.4L17 10.1L10 12.8L3 10.1L10 7.4Z"
            stroke={strokeMain}
            strokeWidth="1.35"
            strokeLinejoin="round"
            fill="#0A0C12"
            animate={{ y: animateHover ? 0.1 : 0 }}
            transition={{ ...GLYPH_SPRING, delay: 0.02 }}
          />
          <motion.path
            d="M10 3L17 5.7L10 8.4L3 5.7L10 3Z"
            stroke={strokeAccent}
            strokeWidth="1.45"
            strokeLinejoin="round"
            fill={active ? `${accent}26` : "#0A0C12"}
            animate={{ y: animateHover ? -2.0 : 0 }}
            transition={{ ...GLYPH_SPRING, delay: 0.04 }}
          />
        </svg>
      );

    /* 6. استودیو صدا — 4-bar studio harmonic equalizer waveform */
    case "sounds": {
      const bars = [
        { x: 3.5, hRest: 6, hHover: 11, delay: 0 },
        { x: 7.8, hRest: 12, hHover: 6, delay: 0.06 },
        { x: 12.2, hRest: 8, hHover: 14, delay: 0.12 },
        { x: 16.5, hRest: 10, hHover: 7.5, delay: 0.18 },
      ];
      return (
        <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 overflow-visible" aria-hidden>
          {bars.map((bar, i) => (
            <motion.line
              key={bar.x}
              x1={bar.x}
              x2={bar.x}
              y1={10 - bar.hRest * 0.5}
              y2={10 + bar.hRest * 0.5}
              stroke={i === 1 || i === 2 ? strokeAccent : strokeMain}
              strokeWidth="1.8"
              strokeLinecap="round"
              animate={{
                scaleY: animateHover ? [1, bar.hHover / bar.hRest, 0.72, 1.15, 1] : 1,
              }}
              style={{ originX: `${bar.x}px`, originY: "10px" }}
              transition={
                animateHover
                  ? {
                      duration: 0.85,
                      repeat: Infinity,
                      repeatType: "mirror",
                      delay: bar.delay,
                      ease: "easeInOut",
                    }
                  : { duration: 0.2 }
              }
            />
          ))}
        </svg>
      );
    }

    /* 7. استودیو اسکیل — Twin-folio open codex manuscript with golden rule lines */
    case "skills":
      return (
        <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 overflow-visible" aria-hidden>
          <motion.path
            d="M10 5.2C8 3.9 5.3 3.7 3 4.3V15.5C5.3 14.9 8 15.1 10 16.4V5.2Z"
            stroke={strokeMain}
            strokeWidth="1.35"
            strokeLinejoin="round"
            fill={active ? `${accent}14` : "transparent"}
            animate={{ rotate: animateHover ? -4 : 0, x: animateHover ? -0.8 : 0 }}
            style={{ originX: "10px", originY: "16px" }}
            transition={GLYPH_SPRING}
          />
          <motion.path
            d="M10 5.2C12 3.9 14.7 3.7 17 4.3V15.5C14.7 14.9 12 15.1 10 16.4V5.2Z"
            stroke={strokeAccent}
            strokeWidth="1.35"
            strokeLinejoin="round"
            fill={active ? `${accent}22` : "transparent"}
            animate={{ rotate: animateHover ? 4 : 0, x: animateHover ? 0.8 : 0 }}
            style={{ originX: "10px", originY: "16px" }}
            transition={GLYPH_SPRING}
          />
          <motion.path
            d="M12.2 8.2L15 7.9M12.2 11.2L15 10.9"
            stroke={strokeAccent}
            strokeWidth="1.2"
            strokeLinecap="round"
            initial={false}
            animate={{ opacity: animateHover || active ? 1 : 0.45, x: animateHover ? 0.8 : 0 }}
            transition={GLYPH_SPRING}
          />
        </svg>
      );

    /* 8. آزمایشگاه شیدر — Optical glass prism triangle refracting an incident ray */
    case "engines":
      return (
        <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 overflow-visible" aria-hidden>
          <motion.line
            x1="2"
            y1="10.5"
            x2="6.8"
            y2="9.6"
            stroke="#FFFBEB"
            strokeWidth="1.4"
            strokeLinecap="round"
            initial={false}
            animate={{ pathLength: animateHover ? [0.2, 1] : 1, opacity: animateHover ? 1 : 0.7 }}
            transition={{ duration: 0.28 }}
          />
          <motion.path
            d="M10 3.2L16.4 15.2H3.6L10 3.2Z"
            stroke={strokeMain}
            strokeWidth="1.45"
            strokeLinejoin="round"
            fill={active ? `${accent}18` : "transparent"}
            animate={{ scale: animateHover ? 1.06 : 1 }}
            style={{ originX: "10px", originY: "11px" }}
            transition={GLYPH_SPRING}
          />
          <motion.path
            d="M13.3 9.2L18 7.5M14.2 11L18.4 11.2M15 12.8L18 14.5"
            stroke={strokeAccent}
            strokeWidth="1.3"
            strokeLinecap="round"
            initial={false}
            animate={{
              pathLength: animateHover ? [0.15, 1] : active ? 1 : 0.55,
              opacity: animateHover || active ? 1 : 0.45,
            }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      );

    /* 9. هوش مصنوعی — Neural triad orbit ring + luminous core node */
    case "ai":
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 overflow-visible" aria-hidden>
          <motion.g
            animate={{ rotate: animateHover ? 60 : 0 }}
            style={{ originX: "10px", originY: "10px" }}
            transition={GLYPH_SPRING}
          >
            <circle
              cx="10"
              cy="10"
              r="6.2"
              stroke={strokeMain}
              strokeWidth="1.2"
              strokeDasharray="3.2 2.4"
            />
            <circle cx="10" cy="3.8" r="1.4" fill={strokeAccent} />
            <circle cx="15.4" cy="13.1" r="1.4" fill={strokeMain} />
            <circle cx="4.6" cy="13.1" r="1.4" fill={strokeMain} />
          </motion.g>
          <motion.circle
            cx="10"
            cy="10"
            r="2.1"
            fill={strokeAccent}
            animate={{ scale: animateHover ? 1.32 : active ? 1.15 : 1 }}
            style={{ originX: "10px", originY: "10px" }}
            transition={GLYPH_SPRING}
          />
        </svg>
      );
  }
};
