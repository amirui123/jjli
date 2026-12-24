import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Code2, Download, HelpCircle, RotateCcw, Sparkles, X } from "lucide-react";
import { ALL_SOUND_RECIPES_MANIFEST } from "../data/soundsManifest";
import { DESIGNED_SOUNDS, SOUND_CATEGORY_LABEL } from "../data/soundLibrary";
import {
  soundEngine,
  audibleDuration,
  designFromLegacy,
  type PlayOptions,
  type SoundItem,
} from "../engines/soundEngine";
import { usePersisted } from "../lib/store";
import { saveBlob, saveKit } from "../lib/download";
import { Badge, CodeBlock, CopyButton, Panel, SearchField, cn } from "../ui/kit";
import { RotaryKnob } from "../ui/RotaryKnob";
import { DownloadButton } from "../ui/DownloadButton";
import { faNum } from "../lib/format";
import { useToast } from "../ui/Toast";

/* ------------------------------------------------------------------ catalog */

const LEGACY_ITEMS: SoundItem[] = ALL_SOUND_RECIPES_MANIFEST.map((r) => {
  const ratio = Math.abs(r.freqTo - r.freqFrom) / Math.max(r.freqFrom, 1);
  const category: SoundItem["category"] =
    r.duration > 1.6
      ? "air"
      : r.duration > 0.45
        ? "sweep"
        : r.hasNoise
          ? "impact"
          : ratio > 0.4
            ? "sweep"
            : "ui";
  return {
    id: r.id,
    nameFa: r.id.replace(/[-_]/g, " "),
    category,
    duration: r.duration,
    descFa: `رسیپی سینتز · ${r.freqFrom.toFixed(0)}→${r.freqTo.toFixed(0)}Hz`,
    tags: [r.hasNoise ? "noise" : "tone", r.duration > 1 ? "long" : "short"],
    design: designFromLegacy(r),
  };
});

export const SOUND_LIBRARY: SoundItem[] = [...DESIGNED_SOUNDS, ...LEGACY_ITEMS];

const CATEGORY_ORDER: (SoundItem["category"] | "all" | "long")[] = [
  "all",
  "ui",
  "impact",
  "sweep",
  "air",
  "texture",
  "cinematic",
  "notify",
  "long",
];

const seconds = (v: number) =>
  `${v < 1 ? faNum(Math.round(v * 1000)) + "ms" : faNum(v.toFixed(v < 10 ? 1 : 0)) + "s"}`;

const GUIDE_TOKENS = [
  "هر",
  "صدا",
  "بدون",
  "دانلود",
  "فایل",
  "صوتی",
  "و",
  "در",
  "لحظه",
  "توسط",
  "نودهای",
  "زندهٔ",
  "Web Audio",
  "مرورگر",
  "ساخته",
  "می‌شود؛",
  "پیچ‌های",
  "چرخان",
  "را",
  "تنظیم",
  "کنید،",
  "خروجی",
  "WAV",
  "بگیرید",
  "یا",
  "کد",
  "آماده",
  "را",
  "مستقیماً",
  "در",
  "پروژه",
  "اجرا",
  "کنید.",
];

/* ----------------------------------------------------------------- settings */

interface SoundSettings extends PlayOptions {
  stretch: number;
  noise: boolean;
  autoPreview: boolean;
  reverbMix: number;
  stereoPan: number;
  harmonicBoost: number;
  euclidPulses: number;
  euclidSteps: number;
  bpm: number;
}

const DEFAULT: SoundSettings = {
  pitch: 1,
  gain: 1,
  cutoff: 1,
  stretch: 1,
  noise: false,
  autoPreview: true,
  reverbMix: 0.28,
  stereoPan: 0,
  harmonicBoost: 1,
  euclidPulses: 5,
  euclidSteps: 8,
  bpm: 116,
};

/* ------------------------------------------------------------- custom SVGs */

/** Bespoke animated SVG emblem for Sound Studio header. */
const SoundStudioLogo: React.FC<{ active?: boolean }> = ({ active = false }) => {
  const reduced = useReducedMotion();
  return (
    <span
      aria-hidden
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-400/35 bg-gradient-to-b from-rose-400/15 via-rose-500/5 to-transparent shadow-[0_0_24px_-8px_rgba(194,118,108,0.85)]"
    >
      <svg viewBox="0 0 36 36" fill="none" className="h-6 w-6 overflow-visible">
        {[11, 16, 21, 26].map((x, idx) => {
          const rest = idx % 2 === 0 ? 12 : 18;
          return (
            <motion.line
              key={x}
              x1={x}
              x2={x}
              y1={18 - rest / 2}
              y2={18 + rest / 2}
              stroke={idx % 2 === 0 ? "#FB7185" : "#D4AF63"}
              strokeWidth="2.4"
              strokeLinecap="round"
              animate={
                reduced ? undefined : active ? { scaleY: [0.65, 1.3, 0.8, 1] } : { scaleY: 1 }
              }
              transition={{ duration: 0.55, delay: idx * 0.06 }}
              style={{ originY: "18px" }}
            />
          );
        })}
      </svg>
    </span>
  );
};

/** Tiny custom animated morphing Play/Pause SVG glyph. */
const TinyPlayPauseSvg: React.FC<{ playing: boolean }> = ({ playing }) => (
  <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 overflow-visible" aria-hidden="true">
    {playing ? (
      <>
        <motion.rect
          initial={{ scaleY: 0.4, opacity: 0.5 }}
          animate={{ scaleY: 1, opacity: 1 }}
          x="5.5"
          y="4.5"
          width="3"
          height="11"
          rx="1.2"
          fill="currentColor"
        />
        <motion.rect
          initial={{ scaleY: 0.4, opacity: 0.5 }}
          animate={{ scaleY: 1, opacity: 1 }}
          x="11.5"
          y="4.5"
          width="3"
          height="11"
          rx="1.2"
          fill="currentColor"
        />
      </>
    ) : (
      <motion.path
        initial={{ scale: 0.85 }}
        animate={{ scale: 1 }}
        d="M6.5 4.6C6.5 3.9 7.3 3.5 7.9 3.9L15.7 9.3C16.2 9.7 16.2 10.4 15.7 10.8L7.9 16.2C7.3 16.6 6.5 16.2 6.5 15.5V4.6Z"
        fill="currentColor"
      />
    )}
  </svg>
);

/* ---------------------------------------------------------------- waveform */

const Waveform: React.FC<{
  item: SoundItem;
  options: PlayOptions;
  version: number;
  progress: number;
  playing: boolean;
}> = ({ item, options, version, progress, playing }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [boxWidth, setBoxWidth] = useState(0);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const measure = () => setBoxWidth(canvas.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let alive = true;
    setPeaks(null);
    const id = window.setTimeout(() => {
      soundEngine
        .renderDesign(item.design, options)
        .then((buffer) => {
          if (!alive || !buffer) return;
          const data = buffer.getChannelData(0);
          const buckets = 160;
          const size = Math.floor(data.length / buckets) || 1;
          const out: number[] = [];
          for (let b = 0; b < buckets; b++) {
            let peak = 0;
            const from = b * size;
            for (let i = from; i < Math.min(from + size, data.length); i++) {
              const v = Math.abs(data[i]);
              if (v > peak) peak = v;
            }
            out.push(peak);
          }
          const max = Math.max(...out, 0.001);
          setPeaks(out.map((v) => v / max));
        })
        .catch(() => setPeaks([]));
    }, 100);
    return () => {
      alive = false;
      window.clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, options.pitch, options.gain, options.cutoff, options.stretch, version]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w < 2 || h < 2) return;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const accent =
      getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#FB7185";
    const mid = h / 2;

    if (!peaks) {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.font = "10px ui-monospace, monospace";
      ctx.fillText("در حال رندر شکل موج…", 8, mid);
      return;
    }
    if (peaks.length === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.font = "10px ui-monospace, monospace";
      ctx.fillText("پیش‌نمایش موج در این مرورگر در دسترس نیست", 8, mid);
      return;
    }

    const barW = w / peaks.length;
    peaks.forEach((p, i) => {
      const ratio = i / peaks.length;
      const lit = playing && ratio <= progress;
      const amp = Math.max(0.06, p) * (h * 0.42);
      ctx.save();
      if (lit) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = 12;
        ctx.fillStyle = "#FFF1F2";
        ctx.globalAlpha = 0.98;
      } else {
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.24 + p * 0.42;
      }
      ctx.beginPath();
      const bx = i * barW;
      const bw = Math.max(barW - 1.2, 1.4);
      ctx.roundRect?.(bx, mid - amp, bw, amp * 2, bw / 2);
      if (!ctx.roundRect) ctx.rect(bx, mid - amp, bw, amp * 2);
      ctx.fill();
      ctx.restore();
    });

    if (playing && progress > 0 && progress < 1) {
      const px = w * progress;
      const grad = ctx.createLinearGradient(px - 22, 0, px + 8, 0);
      grad.addColorStop(0, "transparent");
      grad.addColorStop(0.75, `${accent}55`);
      grad.addColorStop(1, "rgba(255,255,255,0.9)");
      ctx.fillStyle = grad;
      ctx.fillRect(Math.max(0, px - 22), 2, 24, h - 4);
    }
  }, [peaks, boxWidth, progress, playing]);

  return (
    <canvas
      ref={ref}
      className="h-[72px] w-full sm:h-[80px] desk:h-[118px]"
      aria-label="شکل موج"
      role="img"
    />
  );
};

/* ----------------------------------------------------------- dialog a11y */

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useDialogFocus(
  open: boolean,
  dialogRef: React.RefObject<HTMLElement | null>,
  onClose: () => void
) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      wasOpenRef.current = true;
      triggerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;

      const raf = requestAnimationFrame(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => !el.hasAttribute("hidden") && el.getAttribute("aria-hidden") !== "true");
        (focusables[0] ?? dialog).focus();
      });

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          onClose();
          return;
        }
        if (e.key === "Tab") {
          const dialog = dialogRef.current;
          if (!dialog) return;
          const list = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
            (el) => !el.hasAttribute("hidden") && el.getAttribute("aria-hidden") !== "true"
          );
          if (list.length === 0) {
            e.preventDefault();
            dialog.focus();
            return;
          }
          const first = list[0];
          const last = list[list.length - 1];
          if (e.shiftKey) {
            if (document.activeElement === first || !dialog.contains(document.activeElement)) {
              e.preventDefault();
              last.focus();
            }
          } else if (document.activeElement === last || !dialog.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      };

      window.addEventListener("keydown", onKeyDown, true);
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("keydown", onKeyDown, true);
      };
    }

    if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      const target = triggerRef.current;
      triggerRef.current = null;
      if (target && target.isConnected) {
        requestAnimationFrame(() => target.focus());
      }
    }
    return undefined;
  }, [open, dialogRef, onClose]);
}

/* ------------------------------------------------------------------ studio */

export const SoundStudio: React.FC = () => {
  const [s, set, reset] = usePersisted<SoundSettings>("studio-sounds", DEFAULT);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof CATEGORY_ORDER)[number]>("all");
  const [pick, setPick] = usePersisted<{ id: string }>("studio-sounds-pick", {
    id: SOUND_LIBRARY[0]?.id ?? "",
  });
  const selectedId = SOUND_LIBRARY.some((r) => r.id === pick.id)
    ? pick.id
    : (SOUND_LIBRARY[0]?.id ?? "");

  const [version, setVersion] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seqPlaying, setSeqPlaying] = useState(false);
  const [seqStep, setSeqStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const [jsonOpen, setJsonOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [dlMenuOpen, setDlMenuOpen] = useState(false);
  const [headerHover, setHeaderHover] = useState(false);
  const [mobileTab, setMobileTab] = useState<"stage" | "settings" | "list">("stage");

  const playTimer = useRef<number | null>(null);
  const progressTimer = useRef<number | null>(null);
  const interacted = useRef(false);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const dlMenuRef = useRef<HTMLDivElement | null>(null);
  const backgroundRef = useRef<HTMLDivElement | null>(null);
  const guideDialogRef = useRef<HTMLElement | null>(null);
  const jsonDialogRef = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion();
  const toast = useToast();

  const selected = SOUND_LIBRARY.find((r) => r.id === selectedId) ?? SOUND_LIBRARY[0];

  const closeGuide = useCallback(() => setGuideOpen(false), []);
  const closeJson = useCallback(() => setJsonOpen(false), []);

  useDialogFocus(guideOpen, guideDialogRef, closeGuide);
  useDialogFocus(jsonOpen, jsonDialogRef, closeJson);

  useEffect(() => {
    const bg = backgroundRef.current;
    if (!bg || !("inert" in bg)) return;
    bg.inert = guideOpen || jsonOpen;
    return () => {
      bg.inert = false;
    };
  }, [guideOpen, jsonOpen]);

  useEffect(() => {
    if (!dlMenuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (dlMenuRef.current && !dlMenuRef.current.contains(e.target as Node)) {
        setDlMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [dlMenuOpen]);

  const setSelectedId = useCallback(
    (id: string) => {
      setPick({ id });
      setElapsed(0);
      const card = scrollerRef.current?.querySelector<HTMLElement>(`[data-sound-id="${id}"]`);
      card?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    },
    [setPick]
  );

  const options: PlayOptions = useMemo(
    () => ({
      pitch: s.pitch,
      gain: s.gain,
      cutoff: s.cutoff,
      stretch: s.stretch,
      noise: s.noise ? true : undefined,
    }),
    [s.pitch, s.gain, s.cutoff, s.stretch, s.noise]
  );

  const customizedDesign = useMemo(() => {
    const panShift = s.stereoPan ?? 0;
    const harmScale = s.harmonicBoost ?? 1;
    const revMix = s.reverbMix ?? 0.28;
    return {
      ...selected.design,
      reverb:
        revMix > 0
          ? {
              decay: selected.design.reverb?.decay ?? 1.2,
              mix: revMix,
            }
          : undefined,
      layers: selected.design.layers.map((layer, idx) => ({
        ...layer,
        pan: Math.max(-1, Math.min(1, (layer.pan ?? 0) + panShift)),
        gain: idx > 0 ? (layer.gain ?? 0.5) * harmScale : layer.gain,
      })),
    };
  }, [selected.design, s.stereoPan, s.harmonicBoost, s.reverbMix]);

  const euclidPattern = useMemo(() => {
    const steps = Math.max(4, s.euclidSteps ?? 8);
    const pulses = Math.max(1, Math.min(steps, s.euclidPulses ?? 5));
    const arr: boolean[] = [];
    for (let i = 0; i < steps; i++) arr.push((i * pulses) % steps < pulses);
    return arr;
  }, [s.euclidPulses, s.euclidSteps]);

  useEffect(() => {
    if (!seqPlaying) return;
    const intervalMs = Math.max(90, Math.round(60000 / (s.bpm ?? 116) / 2));
    const id = window.setInterval(() => {
      setSeqStep((prev) => {
        const next = (prev + 1) % euclidPattern.length;
        if (euclidPattern[next]) {
          soundEngine.playDesign(customizedDesign, {
            ...options,
            pitch: (options.pitch ?? 1) * (next === 0 ? 1.2 : 1),
            force: true,
          });
        }
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [seqPlaying, s.bpm, euclidPattern, customizedDesign, options]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return SOUND_LIBRARY.filter((r) => {
      const haystack = `${r.id} ${r.nameFa} ${r.descFa} ${r.tags.join(" ")}`.toLowerCase();
      const matchTerm = !term || haystack.includes(term);
      const matchCat = cat === "all" ? true : cat === "long" ? r.duration >= 5 : r.category === cat;
      return matchTerm && matchCat;
    });
  }, [q, cat]);

  const countFor = (c: (typeof CATEGORY_ORDER)[number]) =>
    c === "all"
      ? SOUND_LIBRARY.length
      : c === "long"
        ? SOUND_LIBRARY.filter((r) => r.duration >= 5).length
        : SOUND_LIBRARY.filter((r) => r.category === c).length;

  /** 3D proximity / perspective depth coverflow on horizontal Sound Library carousel */
  const syncHorizontalDepth = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>("[data-sound-id]");
    if (reduced) {
      for (const card of cards) {
        card.style.transform = "";
        card.style.opacity = "";
      }
      return;
    }
    const containerRect = el.getBoundingClientRect();
    if (containerRect.width <= 0) return;
    const center = containerRect.left + containerRect.width / 2;
    const halfW = containerRect.width * 0.52;
    for (const card of cards) {
      const r = card.getBoundingClientRect();
      if (r.right < containerRect.left - 80 || r.left > containerRect.right + 80) {
        card.style.transform = "";
        card.style.opacity = "";
        continue;
      }
      const cardCenter = r.left + r.width / 2;
      const dist = Math.min(1, Math.abs(cardCenter - center) / halfW);
      const scale = (1 - dist * 0.14).toFixed(3);
      const opacity = (1 - dist * 0.44).toFixed(3);
      const ty = (dist * 4).toFixed(1);
      card.style.transform = `translate3d(0, ${ty}px, 0) scale(${scale})`;
      card.style.opacity = opacity;
    }
  }, [reduced]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    let raf = 0;
    const onScrollOrResize = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(syncHorizontalDepth);
    };
    syncHorizontalDepth();
    el.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [filtered, syncHorizontalDepth]);

  const stopTimers = () => {
    if (playTimer.current) window.clearTimeout(playTimer.current);
    if (progressTimer.current) window.clearInterval(progressTimer.current);
    playTimer.current = null;
    progressTimer.current = null;
  };

  const stop = () => {
    soundEngine.stopAll();
    stopTimers();
    setPlaying(false);
    setElapsed(0);
  };

  const play = (item: SoundItem = selected) => {
    interacted.current = true;
    stopTimers();
    const designToPlay = item.id === selected.id ? customizedDesign : item.design;
    const ok = soundEngine.playDesign({ ...designToPlay }, { ...options, force: true });
    if (!ok) {
      toast.push("پخش ممکن نشد", {
        desc: "مرورگر اجازه صدا نداد — یک‌بار روی صفحه کلیک کن",
        tone: "error",
      });
      return;
    }
    const total = Math.max(0.14, audibleDuration(designToPlay, options));
    setPlaying(true);
    setElapsed(0);
    const started = performance.now();
    progressTimer.current = window.setInterval(() => {
      const t = (performance.now() - started) / 1000 / total;
      setElapsed(Math.min(1, t));
    }, 30);
    playTimer.current = window.setTimeout(
      () => {
        setPlaying(false);
        setElapsed(0);
        stopTimers();
      },
      total * 1000 + 120
    );
  };

  useEffect(
    () => () => {
      stopTimers();
      soundEngine.stopAll();
    },
    []
  );

  useEffect(() => {
    if (!s.autoPreview || !interacted.current) return;
    const id = window.setTimeout(() => play(selected), 180);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, s.pitch, s.gain, s.cutoff, s.stretch, s.noise]);

  const downloadWav = async () => {
    setDlMenuOpen(false);
    try {
      const blob = await soundEngine.renderDesignWav(customizedDesign, options);
      if (blob.size < 100) return false;
      saveBlob(blob, `${selected.id}.wav`);
      return true;
    } catch {
      toast.push("رندر WAV ناموفق بود", { tone: "error" });
      return false;
    }
  };

  const downloadKit = async () => {
    setDlMenuOpen(false);
    const wav = await soundEngine.renderDesignWav(customizedDesign, options).catch(() => null);
    return saveKit(`rtl-sound-${selected.id}`, [
      ...(wav ? [{ name: `${selected.id}.wav`, content: wav }] : []),
      {
        name: "design.json",
        content: JSON.stringify({ ...selected, design: customizedDesign, options }, null, 2),
      },
      {
        name: "usage.tsx",
        content: `import { soundEngine } from "@/engines/soundEngine";\n\nconst design = ${JSON.stringify(customizedDesign, null, 2)};\nconst options = ${JSON.stringify(options, null, 2)};\nsoundEngine.playDesign(design, options);`,
      },
    ]);
  };

  /* ---------------------------------------------------------------- rails */

  const stage = (
    <Panel
      padded={false}
      className="flex flex-col overflow-visible rounded-[24px] border-white/[0.1] bg-gradient-to-b from-[#101119]/95 to-[#07080E]/95 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.96)] desk:h-full"
    >
      {/* Top Row: Play Glyph + Custom Font Title + Unified Download Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <motion.button
            type="button"
            whileHover={reduced ? undefined : { scale: 1.07 }}
            whileTap={reduced ? undefined : { scale: 0.92 }}
            onClick={() => (playing ? stop() : play())}
            aria-pressed={playing}
            aria-label={playing ? "توقف پخش" : "پخش صدا"}
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all",
              playing
                ? "border-rose-400 bg-rose-500 text-white shadow-[0_0_24px_rgba(194,118,108,0.75)]"
                : "border-rose-400/50 bg-rose-400/15 text-rose-300 hover:bg-rose-400/25 hover:text-white"
            )}
          >
            <TinyPlayPauseSvg playing={playing} />
          </motion.button>

          <h2 className="font-hasti truncate text-[18px] font-extrabold leading-snug text-white sm:text-[20px]">
            {selected.nameFa}
          </h2>
        </div>

        {/* Single Compact Download Menu Button */}
        <div ref={dlMenuRef} className="relative">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTick(1);
              setDlMenuOpen((o) => !o);
            }}
            aria-expanded={dlMenuOpen}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.05] px-3 text-[11px] font-bold text-zinc-200 transition-colors hover:border-rose-400/45 hover:bg-rose-400/15 hover:text-white"
          >
            <Download className="h-3.5 w-3.5 text-rose-300" />
            <span>دانلود</span>
            <ChevronDown
              className={cn("h-3 w-3 transition-transform", dlMenuOpen && "rotate-180")}
            />
          </button>

          <AnimatePresence>
            {dlMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className="absolute end-0 top-10 z-40 w-44 space-y-1 rounded-xl border border-white/[0.14] bg-[#0B0E17]/98 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.95)] backdrop-blur-xl"
              >
                <button
                  type="button"
                  onClick={downloadWav}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[11px] font-semibold text-zinc-200 transition-colors hover:bg-rose-400/15 hover:text-white"
                >
                  <span>فایل صوتی WAV</span>
                  <span className="font-mono text-[9.5px] text-zinc-400">.wav</span>
                </button>
                <button
                  type="button"
                  onClick={downloadKit}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[11px] font-semibold text-zinc-200 transition-colors hover:bg-rose-400/15 hover:text-white"
                >
                  <span>کیت کامل + کد</span>
                  <span className="font-mono text-[9.5px] text-zinc-400">.zip</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Glowing Illuminated Audio Waveform Visualizer */}
      <div className="relative flex flex-1 flex-col justify-center overflow-hidden bg-[#06070B] px-4 py-3">
        <div
          className="pointer-events-none absolute inset-0 opacity-75"
          style={{
            background:
              "radial-gradient(60% 110% at 50% 50%, rgba(194,118,108,0.12), transparent 72%)",
          }}
        />
        <div className="relative">
          <Waveform
            item={selected}
            options={options}
            version={version}
            progress={elapsed}
            playing={playing}
          />
        </div>
        <div className="relative mt-2 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
          <span className="truncate">{selected.descFa}</span>
          <span className="font-numeric shrink-0 text-zinc-500">
            {SOUND_CATEGORY_LABEL[selected.category]} · {seconds(selected.duration)}
          </span>
        </div>
      </div>

      {/* Sleek Single-Line Compact Inline Action Pill Strip */}
      <div className="flex h-9 items-center gap-1.5 rounded-b-[24px] border-t border-white/[0.06] bg-white/[0.02] px-3">
        <button
          type="button"
          aria-pressed={s.autoPreview}
          title="پیش‌شنود خودکار: پخش آنی هنگام انتخاب صدای جدید"
          onClick={() => {
            soundEngine.playTick(1);
            set({ autoPreview: !s.autoPreview });
          }}
          className={cn(
            "inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-full border px-2.5 text-[10.5px] font-semibold transition-colors",
            s.autoPreview
              ? "border-rose-400/45 bg-rose-400/15 text-rose-200"
              : "border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
          )}
        >
          <span
            aria-hidden
            className={cn(
              "h-1.5 w-1.5 shrink-0 rounded-full",
              s.autoPreview ? "bg-rose-400 shadow-[0_0_8px_#FB7185]" : "bg-zinc-600"
            )}
          />
          <span className="truncate">پیش‌شنود خودکار</span>
        </button>

        <button
          type="button"
          aria-pressed={s.noise}
          title="افزودن بافت نویز: افزایش حس مکانیکی برای کلیک‌ها"
          onClick={() => {
            soundEngine.playTick(1);
            set({ noise: !s.noise });
          }}
          className={cn(
            "inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-full border px-2.5 text-[10.5px] font-semibold transition-colors",
            s.noise
              ? "border-amber-400/45 bg-amber-400/15 text-amber-200"
              : "border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
          )}
        >
          <span
            aria-hidden
            className={cn(
              "h-1.5 w-1.5 shrink-0 rounded-full",
              s.noise ? "bg-amber-400 shadow-[0_0_8px_#D4AF63]" : "bg-zinc-600"
            )}
          />
          <span className="truncate">افزودن بافت نویز</span>
        </button>

        <button
          type="button"
          title="رندر دوباره شکل موج و پخش مجدد صدا"
          onClick={() => {
            setVersion((v) => v + 1);
            play();
          }}
          className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 text-[10.5px] font-semibold text-zinc-200 transition-colors hover:border-rose-400/40 hover:bg-rose-400/10 hover:text-white"
        >
          <RotateCcw className="h-3 w-3 shrink-0 text-rose-300" />
          <span className="truncate">رندر دوباره شکل موج</span>
        </button>
      </div>

      {/* Live UI Scenario Test Pads & Instant Code Copy (fills desk:col-span-5 cleanly with zero scroll) */}
      <div className="space-y-2 border-t border-white/[0.06] bg-gradient-to-b from-[#090B12] to-[#06070B] px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2 text-[10.5px]">
          <span className="font-bold text-zinc-200">آزمون زنده در سناریوهای رابط</span>
          <span className="font-numeric text-[10px] text-zinc-400">
            {seconds(audibleDuration(customizedDesign, options))} · پژواک{" "}
            {faNum(Math.round((s.reverbMix ?? 0.28) * 100))}%
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 desk:grid-cols-2">
          {[
            {
              label: "کلیک دکمه",
              hint: "زیر و سریع",
              pitchMul: 1.15,
              gainMul: 0.85,
              cutoffMul: 1.25,
              stretchMul: 0.72,
              accent: "#FB7185",
            },
            {
              label: "باز کردن کشو",
              hint: "نرم و گرم",
              pitchMul: 0.82,
              gainMul: 0.9,
              cutoffMul: 0.75,
              stretchMul: 1.2,
              accent: "#6E9BB5",
            },
            {
              label: "تأیید موفق",
              hint: "شفاف و روشن",
              pitchMul: 1.28,
              gainMul: 1,
              cutoffMul: 1.45,
              stretchMul: 0.95,
              accent: "#5FA882",
            },
            {
              label: "اعلان هشدار",
              hint: "بم و فشرده",
              pitchMul: 0.68,
              gainMul: 1.05,
              cutoffMul: 0.6,
              stretchMul: 1.08,
              accent: "#D4AF63",
            },
          ].map((pad) => (
            <motion.button
              key={pad.label}
              type="button"
              whileTap={reduced ? undefined : { scale: 0.95 }}
              onClick={() => {
                interacted.current = true;
                const ok = soundEngine.playDesign(
                  { ...customizedDesign },
                  {
                    ...options,
                    pitch: Math.max(0.4, Math.min(2.4, (s.pitch ?? 1) * pad.pitchMul)),
                    gain: Math.max(0.1, Math.min(2.2, (s.gain ?? 1) * pad.gainMul)),
                    cutoff: Math.max(0.2, Math.min(3, (s.cutoff ?? 1) * pad.cutoffMul)),
                    stretch: Math.max(0.4, Math.min(2.5, s.stretch * pad.stretchMul)),
                    force: true,
                  }
                );
                if (!ok) {
                  toast.push("پخش ممکن نشد", { tone: "error" });
                }
              }}
              className="group flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-2.5 py-2 text-start transition-colors hover:border-white/25 hover:bg-white/[0.05]"
            >
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-bold text-zinc-100">
                  {pad.label}
                </span>
                <span className="block truncate text-[9.5px] text-zinc-500">{pad.hint}</span>
              </span>
              <span
                aria-hidden
                className="h-2 w-2 shrink-0 rounded-full transition-transform group-hover:scale-125"
                style={{ backgroundColor: pad.accent, boxShadow: `0 0 8px ${pad.accent}88` }}
              />
            </motion.button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <CopyButton
            compact
            label="کپی هوک React"
            text={`const playUiSound = () => soundEngine.playDesign(${JSON.stringify(customizedDesign)}, ${JSON.stringify(options)});`}
          />
          <CopyButton
            compact
            label="کپی JSON طراحی"
            text={JSON.stringify({ id: selected.id, options, design: customizedDesign }, null, 2)}
          />
        </div>
      </div>
    </Panel>
  );

  const settings = (
    <div className="space-y-2.5">
      {/* Main DAW Circular Rotary Knob Mix Rack */}
      <Panel
        title="میکسر و فضاسازی دایره‌ای"
        subtitle="هر پیچ را عمودی بکشید — تغییر زنده روی صدا و WAV"
        padded={false}
      >
        <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4">
          <RotaryKnob
            label="زیر و بمی (Pitch)"
            value={s.pitch ?? 1}
            min={0.5}
            max={2}
            step={0.01}
            defaultValue={1}
            accent="#FB7185"
            size="sm"
            onChange={(v) => set({ pitch: v })}
          />
          <RotaryKnob
            label="بلندی (Gain)"
            value={s.gain ?? 1}
            min={0}
            max={2}
            step={0.01}
            defaultValue={1}
            accent="#FB7185"
            size="sm"
            onChange={(v) => set({ gain: v })}
          />
          <RotaryKnob
            label="فیلتر (Cutoff)"
            value={s.cutoff ?? 1}
            min={0.2}
            max={3}
            step={0.01}
            defaultValue={1}
            accent="#FB7185"
            size="sm"
            onChange={(v) => set({ cutoff: v })}
          />
          <RotaryKnob
            label="کشش زمان"
            value={s.stretch}
            min={0.5}
            max={2.5}
            step={0.01}
            defaultValue={1}
            accent="#FB7185"
            size="sm"
            onChange={(v) => set({ stretch: v })}
          />
          <RotaryKnob
            label="پژواک فضایی"
            value={Math.round((s.reverbMix ?? 0.28) * 100)}
            min={0}
            max={95}
            step={5}
            defaultValue={28}
            unit="%"
            accent="#D4AF63"
            size="sm"
            onChange={(v) => set({ reverbMix: v / 100 })}
          />
          <RotaryKnob
            label="پخش استریو"
            value={s.stereoPan ?? 0}
            min={-1}
            max={1}
            step={0.1}
            defaultValue={0}
            accent="#6E9BB5"
            size="sm"
            onChange={(v) => set({ stereoPan: v })}
          />
          <RotaryKnob
            label="هارمونیک"
            value={s.harmonicBoost ?? 1}
            min={0.2}
            max={2.2}
            step={0.1}
            defaultValue={1}
            accent="#9D8BBF"
            size="sm"
            onChange={(v) => set({ harmonicBoost: v })}
          />
        </div>
      </Panel>

      {/* Euclidean Rhythm Step Sequencer with Circular Rotary Knobs */}
      <Panel
        title={`سکوئنسر اقلیدسی E(${s.euclidPulses ?? 5}, ${s.euclidSteps ?? 8})`}
        subtitle="الگوی ریتم زنده با موتور سینتز"
        padded={false}
        actions={
          <button
            type="button"
            onClick={() => setSeqPlaying((v) => !v)}
            className={cn(
              "rounded-full px-3 py-1 text-[11px] font-bold transition-colors",
              seqPlaying
                ? "bg-amber-400 text-black shadow-[0_0_16px_rgba(251,191,36,0.6)]"
                : "border border-rose-400/45 bg-rose-400/15 text-rose-300 hover:bg-rose-400/25 hover:text-white"
            )}
          >
            {seqPlaying ? "توقف ریتم" : "اجرای ریتم"}
          </button>
        }
      >
        <div className="space-y-2.5 p-3">
          <div className="grid grid-cols-8 gap-1.5">
            {euclidPattern.map((hit, idx) => {
              const isCurrent = seqPlaying && seqStep === idx;
              return (
                <motion.div
                  key={idx}
                  animate={isCurrent ? { scale: 1.08 } : { scale: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  className={cn(
                    "relative flex h-7 items-center justify-center rounded-xl border font-mono text-[10px] transition-colors",
                    isCurrent
                      ? "border-amber-300 bg-amber-400 font-bold text-black shadow-[0_0_16px_rgba(251,191,36,0.8)]"
                      : hit
                        ? "border-rose-400/45 bg-rose-400/14 text-rose-300"
                        : "border-white/[0.06] bg-black/40 text-zinc-600"
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full transition-transform",
                      isCurrent
                        ? "scale-125 bg-black"
                        : hit
                          ? "bg-rose-400 shadow-[0_0_6px_rgba(194,118,108,0.8)]"
                          : "h-1 w-1 bg-zinc-600"
                    )}
                  />
                </motion.div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <RotaryKnob
              label="ضرب‌های فعال"
              value={s.euclidPulses ?? 5}
              min={1}
              max={s.euclidSteps ?? 8}
              step={1}
              defaultValue={5}
              accent="#D4AF63"
              size="sm"
              onChange={(v) => set({ euclidPulses: v })}
            />
            <RotaryKnob
              label="کل گام‌ها"
              value={s.euclidSteps ?? 8}
              min={4}
              max={16}
              step={1}
              defaultValue={8}
              accent="#D4AF63"
              size="sm"
              onChange={(v) =>
                set({ euclidSteps: v, euclidPulses: Math.min(s.euclidPulses ?? 5, v) })
              }
            />
            <RotaryKnob
              label="سرعت (BPM)"
              value={s.bpm ?? 116}
              min={60}
              max={180}
              step={2}
              defaultValue={116}
              unit="BPM"
              accent="#D4AF63"
              size="sm"
              onChange={(v) => set({ bpm: v })}
            />
          </div>
        </div>
      </Panel>
    </div>
  );

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (filtered.length === 0) return;
    let nextIdx = -1;
    // RTL inversion: ArrowLeft advances to next item, ArrowRight moves to previous item
    if (e.key === "ArrowLeft") nextIdx = Math.min(filtered.length - 1, idx + 1);
    else if (e.key === "ArrowRight") nextIdx = Math.max(0, idx - 1);
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = filtered.length - 1;
    if (nextIdx === -1) return;
    e.preventDefault();
    const target = filtered[nextIdx];
    if (!target) return;
    setSelectedId(target.id);
    scrollerRef.current
      ?.querySelector<HTMLButtonElement>(`[data-sound-id="${target.id}"]`)
      ?.focus();
  };

  /* Bottom Horizontal 3D Proximity-Depth Sound Library Strip */
  const list = (
    <Panel
      title="کتابخانه صدا"
      padded={false}
      actions={
        <Badge tone="accent" className="font-numeric">
          {filtered.length === SOUND_LIBRARY.length
            ? `${faNum(SOUND_LIBRARY.length)} افکت (نمایش کامل)`
            : `${faNum(filtered.length)} از ${faNum(SOUND_LIBRARY.length)} افکت`}
        </Badge>
      }
      className="overflow-hidden rounded-[22px]"
    >
      <div className="p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="w-full sm:w-64">
            <SearchField value={q} onChange={setQ} placeholder="جستجوی افکت صوتی…" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_ORDER.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                aria-pressed={cat === c}
                className={cn(
                  "rounded-xl border px-2.5 py-1 text-[10.5px] font-medium transition-colors",
                  cat === c
                    ? "border-rose-400/50 bg-rose-400/15 text-white"
                    : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                )}
              >
                {c === "all" ? "همه" : c === "long" ? "بلند" : SOUND_CATEGORY_LABEL[c]}{" "}
                <span className="font-numeric ms-1 opacity-60">{faNum(countFor(c))}</span>
              </button>
            ))}
          </div>
        </div>

        <div role="region" aria-roledescription="carousel" aria-label="کتابخانه افکت‌های صوتی">
          <p className="sr-only" aria-live="polite">
            {`صدای انتخاب‌شده: ${selected.nameFa}، دسته ${SOUND_CATEGORY_LABEL[selected.category]}، مدت ${seconds(selected.duration)}`}
          </p>

          {filtered.length > 0 ? (
            <div
              ref={scrollerRef}
              dir="rtl"
              aria-label="کتابخانه صدا؛ با کلیدهای جهت‌نما یا اسکرول افقی پیمایش کنید"
              className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-6 py-1.5 studio-scroll"
              style={{
                scrollbarGutter: "stable",
                maskImage:
                  "linear-gradient(to right, transparent, #000 32px, #000 calc(100% - 32px), transparent)",
              }}
            >
              {filtered.map((item, idx) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-sound-id={item.id}
                    aria-pressed={active}
                    onKeyDown={(e) => handleCardKeyDown(e, idx)}
                    onClick={() => {
                      setSelectedId(item.id);
                      if (s.autoPreview) play(item);
                    }}
                    className={cn(
                      "group relative flex h-[60px] w-[144px] min-w-[144px] shrink-0 snap-center flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-2 text-center transition-colors duration-200 will-change-transform",
                      active
                        ? "border-rose-400/65 bg-gradient-to-b from-rose-400/[0.16] to-[#0A0C12] shadow-[0_14px_34px_-14px_rgba(194,118,108,0.75)]"
                        : "border-white/[0.07] bg-[#0B0E16]/85 hover:border-white/25 hover:bg-white/[0.05]"
                    )}
                  >
                    <span className="line-clamp-1 w-full text-[13px] font-bold text-zinc-100 group-hover:text-white">
                      {item.nameFa}
                    </span>
                    <span className="font-numeric text-[10px] text-zinc-400">
                      {SOUND_CATEGORY_LABEL[item.category]} · {seconds(item.duration)}
                    </span>
                    {active && (
                      <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-full bg-rose-400" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="py-5 text-center text-[11px] text-zinc-500">صدایی با این نام پیدا نشد</p>
          )}
        </div>
      </div>
    </Panel>
  );

  return (
    <div className="flex min-h-0 flex-col gap-2.5 desk:h-full">
      <div ref={backgroundRef} className="flex min-h-0 flex-1 flex-col gap-2.5">
        {/* Clean Minimal Sound Studio Header */}
        <header
          onMouseEnter={() => setHeaderHover(true)}
          onMouseLeave={() => setHeaderHover(false)}
          className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-gradient-to-l from-[#180E14]/92 via-[#090B13]/92 to-[#0A0C14]/92 px-4 py-2 shadow-[0_12px_36px_-22px_rgba(194,118,108,0.45)] backdrop-blur-xl"
        >
          <div className="flex min-w-0 items-center gap-3">
            <SoundStudioLogo active={headerHover || playing} />
            <h1 className="font-hasti truncate text-[20px] font-extrabold leading-snug text-white sm:text-[24px]">
              استودیو صدای رویه‌ای
            </h1>
          </div>

          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
            {/* Interactive Cinema Guide Button */}
            <motion.button
              type="button"
              whileHover={reduced ? undefined : { y: -2 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={() => {
                soundEngine.playTick(1.1);
                setGuideOpen((v) => !v);
              }}
              aria-expanded={guideOpen}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[11.5px] font-bold transition-colors",
                guideOpen
                  ? "border-amber-400/60 bg-amber-400/18 text-amber-200"
                  : "border-white/14 bg-white/[0.04] text-zinc-200 hover:border-amber-400/45 hover:text-white"
              )}
            >
              <HelpCircle className="h-3.5 w-3.5 text-amber-300" />
              <span>چطور استفاده کنم؟</span>
            </motion.button>

            {/* JSON Design Export Modal Button */}
            <motion.button
              type="button"
              whileHover={reduced ? undefined : { y: -2 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={() => {
                soundEngine.playTick(1);
                setJsonOpen(true);
              }}
              className="group inline-flex h-9 items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-400/12 px-3.5 text-[11.5px] font-bold text-rose-300 transition-colors hover:border-rose-300 hover:bg-rose-400/20 hover:text-white"
            >
              <Code2 className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-12" />
              <span>طراحی صدا (JSON)</span>
            </motion.button>

            <DownloadButton
              label="دانلود کتابخانه"
              filename="rtl-sound-library.json"
              onDownload={() => saveTextLibrary()}
              variant="outline"
            />

            <motion.button
              type="button"
              whileHover={reduced ? undefined : { rotate: -180 }}
              whileTap={reduced ? undefined : { scale: 0.9 }}
              transition={{ type: "spring", stiffness: 320, damping: 20 }}
              onClick={() => {
                reset();
                setVersion((v) => v + 1);
                soundEngine.playSnap();
              }}
              aria-label="بازنشانی تنظیمات"
              title="بازنشانی"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </header>

        {/* Mobile Tab Bar */}
        <nav
          aria-label="پنل‌های استودیو"
          className="sticky top-14 z-20 flex shrink-0 items-center gap-1 rounded-2xl border border-white/[0.09] bg-[#090B12]/95 p-1 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.95)] backdrop-blur-xl lg:top-2 desk:hidden"
        >
          {[
            { id: "stage", label: "پخش‌کننده" },
            { id: "settings", label: "میکسر و ریتم" },
            { id: "list", label: "کتابخانه صدا" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(tab.id as "stage" | "settings" | "list")}
              aria-pressed={mobileTab === tab.id}
              className={cn(
                "tap-target relative flex flex-1 items-center justify-center rounded-xl px-2.5 py-2 text-[11.5px] font-bold transition-all",
                mobileTab === tab.id
                  ? "bg-[color:var(--accent)]/15 text-white ring-1 ring-inset ring-[color:var(--accent)]/35"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Main Studio Grid: Compact Player Top-Right + DAW Rotary Mixer Left + Bottom 3D Sound Library Strip */}
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto studio-scroll">
          <div className="grid grid-cols-1 gap-2.5 desk:grid-cols-12">
            <section
              data-rail="stage"
              className={cn(
                "min-w-0 desk:col-span-5",
                mobileTab !== "stage" && "hidden desk:block"
              )}
            >
              {stage}
            </section>

            <section
              data-rail="settings"
              className={cn(
                "min-w-0 desk:col-span-7",
                mobileTab !== "settings" && "hidden desk:block"
              )}
            >
              {settings}
            </section>
          </div>

          <section
            data-rail="list"
            className={cn("min-w-0", mobileTab !== "list" && "hidden desk:block")}
          >
            {list}
          </section>
        </div>
      </div>

      {/* Cinema Flying Guide Overlay ("چطور استفاده کنم؟" flying from Top-Right) */}
      <AnimatePresence>
        {guideOpen && (
          <div
            className="fixed inset-0 z-[105] flex items-start justify-start bg-black/55 p-4 pt-20 backdrop-blur-sm sm:p-8 sm:pt-20"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setGuideOpen(false);
            }}
          >
            <motion.section
              ref={guideDialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="sound-guide-title"
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: 90, y: -36, scale: 0.92 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: 70, y: -24, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              className="w-full max-w-xl overflow-hidden rounded-[26px] border border-amber-400/35 bg-gradient-to-br from-[#14111B]/96 via-[#0A0C14]/98 to-[#07080E] p-6 shadow-[0_36px_110px_-20px_rgba(212,175,99,0.3)] backdrop-blur-2xl focus:outline-none"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-400/15 text-amber-300">
                    <Sparkles className="h-4.5 w-4.5" />
                  </span>
                  <h2 id="sound-guide-title" className="font-hasti text-[20px] text-white">
                    راهنمای سنتز رویه‌ای در مرورگر
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  aria-label="بستن راهنما"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Word-by-word kinetic text reveal */}
              <p className="flex flex-wrap gap-x-1.5 gap-y-1 text-[13.5px] leading-[1.9] text-zinc-200">
                {GUIDE_TOKENS.map((word, idx) => (
                  <motion.span
                    key={`${word}-${idx}`}
                    dir={word === "Web Audio" ? "ltr" : undefined}
                    initial={reduced ? undefined : { opacity: 0, y: 8, filter: "blur(4px)" }}
                    animate={reduced ? undefined : { opacity: 1, y: 0, filter: "blur(0px)" }}
                    transition={{ delay: Math.min(0.85, idx * 0.028), duration: 0.28 }}
                    className={cn(
                      "inline-block",
                      word === "Web Audio" && "font-semibold text-amber-300"
                    )}
                  >
                    {word}
                  </motion.span>
                ))}
              </p>

              <div className="mt-5 rounded-xl border border-white/[0.08] bg-black/55 p-3">
                <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-zinc-400">
                  <span>نمونه فراخوانی در React / TypeScript</span>
                  <CopyButton
                    text={`soundEngine.playDesign(item.design, { gain: ${s.gain?.toFixed(2) ?? 1}, pitch: ${s.pitch?.toFixed(2) ?? 1} });`}
                    label="کپی دستور"
                    compact
                  />
                </div>
                <pre dir="ltr" className="overflow-x-auto font-mono text-[11px] text-rose-200">
                  {`soundEngine.playDesign(item.design, { gain: ${s.gain?.toFixed(2) ?? 1}, pitch: ${s.pitch?.toFixed(2) ?? 1} });`}
                </pre>
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>

      {/* JSON Sound Design Modal */}
      <AnimatePresence>
        {jsonOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/72 p-3 backdrop-blur-md sm:p-6"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setJsonOpen(false);
            }}
          >
            <motion.section
              ref={jsonDialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="sound-json-title"
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="flex max-h-[min(88dvh,760px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-rose-400/30 bg-[#090B12] shadow-[0_32px_100px_-24px_rgba(0,0,0,0.96)] focus:outline-none"
            >
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[radial-gradient(100%_150%_at_100%_0%,rgba(194,118,108,0.14),transparent_70%)] px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-400/30 bg-rose-400/10 text-rose-300">
                    <Code2 className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="sound-json-title" className="text-[13px] font-bold text-zinc-100">
                      ساختار طراحی صدا (JSON)
                    </h2>
                    <p className="mt-0.5 text-[10.5px] text-zinc-400">
                      {selected.nameFa} · همان ساختار موتور سینتز
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setJsonOpen(false)}
                  aria-label="بستن پنجره JSON"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-2.5">
                <CopyButton
                  text={JSON.stringify({ ...customizedDesign, options }, null, 2)}
                  label="کپی JSON"
                />
                <DownloadButton
                  compact
                  variant="solid"
                  label="دانلود کیت صدا"
                  filename={`rtl-sound-${selected.id}.zip`}
                  onDownload={downloadKit}
                />
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 studio-scroll">
                <CodeBlock
                  code={JSON.stringify({ ...customizedDesign, options }, null, 2)}
                  language="json"
                  filename={`${selected.id}.json`}
                  maxLines={36}
                />
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

/** Exported as a helper so the download button in the header stays declarative. */
function saveTextLibrary() {
  const json = JSON.stringify({ total: SOUND_LIBRARY.length, sounds: SOUND_LIBRARY }, null, 2);
  saveBlob(new Blob([json], { type: "application/json" }), "rtl-sound-library.json");
  return true;
}

/** @alias */
export default SoundStudio;
