import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  ArrowDownUp,
  Bell,
  Bot,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Compass,
  Cpu,
  FileCode2,
  FolderGit2,
  Home,
  Layers,
  Lock,
  Package,
  Pin,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  Wrench,
  X,
} from "lucide-react";
import type {
  ArchetypeControlValues,
  ComponentDependencies,
  ExportedSymbol,
  ExtractedProp,
  PreviewArchetypeId,
} from "../data/componentCatalog";
import {
  detectIranianBank,
  formatCardNumberFa,
  validateShetabLuhn,
} from "../engines/persianEngines";
import { soundEngine } from "../engines/soundEngine";
import { faNum } from "../lib/format";
import { cn } from "../ui/kit";

interface RegistryLivePreviewsProps {
  archetype: PreviewArchetypeId;
  filePath: string;
  displayTitle: string;
  registryLabel: string;
  controls: ArchetypeControlValues;
  deps: ComponentDependencies;
  extractedProps: ExtractedProp[];
  exportedSymbols: ExportedSymbol[];
  rawCode?: string;
}

/* ============================================================================
   1. Kinetic Text (typing / morphing / counter / shimmer — ZWNJ-safe)
   ============================================================================ */
const MORPH_PHRASES = [
  "مهندسی موشن ۶۰ فریم",
  "تایپوگرافی اصیل فارسی",
  "طراحی منطقی راست‌به‌چپ",
  "رابط کاربری سریع و شفاف",
];

const KineticTextPreview: React.FC<{
  controls: ArchetypeControlValues;
  displayTitle: string;
}> = ({ controls, displayTitle }) => {
  const reduced = useReducedMotion();
  const [replayKey, setReplayKey] = useState(0);
  const [morphIdx, setMorphIdx] = useState(0);
  const [countVal, setCountVal] = useState(0);

  const words = useMemo(
    () => (controls.textSample || "حرکت زبانِ رابط است").trim().split(/\s+/),
    [controls.textSample]
  );

  useEffect(() => {
    if (controls.textVariant !== "morphing") return;
    const ms = Math.max(900, Math.round(2200 / controls.textSpeed));
    const id = window.setInterval(() => setMorphIdx((i) => (i + 1) % MORPH_PHRASES.length), ms);
    return () => window.clearInterval(id);
  }, [controls.textVariant, controls.textSpeed]);

  useEffect(() => {
    if (controls.textVariant !== "counter") return;
    const target = 14820;
    if (reduced) {
      setCountVal(target);
      return;
    }
    let frame = 0;
    const totalFrames = Math.max(18, Math.round(44 / controls.textSpeed));
    const id = window.setInterval(() => {
      frame += 1;
      const t = Math.min(1, frame / totalFrames);
      const eased = 1 - Math.pow(1 - t, 3);
      setCountVal(Math.round(target * eased));
      if (t >= 1) window.clearInterval(id);
    }, 18);
    return () => window.clearInterval(id);
  }, [controls.textVariant, controls.textSpeed, replayKey, reduced]);

  return (
    <div dir={controls.dirMode} className="flex w-full max-w-xl flex-col items-center gap-4">
      <div className="flex w-full items-center justify-between text-[11px] text-zinc-400">
        <span className="truncate font-mono" dir="ltr">
          {displayTitle}
        </span>
        <button
          type="button"
          onClick={() => {
            soundEngine.playTick(1.1);
            setReplayKey((k) => k + 1);
            setMorphIdx((i) => (i + 1) % MORPH_PHRASES.length);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[10.5px] font-semibold text-zinc-200 hover:border-emerald-400/50 hover:text-white"
        >
          <RotateCcw className="h-3 w-3 text-emerald-300" />
          <span>بازپخش</span>
        </button>
      </div>

      <div className="flex min-h-[140px] w-full items-center justify-center rounded-2xl border border-white/[0.08] bg-[#06080E] p-6 text-center">
        {controls.textVariant === "counter" ? (
          <div className="flex flex-col items-center gap-2">
            <span className="font-numeric text-4xl font-black text-emerald-300 sm:text-5xl">
              {faNum(countVal.toLocaleString("en-US"))}
            </span>
            <span className="text-xs text-zinc-400">تراکنش موفق لحظه‌ای با اعداد هم‌عرض</span>
          </div>
        ) : controls.textVariant === "morphing" ? (
          <AnimatePresence mode="wait">
            <motion.h3
              key={`${morphIdx}-${replayKey}`}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, filter: "blur(6px)" }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12, filter: "blur(6px)" }}
              transition={{ duration: 0.32 / controls.textSpeed }}
              className="text-2xl font-extrabold leading-[1.6] text-white sm:text-3xl"
            >
              {MORPH_PHRASES[morphIdx]}
            </motion.h3>
          </AnimatePresence>
        ) : controls.textVariant === "shimmer" ? (
          <motion.h3
            key={replayKey}
            animate={reduced ? undefined : { backgroundPosition: ["200% 50%", "-200% 50%"] }}
            transition={{
              duration: 3.2 / controls.textSpeed,
              repeat: Infinity,
              ease: "linear",
            }}
            style={{
              backgroundImage:
                "linear-gradient(110deg, #a1a1aa 20%, #ffffff 48%, #34d399 54%, #a1a1aa 80%)",
              backgroundSize: "240% 100%",
              WebkitBackgroundClip: "text",
              color: "transparent",
            }}
            className="text-2xl font-extrabold leading-[1.65] sm:text-3xl"
          >
            {controls.textSample}
          </motion.h3>
        ) : (
          <h3
            key={replayKey}
            className="flex flex-wrap justify-center gap-x-2 gap-y-1 text-xl font-extrabold leading-[1.65] text-white sm:text-2xl"
          >
            {words.map((word, idx) => (
              <motion.span
                key={`${word}-${idx}`}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, filter: "blur(6px)" }}
                animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 22,
                  delay: (idx * 0.08) / controls.textSpeed,
                }}
                className="inline-block"
              >
                {word}
              </motion.span>
            ))}
          </h3>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   2. Interactive Button (Magnetic, Ripple, Variant, Stars/Copy)
   ============================================================================ */
const ButtonInteractivePreview: React.FC<{
  controls: ArchetypeControlValues;
  filePath: string;
}> = ({ controls, filePath }) => {
  const reduced = useReducedMotion();
  const [clicks, setClicks] = useState(0);
  const [stars, setStars] = useState(1248);
  const [starred, setStarred] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 320, damping: 20, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 320, damping: 20, mass: 0.6 });

  const isStarBtn = /star/i.test(filePath);
  const isCopyBtn = /copy/i.test(filePath);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    soundEngine.playSnap();
    setClicks((c) => c + 1);
    if (isStarBtn) {
      setStarred((prev) => {
        setStars((s) => (prev ? s - 1 : s + 1));
        return !prev;
      });
    }
    if (isCopyBtn) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
    if (controls.rippleEnabled && !reduced) {
      const rect = e.currentTarget.getBoundingClientRect();
      const rx = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const ry = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-3), { id, x: rx, y: ry }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 650);
    }
  };

  return (
    <div dir={controls.dirMode} className="flex flex-col items-center gap-5">
      <motion.button
        type="button"
        style={controls.magneticEnabled && !reduced ? { x: sx, y: sy } : undefined}
        whileHover={reduced ? undefined : { scale: 1.03 }}
        whileTap={reduced ? undefined : { scale: 0.96 }}
        onPointerMove={(e) => {
          if (!controls.magneticEnabled || reduced) return;
          const r = e.currentTarget.getBoundingClientRect();
          mx.set(((e.clientX - r.left) / r.width - 0.5) * 22);
          my.set(((e.clientY - r.top) / r.height - 0.5) * 16);
        }}
        onPointerLeave={() => {
          mx.set(0);
          my.set(0);
        }}
        onClick={handleClick}
        className={cn(
          "relative inline-flex min-w-[200px] items-center justify-center gap-2.5 overflow-hidden rounded-2xl px-7 py-3.5 text-sm font-bold transition-colors",
          controls.buttonVariant === "solid" &&
            "border border-emerald-300/60 bg-emerald-400 text-zinc-950 shadow-[0_14px_34px_-12px_rgba(52,211,153,0.8)] hover:bg-emerald-300",
          controls.buttonVariant === "glass" &&
            "border border-white/20 bg-white/[0.08] text-white backdrop-blur-xl hover:border-white/35 hover:bg-white/[0.14]",
          controls.buttonVariant === "glow" &&
            "border border-emerald-400/45 bg-gradient-to-l from-emerald-500/25 via-cyan-500/15 to-[#0B0E17] text-white shadow-[0_0_32px_-8px_rgba(52,211,153,0.65)] hover:border-emerald-300"
        )}
      >
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            initial={{ scale: 0, opacity: 0.55 }}
            animate={{ scale: 4.5, opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            style={{ left: r.x - 18, top: r.y - 18 }}
            className="pointer-events-none absolute h-9 w-9 rounded-full bg-white/45"
          />
        ))}
        {isStarBtn ? (
          <>
            <Star
              className={cn("h-4 w-4", starred ? "fill-amber-300 text-amber-300" : "text-zinc-300")}
            />
            <span>{controls.buttonLabel}</span>
            <span className="font-numeric rounded-lg bg-black/35 px-2 py-0.5 text-xs">
              {faNum(stars)}
            </span>
          </>
        ) : isCopyBtn ? (
          <>
            {copied ? (
              <Check className="h-4 w-4 text-emerald-300" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{copied ? "کپی انجام شد!" : controls.buttonLabel}</span>
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            <span>{controls.buttonLabel}</span>
          </>
        )}
      </motion.button>

      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-zinc-400">
        <span className="font-numeric rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">
          کلیک‌ها: {faNum(clicks)}
        </span>
        <span className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">
          مغناطیس: {controls.magneticEnabled ? "فعال" : "خاموش"}
        </span>
        <span className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">
          موج ضربه: {controls.rippleEnabled ? "فعال" : "خاموش"}
        </span>
      </div>
    </div>
  );
};

/* ============================================================================
   3. Card Bento (3D mouse tilt + radial spotlight)
   ============================================================================ */
const CardBentoPreview: React.FC<{
  controls: ArchetypeControlValues;
  displayTitle: string;
}> = ({ controls, displayTitle }) => {
  const reduced = useReducedMotion();
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spotX = useMotionValue(160);
  const spotY = useMotionValue(90);

  const sx = useSpring(px, { stiffness: 260, damping: 22 });
  const sy = useSpring(py, { stiffness: 260, damping: 22 });
  const rtlSign = controls.dirMode === "rtl" ? -1 : 1;
  const maxTilt = reduced ? 0 : controls.tiltAngle;
  const rotateX = useTransform(sy, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-maxTilt * rtlSign, maxTilt * rtlSign]);
  const spotlightBg = useMotionTemplate`radial-gradient(240px circle at ${spotX}px ${spotY}px, rgba(52, 211, 153, 0.2), transparent 80%)`;

  const cards = [
    { title: displayTitle, sub: "پرتو نوری و چرخش سه‌بعدی با ۶۰ فریم", tag: "GPU" },
    { title: "چیدمان منطقی RTL", sub: "پشتیبانی کامل از کلاس‌های start/end", tag: "RTL" },
    { title: "انطباق کنتراست OLED", sub: "پس‌زمینه #05060A و خوانایی WCAG AA", tag: "OLED" },
  ].slice(0, controls.bentoCols);

  return (
    <div dir={controls.dirMode} style={{ perspective: 1000 }} className="w-full max-w-xl">
      <div
        className={cn(
          "grid gap-3",
          controls.bentoCols === 1
            ? "grid-cols-1"
            : controls.bentoCols === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-3"
        )}
      >
        {cards.map((c, idx) => {
          const active = expandedIdx === idx;
          return (
            <motion.button
              key={c.title}
              type="button"
              style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
              whileHover={reduced ? undefined : { y: -3 }}
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                px.set((e.clientX - r.left) / r.width - 0.5);
                py.set((e.clientY - r.top) / r.height - 0.5);
                spotX.set(e.clientX - r.left);
                spotY.set(e.clientY - r.top);
              }}
              onPointerLeave={() => {
                px.set(0);
                py.set(0);
              }}
              onClick={() => {
                soundEngine.playTick(1.1);
                setExpandedIdx(active ? null : idx);
              }}
              className={cn(
                "group relative flex min-h-[138px] flex-col justify-between overflow-hidden rounded-2xl border p-4 text-start transition-colors",
                active
                  ? "border-emerald-400/55 bg-[#0B1117]"
                  : "border-white/10 bg-[#080B12] hover:border-white/25"
              )}
            >
              {controls.spotlightEnabled && (
                <motion.div
                  aria-hidden
                  style={{ background: spotlightBg }}
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                />
              )}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="rounded-md border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  {c.tag}
                </span>
                <Layers className="h-4 w-4 text-emerald-300/80" />
              </div>
              <div className="relative z-10 mt-3">
                <h4 className="truncate text-[13px] font-bold text-white">{c.title}</h4>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">{c.sub}</p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   4. Bank Card 3D (ONLY for bank / fintech / payment components)
   ============================================================================ */
const BankCard3DPreview: React.FC<{ controls: ArchetypeControlValues }> = ({ controls }) => {
  const reduced = useReducedMotion();
  const [pan, setPan] = useState(controls.cardPan);

  useEffect(() => {
    setPan(controls.cardPan);
  }, [controls.cardPan]);

  const bank = detectIranianBank(pan);
  const valid = validateShetabLuhn(pan);
  const rtlSign = controls.dirMode === "rtl" ? -1 : 1;
  const maxTilt = reduced ? 0 : controls.tiltAngle;

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 22 });
  const sy = useSpring(y, { stiffness: 260, damping: 22 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-maxTilt * rtlSign, maxTilt * rtlSign]);

  return (
    <div dir={controls.dirMode} className="flex w-full max-w-sm flex-col items-center gap-3.5">
      <div style={{ perspective: 1100 }} className="w-full">
        <motion.div
          style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
          whileHover={reduced ? undefined : { scale: 1.02 }}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            x.set((e.clientX - r.left) / r.width - 0.5);
            y.set((e.clientY - r.top) / r.height - 0.5);
          }}
          onPointerLeave={() => {
            x.set(0);
            y.set(0);
          }}
          className={cn(
            "relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br p-5 text-white shadow-2xl select-none",
            bank.gradient
          )}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: bank.accentHex }}
              />
              <span className="text-sm font-bold">{bank.nameFa}</span>
            </div>
            {controls.showLuhnBadge && (
              <span
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
                  valid
                    ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200"
                    : "border-amber-400/40 bg-amber-400/15 text-amber-200"
                )}
              >
                {valid ? "شتاب • Luhn معتبر" : "بررسی شماره کارت"}
              </span>
            )}
          </div>
          <div dir="ltr" className="font-numeric my-5 text-center text-lg font-bold text-zinc-100">
            <bdi dir="ltr">{formatCardNumberFa(pan)}</bdi>
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-300">
            <span>دارنده: آرش محمدی</span>
            <span className="font-mono" dir="ltr">
              IR-{bank.shebaCode}
            </span>
          </div>
        </motion.div>
      </div>

      <input
        dir="ltr"
        inputMode="numeric"
        maxLength={16}
        value={pan}
        onChange={(e) => setPan(e.target.value.replace(/\D/g, "").slice(0, 16))}
        aria-label="شماره ۱۶ رقمی کارت شتاب"
        className="font-numeric w-full rounded-xl border border-white/12 bg-[#070910] px-3 py-2 text-center text-xs text-zinc-100 outline-none focus:border-emerald-400"
      />
    </div>
  );
};

/* ============================================================================
   5. Nav & Dock (Magnetic Dock / Animated Tabs / Pinned List)
   ============================================================================ */
const NAV_ITEMS = [
  { id: "home", label: "خانه", icon: Home },
  { id: "explore", label: "کاوش", icon: Compass },
  { id: "layers", label: "لایه‌ها", icon: Layers },
  { id: "code", label: "کدها", icon: Code2 },
  { id: "cpu", label: "موتور", icon: Cpu },
  { id: "bell", label: "اعلان", icon: Bell },
];

const DockItem: React.FC<{
  mouseX: MotionValue<number>;
  label: string;
  Icon: React.FC<{ className?: string }>;
  magnify: number;
  active: boolean;
  onSelect: () => void;
}> = ({ mouseX, label, Icon, magnify, active, onSelect }) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const reduced = useReducedMotion();
  const dist = useTransform(mouseX, (v) => {
    const b = ref.current?.getBoundingClientRect();
    if (!b) return 999;
    return v - b.left - b.width / 2;
  });
  const base = 42;
  const peak = Math.round(base * magnify);
  const rawSize = useTransform(dist, [-110, 0, 110], [base, peak, base]);
  const size = useSpring(rawSize, { stiffness: 360, damping: 24, mass: 0.6 });

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onSelect}
      aria-label={label}
      aria-pressed={active}
      style={reduced ? { width: base, height: base } : { width: size, height: size }}
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-xl border transition-colors",
        active
          ? "border-emerald-400/65 bg-emerald-400/20 text-white"
          : "border-white/10 bg-zinc-900/90 text-zinc-300 hover:border-white/25 hover:text-white"
      )}
    >
      <Icon className="h-4 w-4" />
    </motion.button>
  );
};

const NavDockPreview: React.FC<{ controls: ArchetypeControlValues }> = ({ controls }) => {
  const [activeId, setActiveId] = useState("home");
  const [pinned, setPinned] = useState<string[]>(["home", "layers"]);
  const mouseX = useMotionValue(Infinity);
  const items = NAV_ITEMS.slice(0, controls.navItemsCount);

  if (controls.navVariant === "tabs") {
    return (
      <div dir={controls.dirMode} className="w-full max-w-md space-y-3">
        <div
          role="tablist"
          aria-label="تب‌های نمونه"
          className="flex items-center gap-1 rounded-2xl border border-white/10 bg-[#070910] p-1.5"
        >
          {items.map((item) => {
            const active = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  soundEngine.playTick(1);
                  setActiveId(item.id);
                }}
                className={cn(
                  "relative flex-1 rounded-xl px-2.5 py-2 text-xs font-bold transition-colors",
                  active ? "text-white" : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="preview-nav-tab-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-xl border border-emerald-400/40 bg-emerald-400/18"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
        <div className="rounded-xl border border-white/[0.07] bg-[#070910]/80 p-4 text-center text-xs text-zinc-300">
          بخش فعال:{" "}
          <strong className="text-emerald-300">
            {items.find((i) => i.id === activeId)?.label}
          </strong>
        </div>
      </div>
    );
  }

  if (controls.navVariant === "pinned") {
    return (
      <div dir={controls.dirMode} className="w-full max-w-sm space-y-2">
        {items.map((item) => {
          const isPinned = pinned.includes(item.id);
          return (
            <motion.div
              layout
              key={item.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-[#080B12] px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5">
                <item.icon className="h-4 w-4 text-emerald-300" />
                <span className="text-xs font-semibold text-zinc-100">{item.label}</span>
              </div>
              <button
                type="button"
                aria-pressed={isPinned}
                aria-label={`پین کردن ${item.label}`}
                onClick={() => {
                  soundEngine.playTick(1.1);
                  setPinned((prev) =>
                    prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [item.id, ...prev]
                  );
                }}
                className={cn(
                  "rounded-lg border p-1.5 transition-colors",
                  isPinned
                    ? "border-emerald-400/45 bg-emerald-400/15 text-emerald-300"
                    : "border-white/10 text-zinc-500 hover:text-white"
                )}
              >
                <Pin className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </div>
    );
  }

  return (
    <div dir={controls.dirMode} className="flex flex-col items-center gap-3">
      <div
        onMouseMove={(e) => mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="flex h-20 items-end gap-2.5 rounded-2xl border border-white/12 bg-[#080B12]/90 px-4 pb-3 shadow-xl"
      >
        {items.map((item) => (
          <DockItem
            key={item.id}
            mouseX={mouseX}
            label={item.label}
            Icon={item.icon}
            magnify={controls.navMagnify}
            active={activeId === item.id}
            onSelect={() => {
              soundEngine.playSnap();
              setActiveId(item.id);
            }}
          />
        ))}
      </div>
      <span className="text-[11px] text-zinc-400">
        آیتم فعال:{" "}
        <strong className="text-emerald-300">{items.find((i) => i.id === activeId)?.label}</strong>
      </span>
    </div>
  );
};

/* ============================================================================
   6. Modal, Drawer & Popover (Stage-contained interactive demo)
   ============================================================================ */
const ModalDrawerPreview: React.FC<{
  controls: ArchetypeControlValues;
  displayTitle: string;
}> = ({ controls, displayTitle }) => {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(true);

  return (
    <div
      dir={controls.dirMode}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
        }
      }}
      className="relative flex min-h-[230px] w-full max-w-lg items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#05070D] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          soundEngine.playTick(1.1);
          setOpen((v) => !v);
        }}
        className="rounded-xl border border-emerald-400/50 bg-emerald-400/15 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-400/25"
      >
        {open
          ? "بستن پنجره نمونه"
          : controls.overlayVariant === "drawer"
            ? "باز کردن کشو (Drawer)"
            : controls.overlayVariant === "popover"
              ? "نمایش پاپ‌اور (Popover)"
              : "باز کردن مدال (Dialog)"}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className={cn(
              "absolute inset-0 flex p-3",
              controls.overlayBlur && "bg-black/60 backdrop-blur-sm",
              controls.overlayVariant === "drawer"
                ? "items-end justify-center"
                : controls.overlayVariant === "popover"
                  ? "items-start justify-end pt-10"
                  : "items-center justify-center"
            )}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`پیش‌نمایش ${displayTitle}`}
              onClick={(e) => e.stopPropagation()}
              initial={
                reduced
                  ? { opacity: 0 }
                  : controls.overlayVariant === "drawer"
                    ? { y: 40, opacity: 0 }
                    : { scale: 0.94, opacity: 0 }
              }
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={
                reduced
                  ? { opacity: 0 }
                  : controls.overlayVariant === "drawer"
                    ? { y: 40, opacity: 0 }
                    : { scale: 0.94, opacity: 0 }
              }
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className={cn(
                "w-full border border-emerald-400/35 bg-[#0C101A] p-4 shadow-2xl",
                controls.overlayVariant === "drawer"
                  ? "rounded-t-2xl"
                  : controls.overlayVariant === "popover"
                    ? "max-w-[260px] rounded-xl"
                    : "max-w-xs rounded-2xl"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-white">{displayTitle}</h4>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="بستن پیش‌نمایش"
                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-zinc-400">
                فوکوس ایمن، خروج با Escape و انیمیشن فنری بدون جابه‌جایی پس‌زمینه.
              </p>
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-white/10 px-3 py-1 text-[11px] text-zinc-300 hover:text-white"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSuccess();
                    setOpen(false);
                  }}
                  className="rounded-lg bg-emerald-400 px-3 py-1 text-[11px] font-bold text-zinc-950"
                >
                  تایید
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ============================================================================
   7. Form, OTP (dir="ltr" safe), Slider, Switch & Color Picker
   ============================================================================ */
const SWATCHES = ["#34D399", "#22D3EE", "#F5C542", "#FB7185", "#818CF8"];

const FormOtpPreview: React.FC<{ controls: ArchetypeControlValues }> = ({ controls }) => {
  const [digits, setDigits] = useState<string[]>(["4", "8", "2", "9", "1", "7"]);
  const [sliderVal, setSliderVal] = useState(64);
  const [switched, setSwitched] = useState(true);
  const [pickedColor, setPickedColor] = useState(SWATCHES[0]);
  const slotRefs = useRef<(HTMLInputElement | null)[]>([]);

  const activeSlots = digits.slice(0, controls.otpLength);

  if (controls.formVariant === "slider") {
    return (
      <div
        dir={controls.dirMode}
        className="w-full max-w-sm space-y-3 rounded-2xl border border-white/10 bg-[#070910] p-5"
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-zinc-200">محدوده شدت افکت</span>
          <span className="font-numeric font-bold text-emerald-300">{faNum(sliderVal)}٪</span>
        </div>
        <input
          type="range"
          dir="ltr"
          min={0}
          max={100}
          value={sliderVal}
          onChange={(e) => setSliderVal(Number(e.target.value))}
          aria-label="اسلایدر محدوده"
          className="w-full accent-emerald-400"
        />
      </div>
    );
  }

  if (controls.formVariant === "switch") {
    return (
      <div
        dir={controls.dirMode}
        className="flex w-full max-w-sm items-center justify-between rounded-2xl border border-white/10 bg-[#070910] p-5"
      >
        <div>
          <p className="text-xs font-bold text-white">تایید دو مرحله‌ای هوشمند</p>
          <p className="mt-0.5 text-[11px] text-zinc-400">
            وضعیت فعلی: {switched ? "فعال" : "غیرفعال"}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={switched}
          aria-label="تغییر وضعیت کلید"
          onClick={() => {
            soundEngine.playTick(1.1);
            setSwitched((v) => !v);
          }}
          className={cn(
            "relative h-7 w-12 rounded-full border p-0.5 transition-colors",
            switched ? "border-emerald-400 bg-emerald-400/80" : "border-white/15 bg-zinc-800"
          )}
        >
          <motion.span
            layout
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className={cn(
              "block h-5.5 w-5.5 rounded-full bg-white shadow",
              switched ? "ms-auto" : "me-auto"
            )}
          />
        </button>
      </div>
    );
  }

  if (controls.formVariant === "color") {
    return (
      <div
        dir={controls.dirMode}
        className="flex w-full max-w-sm flex-col items-center gap-3 rounded-2xl border border-white/10 bg-[#070910] p-5"
      >
        <div className="flex items-center gap-2.5">
          {SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                soundEngine.playTick(1.1);
                setPickedColor(c);
              }}
              aria-label={`انتخاب رنگ ${c}`}
              aria-pressed={pickedColor === c}
              style={{ backgroundColor: c }}
              className={cn(
                "h-9 w-9 rounded-full border-2 transition-transform",
                pickedColor === c
                  ? "scale-110 border-white"
                  : "border-transparent opacity-75 hover:opacity-100"
              )}
            />
          ))}
        </div>
        <span dir="ltr" className="font-mono text-xs text-zinc-300">
          {pickedColor}
        </span>
      </div>
    );
  }

  return (
    <div
      dir={controls.dirMode}
      className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#070910] p-5 text-center"
    >
      <p className="text-xs font-bold text-white">کد تایید پیامکی (ورودی ایزوله LTR)</p>
      <p className="mt-1 text-[11px] text-zinc-400">
        ارسال‌شده به ۰۹۱۲•••۸۴۹۲ — چیدمان همیشه چپ‌به‌راست
      </p>
      <div dir="ltr" className="mt-4 flex justify-center gap-2">
        {activeSlots.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              slotRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? "one-time-code" : "off"}
            maxLength={1}
            aria-label={`رقم ${faNum(idx + 1)} از ${faNum(controls.otpLength)}`}
            value={controls.persianDigits ? faNum(digit) : digit}
            onChange={(e) => {
              const normalized = e.target.value
                .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
                .replace(/\D/g, "")
                .slice(-1);
              setDigits((prev) => {
                const next = [...prev];
                next[idx] = normalized;
                return next;
              });
              if (normalized && idx + 1 < controls.otpLength) {
                slotRefs.current[idx + 1]?.focus();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[idx] && idx > 0) {
                slotRefs.current[idx - 1]?.focus();
              }
            }}
            className="font-numeric h-11 w-10 rounded-xl border border-white/15 bg-zinc-900 text-center text-base font-bold text-emerald-300 outline-none focus:border-emerald-400"
          />
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   8. Jalali Calendar & Date Range Picker
   ============================================================================ */
const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];
const JALALI_WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const CalendarDatePreview: React.FC<{ controls: ArchetypeControlValues }> = ({ controls }) => {
  const [monthIdx, setMonthIdx] = useState(7); // آبان
  const [startDay, setStartDay] = useState(14);
  const [endDay, setEndDay] = useState(19);

  const daysCount = monthIdx <= 5 ? 31 : monthIdx === 11 ? 29 : 30;
  const lo = Math.min(startDay, endDay);
  const hi = Math.max(startDay, endDay);

  const onSelectDay = (day: number) => {
    soundEngine.playTick(1.08);
    if (!controls.calendarRangeMode) {
      setStartDay(day);
      setEndDay(day);
      return;
    }
    if (startDay === endDay && day >= startDay) {
      setEndDay(day);
    } else {
      setStartDay(day);
      setEndDay(day);
    }
  };

  return (
    <div
      dir={controls.dirMode}
      className="w-full max-w-[330px] rounded-2xl border border-white/12 bg-[#070910] p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMonthIdx((m) => (m + 11) % 12)}
          aria-label="ماه قبل"
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:border-white/25"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
          <CalendarIcon className="h-3.5 w-3.5 text-emerald-300" />
          <span className="font-numeric">{JALALI_MONTHS[monthIdx]} ۱۴۰۵</span>
        </div>
        <button
          type="button"
          onClick={() => setMonthIdx((m) => (m + 1) % 12)}
          aria-label="ماه بعد"
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:border-white/25"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] text-zinc-500">
        {JALALI_WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-7 gap-1">
        {Array.from({ length: daysCount }, (_, i) => i + 1).map((day) => {
          const isHoliday = controls.showHolidays && day % 7 === 0;
          const isEdge = day === lo || day === hi;
          const inRange = controls.calendarRangeMode && day > lo && day < hi;
          return (
            <button
              key={day}
              type="button"
              onClick={() => onSelectDay(day)}
              aria-pressed={isEdge}
              className={cn(
                "font-numeric relative h-8 rounded-lg text-[11px] font-semibold transition-colors",
                isEdge
                  ? "bg-emerald-400 font-bold text-zinc-950"
                  : inRange
                    ? "bg-emerald-400/20 text-emerald-200"
                    : isHoliday
                      ? "text-rose-300 hover:bg-rose-500/15"
                      : "text-zinc-200 hover:bg-white/[0.06]"
              )}
            >
              {faNum(day)}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5 text-[10.5px] text-zinc-400">
        <span>بازه انتخابی:</span>
        <span className="font-numeric font-bold text-emerald-300">
          {controls.calendarRangeMode && lo !== hi
            ? `${faNum(lo)} تا ${faNum(hi)} ${JALALI_MONTHS[monthIdx]}`
            : `${faNum(lo)} ${JALALI_MONTHS[monthIdx]}`}
        </span>
      </div>
    </div>
  );
};

/* ============================================================================
   9. Dashboard Table & Chart (Sortable RTL .font-numeric + SVG Bar/Spark)
   ============================================================================ */
interface MetricRow {
  id: string;
  title: string;
  amount: number;
  delta: number;
}

const SAMPLE_METRICS: MetricRow[] = [
  { id: "m1", title: "درگاه پرداخت شاپرک", amount: 48200000, delta: 14.2 },
  { id: "m2", title: "کیف پول هوشمند RTL", amount: 31950000, delta: 8.7 },
  { id: "m3", title: "اشتراک سازمانی API", amount: 64500000, delta: 22.4 },
  { id: "m4", title: "تراکنش موبایلی آنی", amount: 19400000, delta: -2.1 },
];

const DashboardTableChartPreview: React.FC<{ controls: ArchetypeControlValues }> = ({
  controls,
}) => {
  const [asc, setAsc] = useState(false);

  const sorted = useMemo(
    () => [...SAMPLE_METRICS].sort((a, b) => (asc ? a.amount - b.amount : b.amount - a.amount)),
    [asc]
  );

  const maxAmount = Math.max(...SAMPLE_METRICS.map((m) => m.amount));

  return (
    <div dir={controls.dirMode} className="w-full max-w-xl space-y-3">
      {controls.chartMode !== "table" || controls.showSparkline ? (
        <div className="rounded-2xl border border-white/10 bg-[#070910] p-3.5">
          <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-400">
            <span>روند تراکنش‌های فصلی</span>
            <span className="font-numeric font-bold text-emerald-300">+۱۸.۴٪ رشد</span>
          </div>
          {controls.chartMode === "spark" ? (
            <svg viewBox="0 0 280 64" className="h-16 w-full" aria-label="نمودار خطی روند">
              <polyline
                fill="none"
                stroke="#34D399"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="6,52 52,38 98,44 144,24 190,30 236,12 274,16"
              />
            </svg>
          ) : (
            <div className="flex h-16 items-end gap-2">
              {[42, 68, 54, 88, 74, 96, 63].map((v, idx) => (
                <div key={idx} className="flex flex-1 flex-col items-center gap-1">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${v}%` }}
                    transition={{ type: "spring", stiffness: 240, damping: 24 }}
                    className="w-full rounded-t-md bg-gradient-to-t from-emerald-500/35 to-emerald-400"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#070910]">
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11px] text-zinc-400">
              <th scope="col" className="px-3 py-2.5 text-start font-semibold">
                سرویس
              </th>
              <th
                scope="col"
                className="px-3 py-2.5 text-start font-semibold"
                aria-sort={asc ? "ascending" : "descending"}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTick(1);
                    setAsc((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 text-zinc-200 hover:text-emerald-300"
                >
                  <span>مبلغ (تومان)</span>
                  <ArrowDownUp className="h-3 w-3" />
                </button>
              </th>
              <th scope="col" className="px-3 py-2.5 text-start font-semibold">
                نوسان
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.id} className="border-b border-white/[0.04] last:border-0">
                <td className="px-3 py-2 font-medium text-zinc-100">{row.title}</td>
                <td className="font-numeric px-3 py-2 text-zinc-200">
                  <div className="flex items-center gap-2">
                    <span>{faNum(row.amount.toLocaleString("en-US"))}</span>
                    <span
                      className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-white/10 sm:inline-block"
                      aria-hidden
                    >
                      <span
                        className="block h-full bg-emerald-400"
                        style={{ width: `${Math.round((row.amount / maxAmount) * 100)}%` }}
                      />
                    </span>
                  </div>
                </td>
                <td
                  className={cn(
                    "font-numeric px-3 py-2 font-bold",
                    row.delta >= 0 ? "text-emerald-300" : "text-rose-300"
                  )}
                >
                  <bdi dir="ltr">{row.delta >= 0 ? `+${row.delta}%` : `${row.delta}%`}</bdi>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
   10. AI Chat UI (Prompt Kit / Assistant UI style Reasoning + Composer + Approval)
   ============================================================================ */
const AiChatUiPreview: React.FC<{ controls: ArchetypeControlValues }> = ({ controls }) => {
  const [promptInput, setPromptInput] = useState("کارت پرداخت RTL با فنر ۶۰ فریم بساز");
  const [approved, setApproved] = useState<"pending" | "approved" | "rejected">("pending");
  const [reasoningOpen, setReasoningOpen] = useState(true);
  const [replyCount, setReplyCount] = useState(1);

  return (
    <div dir={controls.dirMode} className="w-full max-w-lg space-y-2.5">
      {controls.aiVariant === "tool-approval" ? (
        <div className="rounded-2xl border border-amber-400/30 bg-[#080B12] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-amber-300" />
              <span className="text-xs font-bold text-white">درخواست اجرای ابزار ممیزی RTL</span>
            </div>
            <span className="font-mono text-[10px] text-amber-200" dir="ltr">
              auditRtlMotionCode()
            </span>
          </div>
          <p className="mt-2 text-[11px] text-zinc-400">
            اصلاح خودکار کلاس‌های فیزیکی و تنظیم اعداد فارسی روی ۳ فایل پیشنهادی.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSuccess();
                setApproved("approved");
              }}
              className="rounded-lg bg-emerald-400 px-3 py-1.5 text-[11px] font-bold text-zinc-950"
            >
              تایید اجرا
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playTick(0.8);
                setApproved("rejected");
              }}
              className="rounded-lg border border-white/12 px-3 py-1.5 text-[11px] text-zinc-300 hover:text-white"
            >
              لغو
            </button>
            {approved !== "pending" && (
              <span className="ms-auto text-[11px] font-semibold text-emerald-300">
                {approved === "approved" ? "✓ ابزار اجرا شد" : "✕ عملیات لغو شد"}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#070910] p-3.5">
          <button
            type="button"
            aria-expanded={reasoningOpen}
            onClick={() => setReasoningOpen((v) => !v)}
            className="flex w-full items-center justify-between text-start text-xs font-bold text-emerald-300"
          >
            <span className="flex items-center gap-1.5">
              <Bot className="h-3.5 w-3.5" />
              زنجیره استدلال مدل ({faNum(3)} گام)
            </span>
            <span className="font-numeric text-[10px] text-zinc-400">
              {reasoningOpen ? "بستن" : "مشاهده"}
            </span>
          </button>
          {reasoningOpen && (
            <ul className="mt-2 space-y-1 border-s-2 border-emerald-400/35 ps-3 text-[11px] text-zinc-300">
              <li>
                ۱. اعمال جهت منطقی <bdi dir="ltr">ms/me</bdi> و حفظ نیم‌فاصله
              </li>
              <li>
                ۲. کالیبراسیون فنر <bdi dir="ltr">k=260, d=22</bdi> روی لایه GPU
              </li>
              <li>
                ۳. هم‌ترازی ارقام با <bdi dir="ltr">.font-numeric</bdi>
              </li>
            </ul>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          soundEngine.playSuccess();
          setReplyCount((c) => c + 1);
        }}
        className="flex items-center gap-2 rounded-2xl border border-white/12 bg-[#080B12] p-2"
      >
        <input
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          aria-label="پرامپت نمونه هوش مصنوعی"
          className="min-w-0 flex-1 bg-transparent px-2 text-xs text-zinc-100 outline-none"
        />
        {controls.showTokenMeter && (
          <span className="font-numeric shrink-0 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-zinc-400">
            {faNum(replyCount * 340)} توکن
          </span>
        )}
        <button
          type="submit"
          aria-label="ارسال پرامپت"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-zinc-950 hover:bg-emerald-300"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
};

/* ============================================================================
   11. Device Mockup (Interactive Keyboard / iPhone Dynamic Island / MacBook)
   ============================================================================ */
const KEY_ROWS = [
  ["Esc", "۱", "۲", "۳", "۴", "۵", "Delete"],
  ["Tab", "ض", "ص", "ث", "ق", "ف", "Enter"],
  ["Shift", "Space", "Cmd", "Alt"],
];

const DeviceMockupPreview: React.FC<{ controls: ArchetypeControlValues }> = ({ controls }) => {
  const [activeKey, setActiveKey] = useState("Space");
  const [islandMode, setIslandMode] = useState<"idle" | "assistant" | "verified">("assistant");

  if (controls.deviceVariant === "iphone-island") {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="w-[260px] rounded-[34px] border-2 border-zinc-700 bg-[#05060A] p-3 shadow-2xl">
          <motion.button
            type="button"
            layout
            onClick={() => {
              if (controls.soundFeedback) soundEngine.playSnap();
              setIslandMode((m) =>
                m === "idle" ? "assistant" : m === "assistant" ? "verified" : "idle"
              );
            }}
            transition={{ type: "spring", stiffness: 360, damping: 26 }}
            className="mx-auto flex items-center justify-center gap-2 rounded-full border border-white/15 bg-black px-4 py-2 text-[11px] font-bold text-white"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>
              {islandMode === "idle"
                ? "آماده"
                : islandMode === "assistant"
                  ? "دستیار صوتی فعال"
                  : "تراکنش تایید شد"}
            </span>
          </motion.button>
          <div className="mt-4 space-y-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3 text-center text-[11px] text-zinc-400">
            <p className="font-semibold text-zinc-200">جزیره پویای آیفون</p>
            <p>برای تغییر وضعیت روی کپسول بالا بزنید</p>
          </div>
        </div>
      </div>
    );
  }

  if (controls.deviceVariant === "macbook") {
    return (
      <div className="w-full max-w-md">
        <div className="overflow-hidden rounded-t-2xl border border-white/15 bg-[#070910] shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.08] bg-white/[0.02] px-3 py-2">
            <div className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/75" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/75" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/75" />
            </div>
            <span dir="ltr" className="font-mono text-[10px] text-zinc-400">
              https://rtlmotion.ir
            </span>
            <Lock className="h-3 w-3 text-emerald-400" />
          </div>
          <div className="p-6 text-center">
            <p className="text-sm font-bold text-white">نمای دسکتاپ مک‌بوک و سافاری</p>
            <p className="mt-1 text-[11px] text-zinc-400">
              نمایشگر واکنش‌گرا با حفظ نسبت تصویر ایمن
            </p>
          </div>
        </div>
        <div className="mx-auto h-2.5 w-[92%] rounded-b-xl border border-t-0 border-white/15 bg-zinc-800" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-md space-y-3">
      <div
        dir="ltr"
        className="space-y-1.5 rounded-2xl border border-white/12 bg-[#070910] p-3 shadow-xl"
      >
        {KEY_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex justify-center gap-1.5">
            {row.map((key) => {
              const active = activeKey === key;
              return (
                <motion.button
                  key={key}
                  type="button"
                  whileTap={{ y: 2, scale: 0.96 }}
                  onClick={() => {
                    if (controls.soundFeedback) soundEngine.playTick(1.15);
                    setActiveKey(key);
                  }}
                  className={cn(
                    "rounded-lg border px-2.5 py-2 text-[11px] font-bold transition-colors",
                    key === "Space" && "flex-1 max-w-[140px]",
                    active
                      ? "border-emerald-400 bg-emerald-400/20 text-emerald-200 shadow-[0_0_12px_-4px_rgba(52,211,153,0.8)]"
                      : "border-white/12 bg-zinc-900 text-zinc-300 hover:border-white/30"
                  )}
                >
                  {key}
                </motion.button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="text-center text-[11px] text-zinc-400">
        کلید فشرده‌شده: <strong className="font-mono text-emerald-300">{activeKey}</strong>
      </p>
    </div>
  );
};

/* ============================================================================
   12. Background Canvas (Interactive Particles / Aurora / Dot-Grid / Waves)
   ============================================================================ */
const BackgroundCanvasPreview: React.FC<{ controls: ArchetypeControlValues }> = ({ controls }) => {
  const reduced = useReducedMotion();
  const [pointer, setPointer] = useState({ x: 50, y: 50 });

  const particles = useMemo(
    () =>
      Array.from({ length: Math.min(60, Math.max(12, controls.bgDensity)) }, (_, i) => ({
        id: i,
        x: ((i * 37) % 94) + 3,
        y: ((i * 53) % 88) + 6,
        size: (i % 3) + 2,
      })),
    [controls.bgDensity]
  );

  return (
    <div
      onPointerMove={(e) => {
        if (!controls.bgInteractive) return;
        const r = e.currentTarget.getBoundingClientRect();
        setPointer({
          x: Math.round(((e.clientX - r.left) / r.width) * 100),
          y: Math.round(((e.clientY - r.top) / r.height) * 100),
        });
      }}
      className="relative flex h-[220px] w-full max-w-xl items-center justify-center overflow-hidden rounded-2xl border border-white/12 bg-[#05060A]"
    >
      {controls.bgVariant === "aurora" && (
        <motion.div
          aria-hidden
          animate={
            reduced
              ? undefined
              : {
                  backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                }
          }
          transition={{ duration: 8 / controls.bgSpeed, repeat: Infinity, ease: "linear" }}
          style={{
            backgroundImage: `radial-gradient(circle at ${pointer.x}% ${pointer.y}%, rgba(52,211,153,0.38), rgba(34,211,238,0.18) 38%, rgba(99,102,241,0.12) 70%, transparent 90%)`,
            backgroundSize: "160% 160%",
          }}
          className="absolute inset-0"
        />
      )}

      {controls.bgVariant === "dot-grid" && (
        <div
          aria-hidden
          style={{
            backgroundImage: "radial-gradient(rgba(52,211,153,0.42) 1.3px, transparent 1.3px)",
            backgroundSize: "18px 18px",
            maskImage: `radial-gradient(circle 140px at ${pointer.x}% ${pointer.y}%, #000, rgba(0,0,0,0.2))`,
          }}
          className="absolute inset-0"
        />
      )}

      {controls.bgVariant === "waves" && (
        <svg
          viewBox="0 0 400 160"
          className="absolute inset-0 h-full w-full opacity-80"
          aria-hidden
        >
          {[0, 1, 2].map((idx) => (
            <motion.path
              key={idx}
              d={`M 0 ${75 + idx * 14} Q 100 ${45 + idx * 10} 200 ${80 + idx * 12} T 400 ${75 + idx * 14}`}
              fill="none"
              stroke={idx === 0 ? "#34D399" : idx === 1 ? "#22D3EE" : "#818CF8"}
              strokeWidth="2"
              animate={reduced ? undefined : { y: [0, idx % 2 === 0 ? -8 : 8, 0] }}
              transition={{
                duration: (2.8 + idx) / controls.bgSpeed,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          ))}
        </svg>
      )}

      {controls.bgVariant === "particles" &&
        particles.map((pt) => (
          <motion.span
            key={pt.id}
            aria-hidden
            animate={
              reduced
                ? undefined
                : {
                    y: [0, -10, 0],
                    opacity: [0.35, 0.95, 0.35],
                  }
            }
            transition={{
              duration: (2.2 + (pt.id % 4) * 0.6) / controls.bgSpeed,
              repeat: Infinity,
              delay: (pt.id % 5) * 0.25,
            }}
            style={{
              left: `${pt.x}%`,
              top: `${pt.y}%`,
              width: pt.size,
              height: pt.size,
            }}
            className="pointer-events-none absolute rounded-full bg-emerald-300"
          />
        ))}

      <div className="relative z-10 rounded-xl border border-white/15 bg-black/55 px-4 py-2 text-center backdrop-blur-md">
        <p className="text-xs font-bold text-white">بوم پس‌زمینه تعاملی</p>
        <p className="font-numeric mt-0.5 text-[10px] text-emerald-300">
          تراکم: {faNum(controls.bgDensity)} · سرعت: {faNum(controls.bgSpeed)}x
        </p>
      </div>
    </div>
  );
};

/* ============================================================================
   13. Billing / Pricing / CTA Block (Tailark & Rasa Farsi)
   ============================================================================ */
const BillingCtaPreview: React.FC<{ controls: ArchetypeControlValues }> = ({ controls }) => {
  const [selectedPlan, setSelectedPlan] = useState<"starter" | "pro">("pro");
  const [paid, setPaid] = useState(false);
  const isYearly = controls.billingCycle === "yearly";

  if (controls.blockVariant === "invoice") {
    const base = isYearly ? 5520000 : 690000;
    const vat = Math.round(base * 0.1);
    const total = base + vat;
    return (
      <div
        dir={controls.dirMode}
        className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#0C111B] to-[#06080E] p-4 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.07)]"
      >
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
          <div>
            <p className="text-xs font-bold text-white">صورتحساب اشتراک استودیو</p>
            <p className="font-numeric mt-0.5 text-[10.5px] text-zinc-400">
              شماره فاکتور: <bdi dir="ltr">#INV-1405-842</bdi>
            </p>
          </div>
          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
              paid
                ? "border-emerald-400/45 bg-emerald-400/15 text-emerald-300"
                : "border-amber-400/40 bg-amber-400/12 text-amber-200"
            )}
          >
            {paid ? "پرداخت‌شده" : "در انتظار تایید"}
          </span>
        </div>

        <div className="my-3 space-y-2 text-[11.5px]">
          <div className="flex items-center justify-between text-zinc-300">
            <span>{isYearly ? "اشتراک سالانه حرفه‌ای (۲۰٪ تخفیف)" : "اشتراک ماهانه حرفه‌ای"}</span>
            <span className="font-numeric font-semibold text-white">
              {faNum(base.toLocaleString("en-US"))} تومان
            </span>
          </div>
          <div className="flex items-center justify-between text-zinc-400">
            <span>مالیات بر ارزش افزوده (۱۰٪)</span>
            <span className="font-numeric">{faNum(vat.toLocaleString("en-US"))} تومان</span>
          </div>
          <div className="flex items-center justify-between border-t border-white/[0.07] pt-2 text-xs font-extrabold text-white">
            <span>مبلغ قابل پرداخت</span>
            <span className="font-numeric text-emerald-300">
              {faNum(total.toLocaleString("en-US"))} تومان
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playSuccess();
            setPaid((v) => !v);
          }}
          className={cn(
            "w-full rounded-xl py-2 text-xs font-bold transition-colors",
            paid
              ? "border border-emerald-400/40 bg-emerald-400/15 text-emerald-200 hover:bg-emerald-400/25"
              : "bg-emerald-400 text-zinc-950 hover:bg-emerald-300"
          )}
        >
          {paid ? "✓ رسید صادر شد (بازگشت وضعیت)" : "تایید و پرداخت آنی"}
        </button>
      </div>
    );
  }

  if (controls.blockVariant === "cta") {
    return (
      <div
        dir={controls.dirMode}
        className="flex w-full max-w-lg flex-col items-center rounded-2xl border border-emerald-400/30 bg-gradient-to-b from-emerald-500/12 to-[#070910] p-6 text-center"
      >
        <span className="rounded-full border border-emerald-400/35 bg-emerald-400/15 px-3 py-0.5 text-[10.5px] font-bold text-emerald-300">
          آماده استفاده در پروژه
        </span>
        <h3 className="mt-3 text-lg font-extrabold text-white">ساخت محصولات فارسی در تراز جهانی</h3>
        <p className="mt-1.5 text-xs text-zinc-400">
          تایپوگرافی استاندارد، موشن ۶۰ فریم و چیدمان راست‌به‌چپ بدون پیکربندی پیچیده.
        </p>
        <button
          type="button"
          onClick={() => soundEngine.playSuccess()}
          className="mt-4 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
        >
          شروع رایگان و دریافت کد
        </button>
      </div>
    );
  }

  return (
    <div dir={controls.dirMode} className="grid w-full max-w-lg grid-cols-1 gap-3 sm:grid-cols-2">
      {[
        {
          id: "starter" as const,
          title: "طرح پایه",
          monthly: 290000,
          features: "۱۵ کامپوننت · RTL کامل",
        },
        {
          id: "pro" as const,
          title: "طرح حرفه‌ای",
          monthly: 690000,
          features: "تمام ۳٬۱۶۰ کامپوننت · کیت ZIP",
        },
      ].map((plan) => {
        const price = isYearly ? Math.round(plan.monthly * 0.8) : plan.monthly;
        const active = selectedPlan === plan.id;
        return (
          <button
            key={plan.id}
            type="button"
            onClick={() => {
              soundEngine.playTick(1.1);
              setSelectedPlan(plan.id);
            }}
            aria-pressed={active}
            className={cn(
              "flex flex-col items-start rounded-2xl border p-4 text-start transition-colors",
              active
                ? "border-emerald-400/65 bg-emerald-400/12"
                : "border-white/10 bg-[#070910] hover:border-white/25",
              plan.id === "pro" && controls.highlightPopular && "ring-1 ring-emerald-400/30"
            )}
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-bold text-white">{plan.title}</span>
              {plan.id === "pro" && controls.highlightPopular && (
                <span className="rounded-md bg-emerald-400/20 px-2 py-0.5 text-[9.5px] font-bold text-emerald-300">
                  محبوب
                </span>
              )}
            </div>
            <div className="font-numeric mt-3 text-xl font-black text-emerald-300">
              {faNum(price.toLocaleString("en-US"))}{" "}
              <span className="text-[10.5px] font-normal text-zinc-400">تومان / ماه</span>
            </div>
            <p className="mt-2 text-[11px] text-zinc-400">{plan.features}</p>
          </button>
        );
      })}
    </div>
  );
};

/* ============================================================================
   14. Code Anatomy Live (For pure hooks, contexts, utilities & config files)
   ============================================================================ */
const CodeAnatomyLivePreview: React.FC<{
  filePath: string;
  deps: ComponentDependencies;
  extractedProps: ExtractedProp[];
  exportedSymbols: ExportedSymbol[];
  rawCode?: string;
}> = ({ filePath, deps, extractedProps, exportedSymbols, rawCode = "" }) => {
  const rtlReady = !/\b(ml-|mr-|pl-|pr-|text-left|text-right)\b/.test(rawCode);
  const reducedMotionAware = /useReducedMotion|prefers-reduced-motion/.test(rawCode);

  return (
    <div
      dir="rtl"
      className="w-full max-w-xl space-y-3 rounded-2xl border border-white/10 bg-[#070910] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-2.5">
        <div className="flex items-center gap-2">
          <FileCode2 className="h-4 w-4 text-emerald-300" />
          <span dir="ltr" className="font-mono text-xs font-bold text-white">
            {filePath}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px]">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-md border px-2 py-0.5",
              rtlReady
                ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-300"
                : "border-amber-400/35 bg-amber-400/10 text-amber-300"
            )}
          >
            <ShieldCheck className="h-3 w-3" />
            {rtlReady ? "ساختار منطقی" : "نیازمند بررسی RTL"}
          </span>
          {reducedMotionAware && (
            <span className="rounded-md border border-cyan-400/35 bg-cyan-400/10 px-2 py-0.5 text-cyan-200">
              Reduced Motion
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-zinc-200">
            <FolderGit2 className="h-3.5 w-3.5 text-emerald-300" />
            <span>نمادهای خروجی ({faNum(exportedSymbols.length)})</span>
          </div>
          {exportedSymbols.length > 0 ? (
            <div className="flex flex-wrap gap-1.5" dir="ltr">
              {exportedSymbols.map((sym) => (
                <span
                  key={`${sym.kind}-${sym.name}`}
                  className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10.5px] text-emerald-200"
                >
                  {sym.name}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-zinc-500">ماژول داخلی بدون export صریح</p>
          )}
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-zinc-200">
            <Package className="h-3.5 w-3.5 text-cyan-300" />
            <span>وابستگی‌ها ({faNum(deps.packages.length)})</span>
          </div>
          {deps.packages.length > 0 ? (
            <div className="flex flex-wrap gap-1.5" dir="ltr">
              {deps.packages.map((pkg) => (
                <span
                  key={pkg}
                  className="rounded-md border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 font-mono text-[10.5px] text-cyan-200"
                >
                  {pkg}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-zinc-500">بدون پکیج خارجی</p>
          )}
        </div>
      </div>

      {extractedProps.length > 0 && (
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-zinc-200">
            <Terminal className="h-3.5 w-3.5 text-amber-300" />
            <span>پارامترهای استخراج‌شده ({faNum(extractedProps.length)})</span>
          </div>
          <div className="flex flex-wrap gap-1.5" dir="ltr">
            {extractedProps.slice(0, 8).map((p) => (
              <span
                key={p.name}
                className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-zinc-300"
              >
                {p.name}: <span className="text-emerald-300">{p.type}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   Router Component Exporting Default for React.lazy
   ============================================================================ */
const RegistryLivePreviews: React.FC<RegistryLivePreviewsProps> = ({
  archetype,
  filePath,
  displayTitle,
  controls,
  deps,
  extractedProps,
  exportedSymbols,
  rawCode,
}) => {
  switch (archetype) {
    case "kinetic-text":
      return <KineticTextPreview controls={controls} displayTitle={displayTitle} />;
    case "button-interactive":
      return <ButtonInteractivePreview controls={controls} filePath={filePath} />;
    case "card-bento":
      return <CardBentoPreview controls={controls} displayTitle={displayTitle} />;
    case "bank-card-3d":
      return <BankCard3DPreview controls={controls} />;
    case "nav-dock":
      return <NavDockPreview controls={controls} />;
    case "modal-drawer":
      return <ModalDrawerPreview controls={controls} displayTitle={displayTitle} />;
    case "form-otp-input":
      return <FormOtpPreview controls={controls} />;
    case "calendar-date":
      return <CalendarDatePreview controls={controls} />;
    case "dashboard-table-chart":
      return <DashboardTableChartPreview controls={controls} />;
    case "ai-chat-ui":
      return <AiChatUiPreview controls={controls} />;
    case "device-mockup":
      return <DeviceMockupPreview controls={controls} />;
    case "background-canvas":
      return <BackgroundCanvasPreview controls={controls} />;
    case "billing-cta-block":
      return <BillingCtaPreview controls={controls} />;
    case "code-anatomy-live":
      return (
        <CodeAnatomyLivePreview
          filePath={filePath}
          deps={deps}
          extractedProps={extractedProps}
          exportedSymbols={exportedSymbols}
          rawCode={rawCode}
        />
      );
  }
};

export default RegistryLivePreviews;
