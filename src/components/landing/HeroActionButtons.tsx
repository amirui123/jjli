import React, { useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowLeft, Compass, Layers } from "lucide-react";
import { soundEngine } from "../../engines/soundEngine";

/**
 * Custom magnetic pointer hook — GPU-only x/y spring offset on non-touch screens.
 */
function useMagneticOffset(strength = 10) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const reduced = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.45 });
  const [hovered, setHovered] = useState(false);

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reduced || e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    rawX.set(nx * strength);
    rawY.set(ny * (strength * 0.65));
  };

  const reset = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  };

  return { ref, x, y, hovered, setHovered, onPointerMove, reset, reduced };
}

interface HeroActionButtonsProps {
  skillCountLabel: string;
  onEnterWorkspace: () => void;
}

/**
 * Single focused choreographed magnetic primary Hero CTA with bespoke architectural
 * stepped silhouette, rotating conic light beam, corner calibration ticks, and arrow chase.
 */
export const HeroActionButtons: React.FC<HeroActionButtonsProps> = ({
  skillCountLabel,
  onEnterWorkspace,
}) => {
  const primary = useMagneticOffset(11);

  return (
    <div className="mt-7 flex w-full items-center justify-center px-2 sm:mt-8">
      <motion.button
        ref={primary.ref}
        type="button"
        initial={{ opacity: 0, y: 24, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 150, damping: 20, delay: 0.48 }}
        style={{ x: primary.x, y: primary.y }}
        onPointerEnter={() => {
          primary.setHovered(true);
          if (soundEngine.isUnlocked()) soundEngine.playTick(1);
        }}
        onPointerMove={primary.onPointerMove}
        onPointerLeave={primary.reset}
        onFocus={() => primary.setHovered(true)}
        onBlur={primary.reset}
        whileTap={primary.reduced ? undefined : { scale: 0.965 }}
        onClick={() => {
          soundEngine.playSuccess();
          onEnterWorkspace();
        }}
        className="group relative inline-flex items-center justify-center overflow-visible rounded-[22px] p-[1.5px] shadow-[0_24px_64px_-16px_rgba(var(--accent-glow),0.7)]"
      >
        {/* Expanding Outer Corner Calibration Brackets */}
        <motion.span
          aria-hidden
          animate={
            primary.reduced
              ? undefined
              : primary.hovered
                ? { scale: 1.06, opacity: 1 }
                : { scale: 1, opacity: 0.45 }
          }
          transition={{ type: "spring", stiffness: 320, damping: 24 }}
          className="pointer-events-none absolute -inset-2 rounded-[26px] border border-dashed border-[color:var(--accent)]/40"
        />

        {/* Rotating Multi-Stop Conic Perimeter Beam */}
        <span className="relative flex items-center overflow-hidden rounded-[22px] p-[1.5px]">
          {!primary.reduced && (
            <motion.span
              aria-hidden
              animate={{ rotate: 360 }}
              transition={{ duration: primary.hovered ? 2.1 : 5, repeat: Infinity, ease: "linear" }}
              className="pointer-events-none absolute -inset-[130%] opacity-95"
              style={{
                background:
                  "conic-gradient(from 0deg, transparent 0deg, #fffbeb 28deg, var(--accent) 72deg, #38bdf8 135deg, transparent 210deg)",
              }}
            />
          )}

          <span className="relative flex items-center justify-center gap-3 overflow-hidden rounded-[20.5px] bg-gradient-to-l from-[color:var(--accent)] via-[#f3c658] to-[#dc9f25] px-7 py-4 text-[14px] font-bold text-[#050609] sm:px-9 sm:text-[15px]">
            {/* Diagonal Specular Light Sweep */}
            <motion.span
              aria-hidden
              initial={false}
              animate={
                primary.reduced
                  ? undefined
                  : primary.hovered
                    ? { x: ["-135%", "145%"] }
                    : { x: "-135%" }
              }
              transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/55 to-transparent"
            />

            <Layers className="relative z-10 h-4.5 w-4.5 text-[#050609]/85 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110" />
            <span className="relative z-10 font-numeric">
              ورود به استودیو و مخزن {skillCountLabel} اسکیل
            </span>

            {/* Arrow-Chase Double Shift */}
            <span className="relative z-10 flex h-4.5 w-4.5 items-center justify-center overflow-hidden">
              <motion.span
                animate={primary.hovered ? { x: -20, opacity: 0 } : { x: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 26 }}
                className="absolute"
              >
                <ArrowLeft className="h-4.5 w-4.5" />
              </motion.span>
              <motion.span
                animate={primary.hovered ? { x: 0, opacity: 1 } : { x: 20, opacity: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 26 }}
                className="absolute"
              >
                <ArrowLeft className="h-4.5 w-4.5" />
              </motion.span>
            </span>
          </span>
        </span>
      </motion.button>
    </div>
  );
};

/** Organic scalloped cloud SVG path for the Finale Gateway Button (`viewBox 0 0 380 120`). */
const CLOUD_BTN_PATH =
  "M 76,96 C 42,96 22,78 24,56 C 25,38 42,26 62,28 C 72,14 96,10 118,20 C 134,8 164,6 190,14 C 214,6 246,8 262,20 C 284,10 308,14 318,28 C 338,26 355,38 356,56 C 358,78 338,96 304,96 Z";

/**
 * Cloud-shaped Gateway Finale button whose multi-stop luminous aura border smoothly
 * traces & fills from one side all the way around its scalloped cloud silhouette on hover.
 */
export const GatewayFinaleButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const magnet = useMagneticOffset(12);

  return (
    <motion.button
      ref={magnet.ref}
      type="button"
      style={{ x: magnet.x, y: magnet.y }}
      onPointerEnter={() => {
        magnet.setHovered(true);
        if (soundEngine.isUnlocked()) soundEngine.playTick(1.05);
      }}
      onPointerMove={magnet.onPointerMove}
      onPointerLeave={magnet.reset}
      onFocus={() => magnet.setHovered(true)}
      onBlur={magnet.reset}
      whileTap={magnet.reduced ? undefined : { scale: 0.96 }}
      onClick={() => {
        soundEngine.playSuccess();
        onClick();
      }}
      className="group relative inline-flex h-[106px] w-[332px] items-center justify-center focus:outline-none sm:h-[116px] sm:w-[374px]"
    >
      {/* Ambient Radial Bloom behind Cloud on Hover */}
      <motion.span
        aria-hidden
        animate={
          magnet.reduced
            ? undefined
            : { opacity: magnet.hovered ? 0.9 : 0.35, scale: magnet.hovered ? 1.08 : 0.96 }
        }
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-4 rounded-full blur-2xl"
        style={{
          background:
            "radial-gradient(circle, rgba(var(--accent-glow),0.45) 0%, rgba(56,189,248,0.22) 55%, transparent 80%)",
        }}
      />

      {/* Organic Cloud Silhouette SVG Layer */}
      <svg
        viewBox="0 0 380 112"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        fill="none"
        aria-hidden
      >
        <defs>
          <linearGradient
            id="cloud-fill-grad"
            x1="20"
            y1="12"
            x2="360"
            y2="100"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="rgba(16, 20, 32, 0.95)" />
            <stop offset="50%" stopColor="rgba(10, 13, 21, 0.98)" />
            <stop offset="100%" stopColor="rgba(18, 22, 34, 0.95)" />
          </linearGradient>
          <linearGradient
            id="cloud-sweep-stroke"
            x1="20"
            y1="56"
            x2="360"
            y2="56"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="35%" stopColor="#38BDF8" />
            <stop offset="70%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="var(--accent)" />
          </linearGradient>
        </defs>

        {/* Cloud Body + Rest Outline */}
        <path
          d={CLOUD_BTN_PATH}
          fill="url(#cloud-fill-grad)"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.4"
        />

        {/* Subtle Inner Cloud Specular Tint */}
        <motion.path
          d={CLOUD_BTN_PATH}
          fill="url(#cloud-sweep-stroke)"
          initial={false}
          animate={{ fillOpacity: magnet.hovered ? 0.12 : 0.02 }}
          transition={{ duration: 0.45 }}
        />

        {/* Progressive Perimeter Color Sweep from One Side Around Full Cloud */}
        <motion.path
          d={CLOUD_BTN_PATH}
          stroke="url(#cloud-sweep-stroke)"
          strokeWidth="2.8"
          strokeLinecap="round"
          initial={false}
          animate={
            magnet.reduced
              ? { pathLength: 1, opacity: magnet.hovered ? 0.9 : 0.35 }
              : {
                  pathLength: magnet.hovered ? 1 : 0.16,
                  opacity: magnet.hovered ? 1 : 0.48,
                }
          }
          transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: "drop-shadow(0 0 10px rgba(var(--accent-glow),0.7))" }}
        />
      </svg>

      {/* Pure Persian Content Centered Inside the Cloud */}
      <span className="relative z-10 flex items-center gap-3 px-6 pt-1 text-[14.5px] font-bold text-white sm:text-[15.5px]">
        <Compass className="h-5 w-5 text-[color:var(--accent)] transition-transform duration-500 group-hover:rotate-90" />
        <span>ورود به محیط استودیوها</span>
        <ArrowLeft className="h-4.5 w-4.5 text-[color:var(--accent)] transition-transform duration-300 group-hover:-translate-x-1.5" />
      </span>
    </motion.button>
  );
};
