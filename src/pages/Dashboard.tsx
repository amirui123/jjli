import React, { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  Check,
  Compass,
  Gauge,
  Palette,
  Sparkles,
  Type,
  Volume2,
  VolumeX,
  Waves,
} from "lucide-react";
import { TOOLKIT_STATS } from "../data/toolkitStats";
import { DESIGN_LAB_PILLARS, DESIGN_LAB_TOTAL_FILES } from "../data/designLabManifest";
import { designLabFileUrl } from "../lib/designLabPath";
import { SHADERS } from "../engines/shaderLab";
import { navigate } from "../lib/router";
import { ACCENTS, useAppSettings, writePersisted } from "../lib/store";
import { faNum } from "../lib/format";
import { cn } from "../ui/kit";
import { soundEngine } from "../engines/soundEngine";

const SPRING_DECK = {
  type: "spring" as const,
  stiffness: 240,
  damping: 26,
  mass: 0.78,
};

type TelemetryChartKind = "pillars" | "calligraphy" | "spring" | "acoustic";

interface TelemetrySlot {
  id: string;
  tag: string;
  label: string;
  sub: string;
  valueStr: string;
  percent: number;
  color: string;
  path: string;
  chartKind: TelemetryChartKind;
  icon: React.ElementType;
}

const TOTAL_PILLARS = DESIGN_LAB_PILLARS.length;
const TOTAL_SUBCATEGORIES = DESIGN_LAB_PILLARS.reduce((acc, p) => acc + p.subcategories.length, 0);

const TELEMETRY_SLOTS: TelemetrySlot[] = [
  {
    id: "vault",
    tag: "مخزن دانش",
    label: "اسکیل‌ها و بلوپرینت‌ها",
    sub: `${faNum(TOTAL_PILLARS)} ستون و ${faNum(TOTAL_SUBCATEGORIES)} زیرشاخه تخصصی`,
    valueStr: faNum(DESIGN_LAB_TOTAL_FILES),
    percent: 94,
    color: "#A68BB8",
    path: "/studio/skills",
    chartKind: "pillars",
    icon: BookOpen,
  },
  {
    id: "fonts",
    tag: "آتلیه خط",
    label: "خانواده فونت فارسی",
    sub: "نستعلیق، نمایشی و رابط کاربری",
    valueStr: faNum(TOOLKIT_STATS.fonts),
    percent: 82,
    color: "#D4AF63",
    path: "/studio/fonts",
    chartKind: "calligraphy",
    icon: Type,
  },
  {
    id: "motion",
    tag: "موتور فیزیک",
    label: "الگوها و معادلات فنر",
    sub: "اسیلوسکوپ زنده ۶۰ و ۱۲۰ فریم",
    valueStr: "۲۰",
    percent: 91,
    color: "#52A69F",
    path: "/studio/motion",
    chartKind: "spring",
    icon: Gauge,
  },
  {
    id: "audio-shader",
    tag: "صدا و گرافیک",
    label: "صداهای رویه‌ای و شیدر",
    sub: `${faNum(TOOLKIT_STATS.sounds)} صدا و ${faNum(SHADERS.length)} شیدر زنده`,
    valueStr: faNum(TOOLKIT_STATS.sounds + SHADERS.length),
    percent: 79,
    color: "#C97A7E",
    path: "/studio/sounds",
    chartKind: "acoustic",
    icon: Waves,
  },
];

type StudioVisualId = "skills" | "fonts" | "motion" | "sounds" | "engines" | "ai";

interface StudioDeckItem {
  id: StudioVisualId;
  num: string;
  categoryFa: string;
  title: string;
  tagline: string;
  desc: string;
  path: string;
  accent: string;
  ctaLabel: string;
  icon: React.ElementType;
  metrics: { k: string; v: string }[];
}

const STUDIO_DECK: StudioDeckItem[] = [
  {
    id: "skills",
    num: "۱",
    categoryFa: "پایگاه دانش و طراحی",
    title: `استودیو ${faNum(DESIGN_LAB_TOTAL_FILES)} اسکیل و دانش`,
    tagline: `جستجوی هوشمند ${faNum(TOTAL_PILLARS)} ستون، ${faNum(TOTAL_SUBCATEGORIES)} زیرشاخه و ${faNum(TOOLKIT_STATS.brands)} سیستم برند`,
    desc: "انتخاب از مخزن دانش، مطالعهٔ زندهٔ مستندات در مودال اختصاصی، و ساخت پرامپت اجرایی بر اساس پشته مقصد.",
    path: "/studio/skills",
    accent: "#A68BB8",
    ctaLabel: "گشودن مخزن دانش و اسکیل",
    icon: BookOpen,
    metrics: [
      { k: "فایل‌های مخزن", v: faNum(DESIGN_LAB_TOTAL_FILES) },
      { k: "زیرشاخه موضوعی", v: `${faNum(TOTAL_SUBCATEGORIES)} دسته` },
      { k: "سیستم‌های برند", v: `${faNum(TOOLKIT_STATS.brands)} برند` },
    ],
  },
  {
    id: "fonts",
    num: "۲",
    categoryFa: "آتلیه تایپوگرافی",
    title: "آتلیه تایپوگرافی و فونت",
    tagline: "کالیبراسیون نوری حروف، ضخامت متغیر و بدون پرش پیکسلی",
    desc: `تست جملهٔ دلخواه روی ${faNum(TOOLKIT_STATS.fonts)} خانواده فونت فارسی، تنظیم طلاکوبی، مقایسه هم‌زمان دو فونت و دریافت مستقیم.`,
    path: "/studio/fonts",
    accent: "#D4AF63",
    ctaLabel: "ورود به آتلیه خط و فونت",
    icon: Type,
    metrics: [
      { k: "خانواده فونت", v: `${faNum(TOOLKIT_STATS.fonts)} فونت` },
      { k: "حالت مقایسه", v: "دو فونت هم‌زمان" },
      { k: "خروجی", v: "فونت و استایل" },
    ],
  },
  {
    id: "motion",
    num: "۳",
    categoryFa: "موتور فیزیک حرکت",
    title: "استودیو فیزیک حرکت و فنر",
    tagline: "اسیلوسکوپ زنده و شبیه‌ساز فضایی سه بعدی معادلات فنر",
    desc: "مانیتور زندهٔ موج میرایی و زمان تثبیت، شبیه‌ساز سیمی سه‌بعدی، حرکت‌های آماده و خروجی مستقیم کد.",
    path: "/studio/motion",
    accent: "#52A69F",
    ctaLabel: "آزمایش فیزیک و فنر",
    icon: Gauge,
    metrics: [
      { k: "مانیتور زنده", v: "۲ مانیتور" },
      { k: "الگوهای آماده", v: "۲۰ الگو" },
      { k: "خروجی کد", v: "۴ فرمت" },
    ],
  },
  {
    id: "sounds",
    num: "۴",
    categoryFa: "آکوستیک و سینت‌سایزر",
    title: "استودیو صدای رویه‌ای",
    tagline: "ظرف‌های کنترل شیشه‌ای، سینت‌سایزر مرورگر و سکوئنسر اقلیدسی",
    desc: "طراحی صدا بدون فایل خارجی با کنترل زیر و بمی، فیلتر، پژواک فضایی و رندر مستقیم خروجی استریو.",
    path: "/studio/sounds",
    accent: "#C97A7E",
    ctaLabel: "راه‌اندازی سینت‌سایزر صدا",
    icon: Waves,
    metrics: [
      { k: "رسیپی صوتی", v: `${faNum(TOOLKIT_STATS.sounds)} صدا` },
      { k: "سکوئنسر", v: "ریتم اقلیدسی" },
      { k: "کیفیت خروجی", v: "استریو ۱۶ بیتی" },
    ],
  },
  {
    id: "engines",
    num: "۵",
    categoryFa: "گرافیک شیدر و راست‌به‌چپ",
    title: "آزمایشگاه شیدر و ممیزی RTL",
    tagline: "۱۴ فیزیک تعاملی نشانگر و یونیفرم‌های زنده متصل به GPU",
    desc: "شکست نور موضعی در نقطه نشانگر، ۱۴ حالت حرکتی پیرامون ماوس، مشاهده سورس GLSL و ممیزی خودکار RTL.",
    path: "/studio/engines",
    accent: "#5FA882",
    ctaLabel: "اجرای شیدرهای WebGL",
    icon: Sparkles,
    metrics: [
      { k: "شیدرهای زنده", v: `${faNum(SHADERS.length)} شیدر` },
      { k: "فیزیک ماوس", v: "۱۴ حالت" },
      { k: "ممیزی کد", v: "۱۰ قاعده بومی" },
    ],
  },
  {
    id: "ai",
    num: "۶",
    categoryFa: "مهندسی پرامپت و آموزش مدل",
    title: "کارگاه هوش مصنوعی و پرامپت",
    tagline: "۱۰ الگوی تخصصی پرامپت، دیتاست تمیز و کیت QLoRA",
    desc: "موتور ساخت پرامپت تخصصی بر اساس نیاز پروژه، مرورگر دیتاست غیرتکراری و کیت آموزش آفلاین و ابری.",
    path: "/studio/ai",
    accent: "#7F8FD1",
    ctaLabel: "گشودن کارگاه پرامپت",
    icon: Brain,
    metrics: [
      { k: "جفت داده", v: "۴۸ نمونه" },
      { k: "معماری پرامپت", v: "۱۰ الگو" },
      { k: "کیت آموزش", v: "QLoRA" },
    ],
  },
];

/* ------------------------------------------- bespoke telemetry micro-charts */

const PILLAR_BAR_HEIGHTS = [32, 74, 24, 68, 60, 66, 92, 40, 52, 100, 34, 84];

const TelemetryMicroChart: React.FC<{
  kind: TelemetryChartKind;
  color: string;
  reduced: boolean;
}> = ({ kind, color, reduced }) => {
  switch (kind) {
    case "pillars":
      return (
        <svg viewBox="0 0 112 44" className="h-11 w-28 overflow-visible" aria-hidden>
          <line x1="2" y1="40" x2="110" y2="40" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          {PILLAR_BAR_HEIGHTS.map((h, i) => {
            const bh = Math.max(5, (h / 100) * 31);
            const x = 4 + i * 9;
            const isAccent = i % 3 === 0;
            return (
              <motion.rect
                key={i}
                x={x}
                y={40 - bh}
                width="4.5"
                height={bh}
                rx="2.2"
                fill={isAccent ? color : "rgba(255,255,255,0.24)"}
                style={{ originX: `${x + 2.25}px`, originY: "40px" }}
                initial={false}
                animate={
                  reduced
                    ? { scaleY: 1, opacity: isAccent ? 0.95 : 0.65 }
                    : {
                        scaleY: [0.68, 1.12, 0.78, 1],
                        opacity: isAccent ? [0.75, 1, 0.8, 0.95] : [0.42, 0.78, 0.48, 0.65],
                      }
                }
                transition={{
                  duration: 2.3 + (i % 4) * 0.35,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.1,
                }}
              />
            );
          })}
          {!reduced && (
            <motion.circle
              cx="6"
              cy="40"
              r="2.2"
              fill={color}
              animate={{ x: [0, 99, 0], opacity: [0.9, 0.4, 0.9] }}
              transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
            />
          )}
        </svg>
      );

    case "calligraphy":
      return (
        <svg viewBox="0 0 112 44" className="h-11 w-28 overflow-visible" aria-hidden>
          <path
            d="M 8 36 C 36 36, 44 18, 70 24 C 84 27, 92 22, 104 16"
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <motion.path
            d="M 8 33 C 28 33, 34 10, 56 16 C 72 20, 78 30, 102 10"
            fill="none"
            stroke={color}
            strokeOpacity="0.45"
            strokeWidth="2.4"
            strokeLinecap="round"
            initial={reduced ? { pathLength: 1 } : { pathLength: 0.15 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.path
            d="M 8 33 C 28 33, 34 10, 56 16 C 72 20, 78 30, 102 10"
            fill="none"
            stroke="#FFFDF5"
            strokeWidth="2.6"
            strokeLinecap="round"
            initial={{ pathLength: 0.24, pathOffset: 0, opacity: 0.7 }}
            animate={
              reduced
                ? { pathLength: 0.28, pathOffset: 0.35, opacity: 0.7 }
                : { pathLength: [0.16, 0.26, 0.16], pathOffset: [0, 0.84], opacity: [0.3, 1, 0.2] }
            }
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.circle
            cx="56"
            cy="16"
            r="2.9"
            fill={color}
            animate={reduced ? undefined : { scale: [0.85, 1.4, 0.85], opacity: [0.65, 1, 0.65] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.rect
            x="99"
            y="8"
            width="4.5"
            height="4.5"
            rx="0.8"
            fill={color}
            style={{ originX: "101.2px", originY: "10.2px" }}
            animate={reduced ? { rotate: 45 } : { rotate: [45, 135, 45], scale: [1, 1.25, 1] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          />
        </svg>
      );

    case "spring":
      return (
        <svg viewBox="0 0 112 44" className="h-11 w-28 overflow-visible" aria-hidden>
          <line
            x1="4"
            y1="23"
            x2="108"
            y2="23"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <motion.path
            d="M 4 38 C 14 4, 24 38, 34 11 C 44 33, 54 15, 64 27 C 74 19, 86 24, 106 23"
            fill="none"
            stroke={color}
            strokeOpacity="0.48"
            strokeWidth="2"
            strokeLinecap="round"
            initial={reduced ? { pathLength: 1 } : { pathLength: 0.15 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.path
            d="M 4 38 C 14 4, 24 38, 34 11 C 44 33, 54 15, 64 27 C 74 19, 86 24, 106 23"
            fill="none"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
            initial={{ pathLength: 0.18, pathOffset: 0 }}
            animate={
              reduced
                ? { pathLength: 0.2, pathOffset: 0.65 }
                : { pathLength: [0.12, 0.2, 0.1], pathOffset: [0, 0.9], opacity: [0.4, 1, 0.25] }
            }
            transition={{ duration: 2.35, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.circle
            cx="106"
            cy="23"
            r="3.2"
            fill={color}
            animate={reduced ? undefined : { scale: [0.9, 1.48, 0.9], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 1.85, repeat: Infinity, ease: "easeInOut" }}
          />
          {!reduced && (
            <motion.circle
              cx="106"
              cy="23"
              r="3.2"
              fill="none"
              stroke={color}
              strokeWidth="1.2"
              animate={{ scale: [1, 2.35], opacity: [0.75, 0] }}
              transition={{ duration: 1.85, repeat: Infinity, ease: "easeOut" }}
            />
          )}
        </svg>
      );

    case "acoustic":
      return (
        <svg viewBox="0 0 112 44" className="h-11 w-28 overflow-visible" aria-hidden>
          {[14, 26, 38, 22, 34, 18, 30, 12, 24, 16].map((h, i) => {
            const x = 6 + i * 10;
            const y = 22 - h * 0.5;
            const isAccent = i % 2 === 0;
            return (
              <motion.rect
                key={i}
                x={x}
                y={y}
                width="4.2"
                height={h}
                rx="2.1"
                fill={isAccent ? color : "rgba(255,255,255,0.26)"}
                style={{ originX: `${x + 2.1}px`, originY: "22px" }}
                animate={
                  reduced
                    ? { scaleY: 1 }
                    : {
                        scaleY: [0.42, 1.18, 0.58, 1.05, 0.42],
                        opacity: isAccent ? [0.7, 1, 0.75, 0.95, 0.7] : [0.4, 0.8, 0.5, 0.7, 0.4],
                      }
                }
                transition={{
                  duration: 1.65 + (i % 4) * 0.28,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.09,
                }}
              />
            );
          })}
        </svg>
      );
  }
};

/* ------------------------------------------- per-studio console motif + styles */

const StudioConsoleMotif: React.FC<{
  studio: StudioDeckItem;
  reduced: boolean;
}> = ({ studio, reduced }) => {
  switch (studio.id) {
    case "skills":
      return (
        <svg
          viewBox="0 0 220 220"
          className="pointer-events-none absolute -bottom-10 -start-10 h-56 w-56 opacity-25"
          aria-hidden
        >
          <motion.g
            animate={reduced ? undefined : { rotate: 360 }}
            transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
            style={{ originX: "110px", originY: "110px" }}
          >
            <rect
              x="42"
              y="42"
              width="136"
              height="136"
              rx="18"
              fill="none"
              stroke={studio.accent}
              strokeWidth="1"
              strokeDasharray="5 5"
            />
            <rect
              x="42"
              y="42"
              width="136"
              height="136"
              rx="18"
              transform="rotate(45 110 110)"
              fill="none"
              stroke={studio.accent}
              strokeWidth="0.9"
            />
          </motion.g>
          <circle cx="110" cy="110" r="32" fill="none" stroke={studio.accent} strokeWidth="1" />
        </svg>
      );

    case "fonts":
      return (
        <svg
          viewBox="0 0 240 160"
          className="pointer-events-none absolute bottom-0 start-0 h-44 w-64 opacity-25"
          aria-hidden
        >
          <motion.path
            d="M 10 128 C 68 128, 86 38, 152 56 C 186 65, 206 95, 232 34"
            fill="none"
            stroke={studio.accent}
            strokeWidth="2.4"
            strokeLinecap="round"
            initial={reduced ? { pathLength: 1 } : { pathLength: 0.2 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          />
          <path
            d="M 24 142 C 92 142, 114 78, 224 88"
            fill="none"
            stroke={studio.accent}
            strokeOpacity="0.4"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
        </svg>
      );

    case "motion":
      return (
        <svg
          viewBox="0 0 220 180"
          className="pointer-events-none absolute bottom-2 start-2 h-48 w-56 opacity-25"
          aria-hidden
        >
          <line
            x1="12"
            y1="90"
            x2="208"
            y2="90"
            stroke={studio.accent}
            strokeOpacity="0.3"
            strokeDasharray="3 4"
          />
          <motion.path
            d="M 14 146 C 36 16, 56 150, 82 44 C 102 126, 126 60, 152 102 C 172 78, 190 92, 208 90"
            fill="none"
            stroke={studio.accent}
            strokeWidth="2.2"
            initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      );

    case "sounds":
      return (
        <svg
          viewBox="0 0 200 200"
          className="pointer-events-none absolute -bottom-12 -start-12 h-56 w-56 opacity-25"
          aria-hidden
        >
          {[32, 54, 76, 94].map((r, i) => (
            <motion.circle
              key={r}
              cx="100"
              cy="100"
              r={r}
              fill="none"
              stroke={studio.accent}
              strokeWidth="1.2"
              animate={
                reduced ? undefined : { scale: [0.94, 1.06, 0.94], opacity: [0.3, 0.75, 0.3] }
              }
              style={{ originX: "100px", originY: "100px" }}
              transition={{ duration: 2.8, delay: i * 0.35, repeat: Infinity, ease: "easeInOut" }}
            />
          ))}
        </svg>
      );

    case "engines":
      return (
        <svg
          viewBox="0 0 220 180"
          className="pointer-events-none absolute -bottom-4 start-0 h-48 w-60 opacity-22"
          aria-hidden
        >
          <polygon
            points="110,18 192,66 192,146 110,174 28,146 28,66"
            fill="none"
            stroke={studio.accent}
            strokeWidth="1.2"
          />
          <polygon
            points="110,44 162,74 162,132 110,150 58,132 58,74"
            fill="none"
            stroke={studio.accent}
            strokeOpacity="0.55"
            strokeWidth="1"
          />
        </svg>
      );

    case "ai":
      return (
        <svg
          viewBox="0 0 220 180"
          className="pointer-events-none absolute bottom-0 start-0 h-48 w-56 opacity-25"
          aria-hidden
        >
          {[
            [40, 120, 95, 72],
            [95, 72, 162, 52],
            [95, 72, 152, 128],
            [40, 120, 152, 128],
            [162, 52, 152, 128],
          ].map(([x1, y1, x2, y2], idx) => (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={studio.accent}
              strokeWidth="1"
              strokeOpacity="0.6"
            />
          ))}
          {[
            [40, 120],
            [95, 72],
            [162, 52],
            [152, 128],
          ].map(([cx, cy], idx) => (
            <motion.circle
              key={idx}
              cx={cx}
              cy={cy}
              r="4"
              fill={studio.accent}
              animate={reduced ? undefined : { opacity: [0.45, 1, 0.45] }}
              transition={{ duration: 2.2, delay: idx * 0.3, repeat: Infinity }}
            />
          ))}
        </svg>
      );
  }
};

/* ------------------------------------------- engraved pillar motion graphics */

type PillarMotionKind = "cascade" | "wave" | "bloom" | "harmonic" | "girih" | "ripple";

const PILLAR_PALETTE: { color: string; kind: PillarMotionKind }[] = [
  { color: "#D4AF63", kind: "bloom" },
  { color: "#7F8FD1", kind: "cascade" },
  { color: "#C97A7E", kind: "wave" },
  { color: "#52A69F", kind: "harmonic" },
  { color: "#A68BB8", kind: "girih" },
  { color: "#5FA882", kind: "ripple" },
  { color: "#D4AF63", kind: "wave" },
  { color: "#C97A7E", kind: "bloom" },
  { color: "#7F8FD1", kind: "harmonic" },
  { color: "#52A69F", kind: "cascade" },
  { color: "#A68BB8", kind: "ripple" },
  { color: "#5FA882", kind: "girih" },
];

const EngravedPillarMotion: React.FC<{
  kind: PillarMotionKind;
  color: string;
  ratio: number;
  uid: string;
  reduced: boolean;
}> = ({ kind, color, ratio, uid, reduced }) => {
  const fillW = Math.max(24, ratio);

  return (
    <div
      className="relative h-7 w-full overflow-hidden rounded-lg border border-white/[0.045] bg-[#040509] shadow-[inset_0_2px_9px_rgba(0,0,0,0.92)]"
      aria-hidden
    >
      {/* Subtle engraved horizontal groove baseline */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/[0.03]" />

      {/* Proportional active fill zone */}
      <motion.div
        initial={reduced ? { width: `${fillW}%` } : { width: "0%" }}
        whileInView={{ width: `${fillW}%` }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
        className="relative h-full overflow-hidden"
        style={{
          background: `linear-gradient(270deg, ${color}24 0%, ${color}0C 100%)`,
          borderInlineEnd: `1px solid ${color}55`,
        }}
      >
        {kind === "wave" && (
          <svg viewBox="0 0 240 28" preserveAspectRatio="none" className="h-full w-full">
            <motion.g
              animate={reduced ? undefined : { x: ["0px", "-80px"] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "linear" }}
            >
              <path
                d="M0 16 Q 20 6, 40 16 T 80 16 T 120 16 T 160 16 T 200 16 T 240 16 T 280 16 T 320 16 L 320 28 L 0 28 Z"
                fill={color}
                fillOpacity="0.28"
              />
              <path
                d="M0 16 Q 20 6, 40 16 T 80 16 T 120 16 T 160 16 T 200 16 T 240 16 T 280 16 T 320 16"
                fill="none"
                stroke={color}
                strokeWidth="1.4"
                strokeOpacity="0.85"
              />
            </motion.g>
          </svg>
        )}

        {kind === "cascade" && (
          <div className="flex h-full w-full items-stretch justify-around px-1">
            {Array.from({ length: 14 }).map((_, i) => (
              <motion.span
                key={i}
                className="w-[2px] rounded-full"
                style={{
                  background: `linear-gradient(180deg, transparent, ${color})`,
                  originY: 0,
                }}
                initial={false}
                animate={
                  reduced
                    ? { scaleY: 0.75, opacity: 0.65 }
                    : {
                        scaleY: [0.15, 0.95, 0.2],
                        y: ["-25%", "8%", "-20%"],
                        opacity: [0.25, 0.9, 0.25],
                      }
                }
                transition={{
                  duration: 2.1 + (i % 4) * 0.35,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.11,
                }}
              />
            ))}
          </div>
        )}

        {kind === "bloom" && (
          <div className="flex h-full w-full items-center justify-around px-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.svg
                key={i}
                viewBox="0 0 24 24"
                className="h-5 w-5"
                animate={
                  reduced
                    ? undefined
                    : { rotate: [0, 45, 0], scale: [0.82, 1.08, 0.82], opacity: [0.55, 0.95, 0.55] }
                }
                transition={{
                  duration: 3.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.28,
                }}
              >
                <g transform="translate(12 12)" fill="none" stroke={color} strokeWidth="1.15">
                  <ellipse rx="3.2" ry="7.2" />
                  <ellipse rx="3.2" ry="7.2" transform="rotate(60)" />
                  <ellipse rx="3.2" ry="7.2" transform="rotate(120)" />
                  <circle r="1.5" fill={color} />
                </g>
              </motion.svg>
            ))}
          </div>
        )}

        {kind === "harmonic" && (
          <div className="flex h-full w-full items-center justify-between px-1.5">
            {Array.from({ length: 16 }).map((_, i) => {
              const base = 0.3 + ((i * 5) % 7) * 0.09;
              return (
                <motion.span
                  key={i}
                  className="h-5 w-[2.5px] rounded-full"
                  style={{ backgroundColor: color, originY: 0.5 }}
                  animate={
                    reduced
                      ? { scaleY: base }
                      : { scaleY: [base * 0.45, Math.min(1, base + 0.32), base * 0.45] }
                  }
                  transition={{
                    duration: 1.9 + (i % 3) * 0.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.09,
                  }}
                />
              );
            })}
          </div>
        )}

        {kind === "girih" && (
          <svg viewBox="0 0 200 28" preserveAspectRatio="none" className="h-full w-full">
            <pattern id={`girih-${uid}`} width="20" height="28" patternUnits="userSpaceOnUse">
              <path
                d="M10 3 L19 14 L10 25 L1 14 Z"
                fill="none"
                stroke={color}
                strokeOpacity="0.65"
                strokeWidth="1"
              />
              <circle cx="10" cy="14" r="1.6" fill={color} fillOpacity="0.7" />
            </pattern>
            <motion.rect
              width="240"
              height="28"
              fill={`url(#girih-${uid})`}
              animate={reduced ? undefined : { x: ["0px", "-20px"] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: "linear" }}
            />
          </svg>
        )}

        {kind === "ripple" && (
          <svg
            viewBox="0 0 220 28"
            preserveAspectRatio="none"
            className="h-full w-full"
            aria-hidden
          >
            {/* Interference dual-wave trace */}
            <motion.path
              d="M0 14 Q 18 4, 36 14 T 72 14 T 108 14 T 144 14 T 180 14 T 216 14 T 252 14"
              fill="none"
              stroke={color}
              strokeOpacity="0.45"
              strokeWidth="1.2"
              animate={reduced ? undefined : { x: [0, -36] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
            />
            {/* Expanding acoustic sonar diamond pulses centered cleanly inside track */}
            {[0, 1, 2].map((i) => (
              <motion.g
                key={i}
                style={{ originX: "110px", originY: "14px" }}
                initial={false}
                animate={
                  reduced
                    ? { opacity: 0.4 }
                    : { scaleX: [0.2, 2.2], scaleY: [0.45, 1.1], opacity: [0.85, 0] }
                }
                transition={{
                  duration: 2.7,
                  repeat: Infinity,
                  ease: "easeOut",
                  delay: i * 0.9,
                }}
              >
                <ellipse
                  cx="110"
                  cy="14"
                  rx="22"
                  ry="8.5"
                  fill="none"
                  stroke={color}
                  strokeWidth="1.15"
                />
              </motion.g>
            ))}
            {/* Traveling light shimmer sweep */}
            {!reduced && (
              <motion.rect
                y="0"
                width="36"
                height="28"
                rx="8"
                fill={color}
                fillOpacity="0.22"
                animate={{ x: [220, -40] }}
                transition={{ duration: 2.9, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
            <circle cx="110" cy="14" r="2.2" fill={color} fillOpacity="0.9" />
          </svg>
        )}
      </motion.div>
    </div>
  );
};

/* ================================================================= page */

export const Dashboard: React.FC = () => {
  const { settings, update } = useAppSettings();
  const [activeStudioId, setActiveStudioId] = useState<StudioVisualId>("skills");
  const reduced = Boolean(useReducedMotion());

  const activeStudio = useMemo(
    () => STUDIO_DECK.find((s) => s.id === activeStudioId) ?? STUDIO_DECK[0],
    [activeStudioId]
  );

  const todayJalali = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("fa-IR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date());
    } catch {
      return "امروز";
    }
  }, []);

  const openPillarDirect = (pillarId: string) => {
    soundEngine.playTick(1.08);
    const pillar = DESIGN_LAB_PILLARS.find((p) => p.id === pillarId);
    const firstSc = pillar?.subcategories[0];
    const firstFile = firstSc?.files[0];
    const firstUrl =
      pillar && firstSc && firstFile
        ? designLabFileUrl(pillar.id, firstSc.id, firstFile[0])
        : undefined;

    writePersisted("studio-skills-pick-v2", {
      pillarId,
      ...(firstUrl ? { vaultUrl: firstUrl } : {}),
    });
    navigate("/studio/skills");
  };

  const trackCardGlow = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-12 overflow-x-hidden px-3 py-5 sm:px-6 sm:py-8">
      {/* =====================================================================
         SECTION 1: ARCHITECTURAL COMMAND DECK HEADER & MINERAL THEME STRIP
         ===================================================================== */}
      <section
        onPointerMove={trackCardGlow}
        className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#080A11] p-6 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.95)] sm:p-9"
        style={{
          backgroundImage:
            "radial-gradient(520px circle at var(--mx, 80%) var(--my, 15%), rgba(var(--accent-glow),0.12), transparent 65%)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(75% 95% at 85% 0%, rgba(var(--accent-glow),0.11), transparent 68%)",
          }}
        />

        {/* Top Date Strip */}
        <motion.div
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_DECK}
          className="relative z-10 flex flex-wrap items-center gap-2.5 border-b border-white/[0.06] pb-4 text-[11.5px] text-zinc-300"
        >
          <span
            className="inline-flex h-2 w-2 rounded-full"
            style={{
              backgroundColor: "var(--accent)",
              boxShadow: "0 0 10px rgba(var(--accent-glow), 0.7)",
            }}
          />
          <span className="font-semibold text-[color:var(--accent)]">میزکار یکپارچه آزمایشگاه</span>
          <span className="text-zinc-600">·</span>
          <span className="font-numeric text-zinc-400">{todayJalali}</span>
        </motion.div>

        {/* Side-Converging Header Body */}
        <div className="relative z-10 mt-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SPRING_DECK, delay: 0.06 }}
            className="lg:col-span-7"
          >
            <h1 className="font-hasti text-[32px] leading-tight text-white sm:text-[42px]">
              عرشهٔ فرماندهی و رصدخانهٔ آزمایشگاه
            </h1>
            <p className="mt-2.5 max-w-xl text-[13.5px] leading-relaxed text-zinc-400">
              نمای یکپارچهٔ ابزارهای تخصصی، تنظیم گوهر رنگی پلتفرم و دسترسی مستقیم به{" "}
              <span className="font-numeric">۶</span> استودیوی مهندسی و آتلیه فونت.
            </p>
          </motion.div>

          {/* Luxury Mineral Pigment & Audio Control */}
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SPRING_DECK, delay: 0.1 }}
            className="rounded-2xl border border-white/[0.08] bg-black/45 p-4 backdrop-blur-xl lg:col-span-5"
          >
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span className="flex items-center gap-1.5 font-medium text-zinc-200">
                <Palette className="h-3.5 w-3.5 text-[color:var(--accent)]" />
                <span>کالیبراسیون آنی رنگ و صدا</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = !settings.sound;
                  update({ sound: next });
                  if (next) soundEngine.playSuccess();
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[10.5px] transition-all",
                  settings.sound
                    ? "border-[color:var(--accent)]/40 bg-[color:var(--accent)]/12 text-zinc-100"
                    : "border-white/10 bg-white/[0.03] text-zinc-400"
                )}
              >
                {settings.sound ? (
                  <Volume2 className="h-3 w-3 text-[color:var(--accent)]" />
                ) : (
                  <VolumeX className="h-3 w-3" />
                )}
                <span>{settings.sound ? "صدا: فعال" : "صدا: خاموش"}</span>
              </button>
            </div>

            <div className="mt-3 grid grid-cols-6 gap-1.5">
              {ACCENTS.map((ac) => {
                const active = settings.accent === ac.id;
                return (
                  <button
                    key={ac.id}
                    type="button"
                    onClick={() => {
                      update({ accent: ac.id, customAccent: null });
                      soundEngine.playTick(1.08);
                    }}
                    className={cn(
                      "group flex flex-col items-center gap-1.5 rounded-xl border py-2 text-[10px] transition-all",
                      active
                        ? "border-white/40 bg-white/10 font-bold text-white shadow-[0_8px_20px_-10px_rgba(var(--accent-glow),0.55)]"
                        : "border-white/[0.06] bg-white/[0.015] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                    )}
                  >
                    <span
                      className="flex h-4 w-4 items-center justify-center rounded-full shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)] transition-transform group-hover:scale-110"
                      style={{ backgroundColor: ac.hex }}
                    >
                      {active && <Check className="h-2.5 w-2.5 text-[#05060A]" strokeWidth={3} />}
                    </span>
                    <span>{ac.labelFa}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      </section>

      {/* =====================================================================
         SECTION 2: FLUSH ENGRAVED TELEMETRY STRIP (NO DETACHED BOXES, UNIQUE CHARTS)
         ===================================================================== */}
      <section
        aria-label="شاخص‌های کلیدی آزمایشگاه"
        className="relative overflow-hidden border-y border-white/[0.07] bg-gradient-to-b from-[#07090F]/85 via-[#05060A] to-[#05060A]"
      >
        <div className="grid grid-cols-1 divide-y divide-white/[0.055] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:divide-x-reverse">
          {TELEMETRY_SLOTS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.id}
                type="button"
                onPointerMove={trackCardGlow}
                initial={reduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ ...SPRING_DECK, delay: idx * 0.05 }}
                onClick={() => {
                  soundEngine.playTick(1.05);
                  navigate(item.path);
                }}
                className="group relative flex flex-col justify-between p-5 text-start transition-colors hover:bg-white/[0.025]"
                style={{
                  backgroundImage:
                    "radial-gradient(220px circle at var(--mx, 50%) var(--my, 50%), rgba(var(--accent-glow),0.09), transparent 70%)",
                }}
              >
                {/* Engraved top accent line revealed gently on hover */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-6 top-0 h-[1.5px] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${item.color}, transparent)`,
                  }}
                />

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.tag}</span>
                  </span>
                  <Icon
                    className="h-4 w-4 transition-transform duration-300 group-hover:scale-110"
                    style={{ color: item.color }}
                  />
                </div>

                {/* Bespoke Unique Visualization + Editorial Numeral */}
                <div className="my-5 flex items-end justify-between gap-3">
                  <div>
                    <div className="font-numeric text-[32px] font-extrabold leading-none text-white">
                      {item.valueStr}
                    </div>
                    <div className="mt-2 text-[12.5px] font-bold text-zinc-200">{item.label}</div>
                    <div className="mt-0.5 text-[10.5px] text-zinc-500">{item.sub}</div>
                  </div>
                  <div className="shrink-0 opacity-90 transition-transform duration-300 group-hover:-translate-y-0.5">
                    <TelemetryMicroChart
                      kind={item.chartKind}
                      color={item.color}
                      reduced={reduced}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-zinc-500 transition-colors group-hover:text-zinc-200">
                  <span>ورود به میز کار</span>
                  <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
         SECTION 3: FLUID 6-STUDIO CONSOLE WITH PER-STUDIO KINETIC SIGNATURE
         ===================================================================== */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2 px-1">
          <h2 className="font-hasti text-[25px] text-white sm:text-[30px]">
            کنسول انتخاب و پیش‌نمایش زندهٔ ۶ استودیو و آتلیه فونت
          </h2>
          <span className="text-[12px] text-zinc-400">
            روی هر استودیو بایستید یا کلیک کنید تا طراحی اختصاصی آن فعال شود
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            {STUDIO_DECK.map((st) => {
              const Icon = st.icon;
              const active = st.id === activeStudio.id;
              return (
                <motion.button
                  key={st.id}
                  type="button"
                  whileHover={reduced ? undefined : { x: -4 }}
                  whileTap={reduced ? undefined : { scale: 0.99 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  onMouseEnter={() => {
                    if (activeStudioId !== st.id) {
                      setActiveStudioId(st.id);
                      if (settings.sound && soundEngine.isUnlocked()) soundEngine.playTick(0.85);
                    }
                  }}
                  onClick={() => {
                    soundEngine.playTick(1.05);
                    if (activeStudioId === st.id) {
                      navigate(st.path);
                    } else {
                      setActiveStudioId(st.id);
                    }
                  }}
                  className={cn(
                    "relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-2xl border px-4 py-3 text-start transition-colors",
                    active
                      ? "border-white/25 bg-[#0C0F18] text-white shadow-[0_14px_34px_-18px_rgba(0,0,0,0.9)]"
                      : "border-white/[0.06] bg-[#080A11] text-zinc-400 hover:border-white/16 hover:text-zinc-200"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="dashboard-studio-active"
                      transition={{ type: "spring", stiffness: 320, damping: 28 }}
                      className="pointer-events-none absolute inset-0 rounded-2xl border"
                      style={{
                        borderColor: `${st.accent}42`,
                        background: `linear-gradient(270deg, ${st.accent}14 0%, transparent 75%)`,
                      }}
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId="dashboard-studio-pip"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="absolute inset-y-2.5 start-1 w-[3px] rounded-full"
                      style={{ backgroundColor: st.accent, boxShadow: `0 0 12px ${st.accent}` }}
                    />
                  )}

                  <div className="relative z-10 flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200"
                      style={{
                        borderColor: active ? `${st.accent}60` : `${st.accent}30`,
                        backgroundColor: active ? `${st.accent}20` : `${st.accent}0E`,
                        color: st.accent,
                      }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-bold text-white">{st.title}</div>
                      <div className="truncate text-[11px] text-zinc-400">{st.tagline}</div>
                    </div>
                  </div>
                  <span className="font-numeric relative z-10 shrink-0 text-[12px] font-bold text-zinc-500">
                    {st.num}
                  </span>
                </motion.button>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStudio.id}
                onPointerMove={trackCardGlow}
                initial={reduced ? { opacity: 0 } : { opacity: 0, x: -18, scale: 0.985 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, x: 14, scale: 0.985 }}
                transition={{ type: "spring", stiffness: 280, damping: 26, mass: 0.75 }}
                className="relative flex h-full flex-col justify-between overflow-hidden rounded-[26px] border bg-[#090C14] p-6 sm:p-8"
                style={{
                  borderColor: `${activeStudio.accent}3A`,
                  boxShadow: `0 26px 70px -28px ${activeStudio.accent}42, inset 0 1px 0 rgba(255,255,255,0.06)`,
                }}
              >
                {/* Domain-specific decorative kinetic background motif */}
                <StudioConsoleMotif studio={activeStudio} reduced={reduced} />

                <div
                  className="pointer-events-none absolute inset-0 opacity-30"
                  style={{
                    background: `radial-gradient(80% 80% at 15% 0%, ${activeStudio.accent}30, transparent 70%)`,
                  }}
                />

                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="rounded-full border px-3 py-1 text-[11px] font-bold"
                      style={{
                        borderColor: `${activeStudio.accent}50`,
                        backgroundColor: `${activeStudio.accent}18`,
                        color: activeStudio.accent,
                      }}
                    >
                      {activeStudio.categoryFa}
                    </span>
                    <span className="font-numeric text-[12px] font-bold text-zinc-500">
                      بخش {activeStudio.num} از ۶
                    </span>
                  </div>

                  <h3 className="mt-5 font-hasti text-[28px] text-white sm:text-[34px]">
                    {activeStudio.title}
                  </h3>
                  <p
                    className="mt-2 text-[14px] font-medium"
                    style={{ color: activeStudio.accent }}
                  >
                    {activeStudio.tagline}
                  </p>
                  <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-zinc-300">
                    {activeStudio.desc}
                  </p>

                  <div className="mt-7 grid grid-cols-3 gap-3">
                    {activeStudio.metrics.map((m, i) => (
                      <motion.div
                        key={m.k}
                        initial={reduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.04 + i * 0.05, duration: 0.28 }}
                        className="rounded-2xl border border-white/[0.08] bg-black/50 p-3.5 backdrop-blur-sm"
                      >
                        <div className="text-[10.5px] text-zinc-400">{m.k}</div>
                        <div
                          className="font-numeric mt-1 text-[17px] font-bold text-white"
                          style={{ color: i === 0 ? activeStudio.accent : undefined }}
                        >
                          {m.v}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Bespoke kinetic CTA tailored to active studio */}
                <div className="relative z-10 mt-8 border-t border-white/[0.07] pt-5">
                  <motion.button
                    type="button"
                    whileHover={
                      reduced
                        ? undefined
                        : activeStudio.id === "motion"
                          ? { scale: 1.03, x: -3 }
                          : activeStudio.id === "sounds"
                            ? { scale: 1.025 }
                            : { y: -2, scale: 1.015 }
                    }
                    whileTap={reduced ? undefined : { scale: 0.97 }}
                    transition={SPRING_DECK}
                    onClick={() => {
                      soundEngine.playSuccess();
                      navigate(activeStudio.path);
                    }}
                    style={{
                      background: `linear-gradient(135deg, ${activeStudio.accent}, ${activeStudio.accent}CC)`,
                      boxShadow: `0 14px 34px -14px ${activeStudio.accent}90`,
                    }}
                    className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-2xl px-6 py-3 text-[13px] font-bold text-[#05060A]"
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                    />
                    <span className="relative z-10">{activeStudio.ctaLabel}</span>
                    <ArrowLeft className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
                  </motion.button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* =====================================================================
         SECTION 4: ENGRAVED 12-PILLAR KNOWLEDGE CHANNELS (CUSTOM MOTION GRAPHICS)
         ===================================================================== */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.07] pb-4">
          <div>
            <h2 className="font-hasti text-[24px] text-white sm:text-[28px]">
              طیف زندهٔ {faNum(TOTAL_PILLARS)} ستون دانش و مهارت‌ها
            </h2>
            <p className="mt-1 text-[12px] text-zinc-400">
              کانال‌های حکاکی‌شده در بستر صفحه — هر ستون با نمودار حرکتی اختصاصی خود و امکان ورود
              مستقیم
            </p>
          </div>
          <button
            type="button"
            onClick={() => openPillarDirect("all")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--accent)]/35 bg-[color:var(--accent)]/12 px-4 py-2 text-[11.5px] font-bold text-zinc-100 transition-colors hover:border-[color:var(--accent)]/60 hover:bg-[color:var(--accent)]/20"
          >
            <Compass className="h-3.5 w-3.5 text-[color:var(--accent)]" />
            <span className="font-numeric">
              باز کردن کاوشگر {faNum(DESIGN_LAB_TOTAL_FILES)} اسکیل
            </span>
          </button>
        </div>

        {/* Carved Directly Onto Page Grid (No generic AI cards) */}
        <div className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
          {DESIGN_LAB_PILLARS.map((pillar, idx) => {
            const ratio = Math.max(16, Math.min(100, Math.round((pillar.totalFiles / 850) * 100)));
            const cleanNum = faNum(parseInt(pillar.code, 10)).padStart(2, "۰");
            const visual = PILLAR_PALETTE[idx % PILLAR_PALETTE.length];

            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => openPillarDirect(pillar.id)}
                className="group relative flex items-center gap-3.5 border-b border-white/[0.045] pb-4 text-start transition-colors hover:border-white/[0.12]"
              >
                {/* Carved architectural numeral flanking right side (RTL start) */}
                <span
                  aria-hidden
                  className="font-numeric flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.04] bg-[#040508] text-[18px] font-extrabold text-zinc-600 shadow-[inset_0_2px_6px_rgba(0,0,0,0.88)] transition-colors group-hover:text-white"
                  style={{ borderBottomColor: `${visual.color}30` }}
                >
                  {cleanNum}
                </span>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                    <span className="truncate font-bold text-zinc-200 transition-colors group-hover:text-white">
                      {pillar.titleFa}
                    </span>
                    <span
                      className="font-numeric shrink-0 text-[11px] font-semibold"
                      style={{ color: visual.color }}
                    >
                      {faNum(pillar.totalFiles)} فایل
                    </span>
                  </div>

                  <EngravedPillarMotion
                    kind={visual.kind}
                    color={visual.color}
                    ratio={ratio}
                    uid={pillar.id}
                    reduced={reduced}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

/** @alias */
export default Dashboard;
