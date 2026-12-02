import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ALargeSmall,
  Check,
  Clapperboard,
  Palette,
  RotateCcw,
  Sparkles,
  Type,
  X,
  Zap,
} from "lucide-react";
import { ROUTES, navigate, useRouter } from "../lib/router";
import { publicUrl } from "../lib/base";
import { ACCENTS, useAppSettings, usePersisted } from "../lib/store";
import {
  ACCENT_COPY,
  APPEARANCE_COPY,
  COMMAND_COPY,
  DISPLAY_FONTS,
  MOTION_LEVELS,
  TEXT_SCALES,
  TOPBAR_COPY,
} from "./nav";
import { RightSidebar, type UtilityPopover } from "./RightSidebar";
import { BrandLogo } from "./BrandLogo";
import { cn } from "../ui/kit";
import { TOOLKIT_STATS } from "../data/toolkitStats";
import { faCount } from "../lib/format";
import { soundEngine } from "../engines/soundEngine";
import { FOOTER_COUPLET } from "./introCopy";

const PSYCHOLOGY_NOTES: Record<string, string> = {
  saffron: "کانون گرم توجه و کنتراست طلایی",
  turquoise: "تله‌متری مهندسی و تمرکز آرام",
  lapis: "عمق شناختی و تفکر تحلیلی",
  emerald: "تعادل زیستی و تایید آنی",
  rose: "انرژی جنبشی و موج صوتی",
  violet: "خلاقیت فضایی و سنتز هوش مصنوعی",
};

/** Precision tactile switch with luminous LED accent dot. */
const Switch: React.FC<{
  id: string;
  on: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
}> = ({ id, on, onChange, label, hint }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    id={id}
    onClick={() => onChange(!on)}
    className={cn(
      "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-start transition-colors",
      on
        ? "border-[color:var(--accent)]/30 bg-[color:var(--accent)]/[0.06]"
        : "border-white/[0.06] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]"
    )}
  >
    <span className="min-w-0">
      <span className="block text-[11.5px] font-semibold text-zinc-100">{label}</span>
      {hint && <span className="block text-[10px] leading-snug text-zinc-500">{hint}</span>}
    </span>
    <span
      aria-hidden
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-full border transition-colors",
        on
          ? "border-[color:var(--accent)]/70 bg-[color:var(--accent)]/85 shadow-[0_0_12px_-2px_rgba(var(--accent-glow),0.65)]"
          : "border-white/15 bg-black/50"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow transition-all duration-150",
          on ? "start-[calc(100%-1rem)]" : "start-0.5"
        )}
      />
    </span>
  </button>
);

const SegmentRow = <T extends string | number>({
  groupId,
  options,
  value,
  onChange,
  ariaLabel,
}: {
  groupId: string;
  options: { value: T; label: string; hint?: string }[];
  value: T;
  onChange: (v: T) => void;
  ariaLabel: string;
}) => (
  <div
    role="group"
    aria-label={ariaLabel}
    className="grid gap-1 rounded-xl border border-white/[0.07] bg-black/45 p-1"
    style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}
  >
    {options.map((o) => {
      const active = o.value === value;
      return (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(o.value)}
          className={cn(
            "relative truncate rounded-lg px-2 py-1.5 text-[11.5px] font-medium transition-colors",
            active ? "text-white" : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          {active && (
            <motion.span
              layoutId={`seg-${groupId}`}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              aria-hidden
              className="absolute inset-0 rounded-lg border border-[color:var(--accent)]/45 bg-[color:var(--accent)]/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
            />
          )}
          <span className="relative z-10">{o.label}</span>
        </button>
      );
    })}
  </div>
);

/**
 * Unified Display, Typography, Motion, Accessibility & Color Psychology Panel
 * merged into a single cohesive floating studio drawer anchored beside the Right Sidebar.
 */
const WorkspaceUtilityPanels: React.FC<{
  open: UtilityPopover;
  collapsed: boolean;
  onClose: () => void;
}> = ({ open, collapsed, onClose }) => {
  const { settings, update, reset, accent } = useAppSettings();

  const anchorClass = collapsed
    ? "fixed end-3 top-14 z-[75] lg:bottom-3 lg:top-auto lg:end-auto lg:start-[82px]"
    : "fixed end-3 top-14 z-[75] lg:bottom-3 lg:top-auto lg:end-auto lg:start-[238px]";

  const activePsychNote = settings.customAccent
    ? "رنگ اختصاصی دلخواه شما روی سراسر رابط اعمال شده است"
    : (PSYCHOLOGY_NOTES[settings.accent] ?? "");

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label={TOPBAR_COPY.closeAppearance}
          tabIndex={-1}
          className="fixed inset-0 z-[70] cursor-default"
          onClick={onClose}
        />
      )}

      <AnimatePresence>
        {open === "appearance" && (
          <motion.div
            role="dialog"
            aria-label="تنظیمات نمایش و رنگ"
            initial={{ opacity: 0, x: 10, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className={cn(
              anchorClass,
              "w-[min(23.5rem,calc(100vw-1.5rem))] overflow-hidden rounded-3xl border border-white/[0.14] bg-[#080A11]/98 shadow-[0_28px_80px_-14px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,255,255,0.09)] backdrop-blur-2xl"
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] bg-white/[0.015] px-4 py-3">
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-white">تنظیمات نمایش و رنگ</div>
                <div className="truncate text-[10.5px] text-zinc-400">
                  شخصی‌سازی فونت، رنگ، حرکت و صدا
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTick(0.9);
                  reset();
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10.5px] text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
                title={TOPBAR_COPY.resetTitle}
              >
                <RotateCcw className="h-3 w-3" />
                <span>{APPEARANCE_COPY.reset}</span>
              </button>
            </div>

            <div className="max-h-[min(34rem,74dvh)] space-y-4 overflow-y-auto px-4 py-3.5 studio-scroll">
              {/* Integrated Color Psychology Palette */}
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
                <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold text-zinc-200">
                  <span className="flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5 text-[color:var(--accent)]" />
                    <span>{ACCENT_COPY.panelTitle}</span>
                  </span>
                  <span className="font-numeric text-[10px] text-zinc-500">
                    {ACCENT_COPY.ratio}
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {ACCENTS.map((a) => {
                    const active = settings.accent === a.id && !settings.customAccent;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playSnap();
                          update({ accent: a.id, customAccent: null });
                        }}
                        aria-label={`رنگ ${a.labelFa}`}
                        aria-pressed={active}
                        className={cn(
                          "group flex flex-col items-center gap-1.5 rounded-xl border py-2 transition-all",
                          active
                            ? "border-white/35 bg-white/[0.09] text-white shadow-[0_8px_20px_-8px_rgba(var(--accent-glow),0.55)]"
                            : "border-white/[0.06] bg-black/30 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                        )}
                      >
                        <span
                          className="flex h-4.5 w-4.5 items-center justify-center rounded-full transition-transform group-hover:scale-110"
                          style={{ backgroundColor: a.hex, boxShadow: `0 0 10px ${a.hex}88` }}
                        >
                          {active && <Check className="h-2.5 w-2.5 text-black" />}
                        </span>
                        <span className="text-[10px] font-medium leading-none">{a.labelFa}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[10.5px]">
                  <span className="truncate text-zinc-400">{activePsychNote}</span>
                  <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-zinc-300 hover:border-white/25 hover:text-white">
                    <input
                      type="color"
                      value={settings.customAccent ?? accent.hex}
                      onChange={(e) => update({ customAccent: e.target.value })}
                      className="h-3.5 w-3.5 cursor-pointer rounded-full border-0 bg-transparent p-0"
                      aria-label={ACCENT_COPY.customPicker}
                    />
                    <span>{ACCENT_COPY.custom}</span>
                  </label>
                </div>
              </div>

              {/* Headline Typography Selector */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300">
                  <Type className="h-3.5 w-3.5 text-[color:var(--accent)]" />
                  <span>{APPEARANCE_COPY.font}</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {DISPLAY_FONTS.map((df) => {
                    const active = (settings.displayFont || "font-hasti") === df.id;
                    return (
                      <button
                        key={df.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          soundEngine.playSnap();
                          update({ displayFont: df.id });
                        }}
                        className={cn(
                          "rounded-xl border px-1 py-2 text-center transition-all",
                          active
                            ? "border-[color:var(--accent)]/55 bg-[color:var(--accent)]/16 text-white shadow-[0_6px_18px_-8px_rgba(var(--accent-glow),0.55)]"
                            : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-100"
                        )}
                      >
                        <span className={cn("block text-[13px] leading-tight", df.id)}>
                          {df.sample}
                        </span>
                        <span className="mt-1 block truncate text-[9.5px] text-zinc-500">
                          {df.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scale + Motion Segmented Tracks (Full width rows so no Persian label truncates) */}
              <div className="space-y-3">
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300">
                    <ALargeSmall className="h-3.5 w-3.5 text-[color:var(--accent)]" />
                    <span>{APPEARANCE_COPY.scale}</span>
                  </div>
                  <SegmentRow
                    groupId="font-scale"
                    ariaLabel={APPEARANCE_COPY.scale}
                    value={settings.fontScale}
                    onChange={(v) => update({ fontScale: v as 1 | 1.08 | 1.15 })}
                    options={TEXT_SCALES}
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300">
                    <Zap className="h-3.5 w-3.5 text-[color:var(--accent)]" />
                    <span>{APPEARANCE_COPY.motion}</span>
                  </div>
                  <SegmentRow
                    groupId="motion-level"
                    ariaLabel={APPEARANCE_COPY.motion}
                    value={settings.motionLevel}
                    onChange={(v) => update({ motionLevel: v as 1 | 2 | 3 })}
                    options={MOTION_LEVELS}
                  />
                </div>
              </div>

              {/* Tactile Accessibility & Audio Switches */}
              <div className="space-y-1.5">
                <Switch
                  id="toggle-contrast"
                  on={settings.highContrast}
                  onChange={(v) => update({ highContrast: v })}
                  label={APPEARANCE_COPY.contrast}
                  hint={APPEARANCE_COPY.contrastHint}
                />
                <Switch
                  id="toggle-sound"
                  on={settings.sound}
                  onChange={async (v) => {
                    soundEngine.enabled = v;
                    update({ sound: v });
                    if (v) {
                      await soundEngine.unlock();
                      soundEngine.playSuccess();
                    }
                  }}
                  label={APPEARANCE_COPY.sound}
                  hint={APPEARANCE_COPY.soundHint}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  window.dispatchEvent(new CustomEvent("rtmlab:open-intro"));
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-[11.5px] font-medium text-zinc-200 transition-colors hover:border-[color:var(--accent)]/40 hover:bg-[color:var(--accent)]/10 hover:text-white"
              >
                <Clapperboard className="h-3.5 w-3.5 text-[color:var(--accent)]" />
                <span>{APPEARANCE_COPY.replayIntro}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

/* ---------------------------------------------------------- command palette */

const CommandPalette: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return ROUTES;
    return ROUTES.filter(
      (r) =>
        r.labelFa.includes(term) ||
        r.labelEn.toLowerCase().includes(term) ||
        r.descFa.includes(term)
    );
  }, [q]);

  useEffect(() => setActive(0), [q]);

  const go = (index: number) => {
    const target = results[index];
    if (!target) return;
    soundEngine.playSnap();
    navigate(target.path);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-start justify-center bg-black/75 px-4 pt-[13vh] backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-[#0B0D14] shadow-[0_28px_80px_-12px_rgba(0,0,0,0.95)]"
          >
            <div className="flex items-center gap-2.5 border-b border-white/[0.08] px-3.5 py-3">
              <Sparkles className="h-4 w-4 text-[color:var(--accent)]" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                role="combobox"
                aria-expanded="true"
                aria-controls="command-results"
                aria-autocomplete="list"
                aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActive((i) => (results.length ? (i + 1) % results.length : 0));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActive((i) =>
                      results.length ? (i - 1 + results.length) % results.length : 0
                    );
                  } else if (e.key === "Enter") {
                    go(active);
                  }
                }}
                placeholder={COMMAND_COPY.placeholder}
                className="w-full bg-transparent text-[13px] text-zinc-100 outline-none placeholder:text-zinc-500"
              />
              <button type="button" onClick={onClose} aria-label={COMMAND_COPY.close}>
                <X className="h-4 w-4 text-zinc-500 hover:text-zinc-200" />
              </button>
            </div>
            <div
              id="command-results"
              role="listbox"
              aria-label={COMMAND_COPY.results}
              className="max-h-80 overflow-y-auto p-1.5"
            >
              {results.map((r, i) => (
                <button
                  key={r.id}
                  id={`cmd-${r.id}`}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(i)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors",
                    i === active ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
                  )}
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-xl border text-[13px] font-bold"
                    style={{
                      borderColor: `${r.accent}40`,
                      color: r.accent,
                      background: `${r.accent}15`,
                    }}
                  >
                    {r.glyph}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-bold text-zinc-100">{r.labelFa}</span>
                    <span className="block truncate text-[10.5px] text-zinc-400">{r.descFa}</span>
                  </span>
                  <span className="ms-auto font-mono text-[9.5px] text-zinc-500">{r.labelEn}</span>
                </button>
              ))}
              {results.length === 0 && (
                <p className="px-3 py-6 text-center text-[11.5px] text-zinc-500">
                  نتیجه‌ای پیدا نشد
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* --------------------------------------------------------- workspace footer */

const Footer: React.FC = () => {
  const { settings } = useAppSettings();
  return (
    <footer className="relative z-10 border-t border-white/[0.07] bg-[#040508] py-8">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-md">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <div>
              <span className="block text-[13px] font-bold text-zinc-100">
                آزمایشگاه موشن و تایپوگرافی فارسی
              </span>
              <span className="block font-nastaliq text-[18px] leading-[2.3] text-[color:var(--accent)]">
                {FOOTER_COUPLET}
              </span>
            </div>
          </div>
          <p className="mt-2.5 text-[11.5px] leading-relaxed text-zinc-400">
            پلتفرم رایگان، متن‌باز و <span className="font-numeric">۶۰</span> فریم بر ثانیه برای
            مهندسی رابط‌های فارسی:{" "}
            <span className="font-numeric">{faCount(TOOLKIT_STATS.fonts)}</span> فونت اصیل، فیزیک
            فنر مرتبهٔ دوم،{" "}
            <span className="font-numeric">{faCount(TOOLKIT_STATS.components)}</span> کامپوننت،{" "}
            <span className="font-numeric">{faCount(TOOLKIT_STATS.shaders)}</span> شیدر WebGL و{" "}
            <span className="font-numeric">{faCount(TOOLKIT_STATS.sounds)}</span> صدای رویه‌ای Web
            Audio — کاملاً محلی در مرورگر شما.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-10 gap-y-2 sm:grid-cols-3">
          {ROUTES.slice(1).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                if (settings.sound) soundEngine.playTick(0.9);
                navigate(r.path);
              }}
              className="flex items-center gap-1.5 text-start text-[11.5px] text-zinc-400 transition-colors hover:text-[color:var(--accent)]"
            >
              <span className="text-[10px]" style={{ color: r.accent }}>
                {r.glyph}
              </span>
              <span>{r.labelFa}</span>
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-3.5 text-[10.5px] text-zinc-500">
          <p className="font-bold text-zinc-300">شناسنامهٔ مهندسی</p>
          <p className="mt-1">React 18 · Tailwind v4 · Motion · WebGL · Web Audio</p>
          <p className="mt-1">پالت ۶۰-۳۰-۱۰ OKLCH · ضد کشیدگی پنل‌های OLED</p>
        </div>
      </div>
    </footer>
  );
};

/* ------------------------------------------------------------------- shell */

const PAGE_ENTER: Record<string, { from: Record<string, string | number>; duration: number }> = {
  home: { from: { opacity: 0, y: 10 }, duration: 0.36 },
  dashboard: { from: { opacity: 0, y: 16, scale: 0.995 }, duration: 0.34 },
  fonts: { from: { opacity: 0, y: 12 }, duration: 0.36 },
  motion: { from: { opacity: 0, scale: 0.985, y: 14 }, duration: 0.36 },
  components: { from: { opacity: 0, x: 18 }, duration: 0.34 },
  sounds: { from: { opacity: 0, scale: 0.99, y: 12 }, duration: 0.35 },
  skills: { from: { opacity: 0, y: -12 }, duration: 0.35 },
  engines: { from: { opacity: 0, y: 14 }, duration: 0.38 },
  ai: { from: { opacity: 0, scale: 0.992, y: 12 }, duration: 0.36 },
};

const STUDIO_ROUTES = new Set([
  "fonts",
  "motion",
  "components",
  "sounds",
  "skills",
  "engines",
  "ai",
]);

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { route, path } = useRouter();
  const { settings } = useAppSettings();
  const [sidebarUi, setSidebarUi] = usePersisted("sidebar-ui", { collapsed: false });
  const [utilityOpen, setUtilityOpen] = useState<UtilityPopover>(null);
  const [cmdOpen, setCmdOpen] = useState(false);

  const isLanding = route === "home" && path === "/";
  const isStudio = STUDIO_ROUTES.has(route);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
        setUtilityOpen(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setUtilityOpen(null);
  }, [route]);

  const bgWallpaper = useMemo(() => {
    if (settings.accent === "turquoise" || settings.accent === "emerald") {
      return publicUrl("/backgrounds/emerald-turquoise-aurora.jpg");
    }
    if (settings.accent === "violet" || settings.accent === "rose") {
      return publicUrl("/backgrounds/amethyst-horizon-silk.jpg");
    }
    return publicUrl("/backgrounds/nebula-lapis-gold.jpg");
  }, [settings.accent]);

  const pageAnim = PAGE_ENTER[route] ?? { from: { opacity: 0, y: 8 }, duration: 0.22 };

  return (
    <div
      dir="rtl"
      className={cn(
        "relative bg-[#05060A] text-zinc-100",
        isStudio && !isLanding ? "desk:h-[100dvh] desk:overflow-hidden" : "min-h-screen"
      )}
    >
      {/* Color-Psychology 60-30-10 Atmospheric Backdrop */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-[0.17] transition-[background-image,opacity] duration-700"
          style={{ backgroundImage: `url("${bgWallpaper}")` }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(85% 65% at 50% 0%, transparent 15%, rgba(5, 6, 10, 0.88) 85%, #05060A 100%)",
          }}
        />
      </div>

      {/* Skip to content button */}
      <button
        type="button"
        onClick={() => document.getElementById("main")?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-3 focus:z-[95] focus:rounded-lg focus:bg-[color:var(--accent)] focus:px-3 focus:py-2 focus:text-[12px] focus:font-bold focus:text-black"
      >
        پرش به محتوا
      </button>

      {isLanding ? (
        <motion.main
          id="main"
          data-route={route}
          data-path={path}
          tabIndex={-1}
          key={route}
          initial={pageAnim.from}
          animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
          transition={{ duration: pageAnim.duration, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 min-h-screen w-full"
        >
          {children}
        </motion.main>
      ) : (
        <div
          className={cn(
            "relative z-10 flex w-full",
            isStudio ? "desk:h-[100dvh] desk:overflow-hidden" : "min-h-screen"
          )}
        >
          <RightSidebar
            collapsed={sidebarUi.collapsed}
            onToggleCollapse={() => setSidebarUi({ collapsed: !sidebarUi.collapsed })}
            utilityOpen={utilityOpen}
            onToggleUtility={() =>
              setUtilityOpen((prev) => (prev === "appearance" ? null : "appearance"))
            }
            onOpenSearch={() => {
              setUtilityOpen(null);
              setCmdOpen(true);
            }}
          />

          <div
            className={cn(
              "flex min-w-0 flex-1 flex-col",
              isStudio && "desk:h-[100dvh] desk:overflow-hidden"
            )}
          >
            <motion.main
              id="main"
              data-route={route}
              data-path={path}
              tabIndex={-1}
              key={route}
              initial={pageAnim.from}
              animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
              transition={{ duration: pageAnim.duration, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "relative w-full min-w-0 flex-1",
                isStudio
                  ? "min-h-screen px-3 pb-10 pt-14 lg:pt-3 desk:h-[100dvh] desk:min-h-0 desk:overflow-hidden desk:px-5 desk:py-3"
                  : "mx-auto max-w-[1400px] px-3.5 pb-12 pt-16 sm:px-6 lg:pt-6"
              )}
            >
              {children}
            </motion.main>

            {!isStudio && <Footer />}
          </div>
        </div>
      )}

      <WorkspaceUtilityPanels
        open={utilityOpen}
        collapsed={sidebarUi.collapsed}
        onClose={() => setUtilityOpen(null)}
      />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
};
