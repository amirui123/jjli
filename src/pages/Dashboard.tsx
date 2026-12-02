import React, { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Brain,
  Check,
  Compass,
  Gauge,
  Layers,
  Palette,
  RotateCcw,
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
  stiffness: 120,
  damping: 20,
  mass: 0.85,
};

interface RadialTelemetryItem {
  id: string;
  tag: string;
  label: string;
  sub: string;
  valueStr: string;
  percent: number;
  color: string;
  path: string;
  icon: React.ElementType;
}

const TOTAL_PILLARS = DESIGN_LAB_PILLARS.length;
const TOTAL_SUBCATEGORIES = DESIGN_LAB_PILLARS.reduce((acc, p) => acc + p.subcategories.length, 0);
const TOTAL_REGISTRIES = TOOLKIT_STATS.registries.length;

const RADIAL_TELEMETRY: RadialTelemetryItem[] = [
  {
    id: "vault",
    tag: "مخزن دانش",
    label: "اسکیل‌ها و بلوپرینت‌ها",
    sub: `${faNum(TOTAL_PILLARS)} ستون و ${faNum(TOTAL_SUBCATEGORIES)} زیرشاخه تخصصی`,
    valueStr: faNum(DESIGN_LAB_TOTAL_FILES),
    percent: 94,
    color: "#A78BFA",
    path: "/studio/skills",
    icon: BookOpen,
  },
  {
    id: "components",
    tag: "مخزن کد",
    label: "سورس کامپوننت‌های بومی",
    sub: `${faNum(TOTAL_REGISTRIES)} رجیستری تصفیه‌شده و ۱۴ پیش‌نمایش زنده`,
    valueStr: faNum(TOOLKIT_STATS.components),
    percent: 88,
    color: "#34D399",
    path: "/studio/components",
    icon: Layers,
  },
  {
    id: "fonts",
    tag: "آتلیه خط",
    label: "خانواده فونت فارسی",
    sub: "نستعلیق، نمایشی و رابط کاربری",
    valueStr: faNum(TOOLKIT_STATS.fonts),
    percent: 82,
    color: "#E8B33A",
    path: "/studio/fonts",
    icon: Type,
  },
  {
    id: "audio-shader",
    tag: "صدا و گرافیک",
    label: "صداهای رویه‌ای و شیدر",
    sub: `${faNum(TOOLKIT_STATS.sounds)} صدا و ${faNum(SHADERS.length)} شیدر زنده`,
    valueStr: faNum(TOOLKIT_STATS.sounds + SHADERS.length),
    percent: 79,
    color: "#22D3EE",
    path: "/studio/sounds",
    icon: Waves,
  },
];

interface StudioDeckItem {
  id: string;
  num: string;
  categoryFa: string;
  title: string;
  tagline: string;
  desc: string;
  path: string;
  accent: string;
  icon: React.ElementType;
  metrics: { k: string; v: string }[];
}

const STUDIO_DECK: StudioDeckItem[] = [
  {
    id: "skills",
    num: "۱",
    categoryFa: "پایگاه دانش و طراحی",
    title: `استودیو ${faNum(DESIGN_LAB_TOTAL_FILES)} اسکیل و دانش`,
    tagline: `کاروسل سه‌بعدی ${faNum(TOTAL_PILLARS)} ستون، ${faNum(TOTAL_SUBCATEGORIES)} زیرشاخه و ${faNum(TOOLKIT_STATS.brands)} سیستم برند`,
    desc: "انتخاب از مخزن دانش، مطالعهٔ زندهٔ مستندات در مودال اختصاصی، و ساخت پرامپت اجرایی واقعی بر اساس پشته مقصد.",
    path: "/studio/skills",
    accent: "#A78BFA",
    icon: BookOpen,
    metrics: [
      { k: "کل فایل‌های مخزن", v: faNum(DESIGN_LAB_TOTAL_FILES) },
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
    desc: `تست جملهٔ دلخواه روی ${faNum(TOOLKIT_STATS.fonts)} خانواده فونت فارسی، تنظیم طلاکوبی، فاصلهٔ واژه‌ها، گارد خط فارسی و دریافت مستقیم.`,
    path: "/studio/fonts",
    accent: "#E8B33A",
    icon: Type,
    metrics: [
      { k: "خانواده فونت", v: `${faNum(TOOLKIT_STATS.fonts)} فونت` },
      { k: "کنترل نوری", v: "۱۶ پارامتر" },
      { k: "فرمت خروجی", v: "فونت و استایل" },
    ],
  },
  {
    id: "motion",
    num: "۳",
    categoryFa: "موتور فیزیک حرکت",
    title: "استودیو فیزیک حرکت و فنر",
    tagline: "اسیلوسکوپ زنده و شبیه‌ساز سیمی سه‌بعدی معادلات فنر",
    desc: "مانیتور زندهٔ موج میرایی و زمان تثبیت، شبیه‌ساز هندسی سه‌بعدی X/Y، پریست‌های آماده و خروجی کد حرکت.",
    path: "/studio/motion",
    accent: "#22D3EE",
    icon: Gauge,
    metrics: [
      { k: "مانیتور زنده", v: "۲ مانیتور" },
      { k: "الگوهای آماده", v: "۲۰ الگو" },
      { k: "خروجی کد", v: "۴ فرمت" },
    ],
  },
  {
    id: "components",
    num: "۴",
    categoryFa: "کارگاه کامپوننت",
    title: "استودیو کامپوننت و سورس",
    tagline: `۱۴ پیش‌نمایش زنده تطبیقی و کاوشگر ${faNum(TOOLKIT_STATS.components)} کامپوننت واقعی`,
    desc: "پیش‌نمایش تعاملی متناسب با نوع هر کامپوننت، استخراج خودکار پراپس و پکیج‌ها، کاروسل سه‌بعدی و مودال سورس TSX.",
    path: "/studio/components",
    accent: "#34D399",
    icon: Layers,
    metrics: [
      { k: "فایل سورس", v: faNum(TOOLKIT_STATS.components) },
      { k: "مخازن متن‌باز", v: `${faNum(TOTAL_REGISTRIES)} مخزن` },
      { k: "پیش‌نمایش زنده", v: "۱۴ الگو" },
    ],
  },
  {
    id: "sounds",
    num: "۵",
    categoryFa: "آکوستیک و سینت‌سایزر",
    title: "استودیو صدای رویه‌ای",
    tagline: "سینت‌سایزر مرورگر و سکوئنسر ریتم اقلیدسی",
    desc: "طراحی صدا بدون فایل خارجی با کنترل زیر و بمی، فیلتر، ریورب و رندر مستقیم خروجی استریو در قاب بدون اسکرول.",
    path: "/studio/sounds",
    accent: "#FB7185",
    icon: Waves,
    metrics: [
      { k: "رسیپی صوتی", v: `${faNum(TOOLKIT_STATS.sounds)} صدا` },
      { k: "سکوئنسر", v: "ریتم اقلیدسی" },
      { k: "کیفیت خروجی", v: "استریو ۱۶ بیتی" },
    ],
  },
  {
    id: "engines",
    num: "۶",
    categoryFa: "گرافیک شیدر و راست‌به‌چپ",
    title: "آزمایشگاه شیدر و ممیزی RTL",
    tagline: "عدسی اپتیکی موضعی WebGL و ۸ یونیفرم متصل به GPU",
    desc: "عدسی شکست نور موضعی در نقطه نشانگر موس، پراکندگی کروماتیک GLSL، مشاهده سورس شیدر و ممیزی خودکار RTL.",
    path: "/studio/engines",
    accent: "#38BDF8",
    icon: Sparkles,
    metrics: [
      { k: "شیدرهای زنده", v: `${faNum(SHADERS.length)} شیدر` },
      { k: "اپتیک عدسی", v: "شکست موضعی GPU" },
      { k: "ممیزی کد", v: "۱۰ قاعده بومی" },
    ],
  },
  {
    id: "ai",
    num: "۷",
    categoryFa: "مهندسی پرامپت و آموزش مدل",
    title: "کارگاه هوش مصنوعی و پرامپت",
    tagline: "۱۰ الگوی تخصصی پرامپت، دیتاست ۴۸ جفتی و کیت QLoRA",
    desc: "موتور تولید پرامپت تخصصی با ۱۰ معماری متمایز، دیتاست متنوع از ۱۲ رجیستری تمیزشده، استنتاج هیبریدی و کیت آموزش.",
    path: "/studio/ai",
    accent: "#E879F9",
    icon: Brain,
    metrics: [
      { k: "جفت داده طلایی", v: "۴۸ نمونه" },
      { k: "معماری پرامپت", v: "۱۰ الگو" },
      { k: "مدل‌های هدف", v: "۵ مدل" },
    ],
  },
];

export const Dashboard: React.FC = () => {
  const { settings, update } = useAppSettings();
  const [activeStudioId, setActiveStudioId] = useState<string>("skills");
  const [animKey, setAnimKey] = useState<number>(0);
  const reduced = useReducedMotion();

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
    <div
      key={animKey}
      className="mx-auto max-w-6xl space-y-12 overflow-x-hidden px-3 py-5 sm:px-6 sm:py-8"
    >
      {/* =====================================================================
         SECTION 1: PURE PERSIAN COMMAND DECK HEADER
         ===================================================================== */}
      <section
        onPointerMove={trackCardGlow}
        className="relative overflow-hidden rounded-[30px] border border-white/[0.09] bg-[#080A12] p-6 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.95)] sm:p-9"
        style={{
          backgroundImage:
            "radial-gradient(520px circle at var(--mx, 80%) var(--my, 15%), rgba(var(--accent-glow),0.14), transparent 65%)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            background:
              "radial-gradient(75% 95% at 85% 0%, rgba(var(--accent-glow),0.14), transparent 65%)",
          }}
        />

        {/* Top Status Strip (Pure Persian — Zero English) */}
        <motion.div
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_DECK}
          className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4"
        >
          <div className="flex items-center gap-2.5 text-[11.5px] text-zinc-300">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" />
            <span className="font-semibold text-[color:var(--accent)]">
              میزکار یکپارچه آزمایشگاه
            </span>
            <span className="text-zinc-600">·</span>
            <span className="font-numeric text-zinc-400">{todayJalali}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTick(1.15);
              setAnimKey((k) => k + 1);
            }}
            aria-label="پخش مجدد انیمیشن‌ها"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11px] text-zinc-200 transition-colors hover:border-[color:var(--accent)]/40 hover:text-white"
          >
            <RotateCcw className="h-3 w-3 text-[color:var(--accent)]" />
            <span>پخش مجدد انیمیشن‌ها</span>
          </button>
        </motion.div>

        {/* Side-Converging Header Body */}
        <div className="relative z-10 mt-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, x: 64 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SPRING_DECK, delay: 0.08 }}
            className="lg:col-span-7"
          >
            <h1 className="font-hasti text-[32px] leading-tight text-white sm:text-[42px]">
              عرشهٔ فرماندهی و رصدخانهٔ آزمایشگاه
            </h1>
            <p className="mt-2.5 max-w-xl text-[13.5px] leading-relaxed text-zinc-400">
              نمای یکپارچهٔ تمام ابزارها، کنترل زندهٔ رنگ و صدای پلتفرم و دسترسی سریع به{" "}
              <span className="font-numeric">۶</span> استودیوی تخصصی و آتلیه فونت.
            </p>
          </motion.div>

          {/* Live Theme & Audio Calibration Card */}
          <motion.div
            initial={{ opacity: 0, x: -64 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SPRING_DECK, delay: 0.14 }}
            className="rounded-2xl border border-white/[0.09] bg-black/45 p-4 backdrop-blur-xl lg:col-span-5"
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
                    ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200"
                    : "border-white/10 bg-white/[0.03] text-zinc-400"
                )}
              >
                {settings.sound ? (
                  <Volume2 className="h-3 w-3 text-emerald-300" />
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
                      update({ accent: ac.id });
                      soundEngine.playTick(1.1);
                    }}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl border py-2 text-[10px] transition-all",
                      active
                        ? "border-white/50 bg-white/12 font-bold text-white shadow-[0_6px_18px_-8px_rgba(var(--accent-glow),0.55)]"
                        : "border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:border-white/20"
                    )}
                  >
                    <span
                      className="flex h-4 w-4 items-center justify-center rounded-full"
                      style={{ backgroundColor: ac.hex }}
                    >
                      {active && <Check className="h-2.5 w-2.5 text-black" />}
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
         SECTION 2: 4 RADIAL TELEMETRY CARDS (CURSOR AURA + NUMERIC FONT)
         ===================================================================== */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {RADIAL_TELEMETRY.map((item, idx) => {
          const Icon = item.icon;
          const radius = 34;
          const circumference = 2 * Math.PI * radius;
          const dashOffset = circumference * (1 - item.percent / 100);

          return (
            <motion.button
              key={item.id}
              type="button"
              onPointerMove={trackCardGlow}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              whileHover={reduced ? undefined : { y: -6, scale: 1.015 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ ...SPRING_DECK, delay: idx * 0.06 }}
              onClick={() => {
                soundEngine.playTick(1.05);
                navigate(item.path);
              }}
              className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#090B12] p-5 text-start transition-colors hover:border-white/25"
              style={{
                backgroundImage:
                  "radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(var(--accent-glow),0.12), transparent 65%)",
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-zinc-400">{item.tag}</span>
                <Icon
                  className="h-4 w-4 transition-transform duration-300 group-hover:scale-110"
                  style={{ color: item.color }}
                />
              </div>

              <div className="my-5 flex items-center gap-4">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 84 84" className="h-20 w-20 -rotate-90">
                    <circle
                      cx="42"
                      cy="42"
                      r={radius}
                      fill="none"
                      stroke="rgba(255,255,255,0.07)"
                      strokeWidth="5"
                    />
                    <motion.circle
                      cx="42"
                      cy="42"
                      r={radius}
                      fill="none"
                      stroke={item.color}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      initial={{ strokeDashoffset: circumference }}
                      whileInView={{ strokeDashoffset: dashOffset }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 1.1, delay: 0.12 + idx * 0.08, ease: "easeOut" }}
                    />
                  </svg>
                  <span
                    className="font-numeric absolute text-[12px] font-bold"
                    style={{ color: item.color }}
                  >
                    {faNum(item.percent)}٪
                  </span>
                </div>

                <div>
                  <div className="font-numeric text-[28px] font-bold leading-none text-white">
                    {item.valueStr}
                  </div>
                  <div className="mt-1.5 text-[12.5px] font-semibold text-zinc-200">
                    {item.label}
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-zinc-500">{item.sub}</div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] text-zinc-400 transition-colors group-hover:text-white">
                <span>باز کردن میز کار</span>
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
              </div>
            </motion.button>
          );
        })}
      </section>

      {/* =====================================================================
         SECTION 3: INTERACTIVE 7-ROUTE STUDIO COMMAND CONSOLE (NO ENGLISH TAGS)
         ===================================================================== */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2 px-1">
          <h2 className="font-hasti text-[25px] text-white sm:text-[30px]">
            کنسول انتخاب و پیش‌نمایش زندهٔ ۶ استودیو و آتلیه فونت
          </h2>
          <span className="text-[12px] text-zinc-400">
            روی هر استودیو کلیک یا هاور کنید تا مشخصات آن باز شود
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            {STUDIO_DECK.map((st) => {
              const Icon = st.icon;
              const active = st.id === activeStudio.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onMouseEnter={() => setActiveStudioId(st.id)}
                  onClick={() => {
                    soundEngine.playTick(1.05);
                    if (activeStudioId === st.id) {
                      navigate(st.path);
                    } else {
                      setActiveStudioId(st.id);
                    }
                  }}
                  className={cn(
                    "relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-2xl border px-4 py-3 text-start transition-all",
                    active
                      ? "border-white/25 bg-white/[0.07] text-white shadow-lg"
                      : "border-white/[0.06] bg-[#090B12] text-zinc-400 hover:border-white/15 hover:text-zinc-200"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="dashboard-studio-active"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-y-2 start-1 w-[3px] rounded-full"
                      style={{ backgroundColor: st.accent, boxShadow: `0 0 12px ${st.accent}` }}
                    />
                  )}
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        borderColor: `${st.accent}40`,
                        backgroundColor: `${st.accent}15`,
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
                  <span className="font-numeric shrink-0 text-[12px] font-bold text-zinc-500">
                    {st.num}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStudio.id}
                onPointerMove={trackCardGlow}
                initial={{ opacity: 0, y: -16, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.985 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] border border-white/[0.1] bg-[#090C14] p-6 sm:p-8"
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-35"
                  style={{
                    background: `radial-gradient(80% 80% at 20% 0%, ${activeStudio.accent}33, transparent 70%)`,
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
                      بخش {activeStudio.num} از ۷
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
                        initial={{ opacity: 0, y: -12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="rounded-2xl border border-white/[0.08] bg-black/45 p-3.5"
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

                <div className="relative z-10 mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSuccess();
                      navigate(activeStudio.path);
                    }}
                    style={{ backgroundColor: activeStudio.accent }}
                    className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-[13px] font-bold text-[#05060A] shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <span>ورود مستقیم به {activeStudio.title}</span>
                    <ArrowLeft className="h-4 w-4" />
                  </button>

                  <span className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                    <Activity className="h-3.5 w-3.5 text-emerald-400" />
                    <span>ذخیره خودکار تنظیمات در مرورگر فعال است</span>
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* =====================================================================
         SECTION 4: 12-PILLAR KNOWLEDGE SPECTRUM (WATERMARK NUMERALS, NO ENGLISH)
         ===================================================================== */}
      <section className="rounded-[30px] border border-white/[0.09] bg-[#080A11] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:p-9">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-hasti text-[24px] text-white sm:text-[28px]">
            طیف زندهٔ {faNum(TOTAL_PILLARS)} ستون دانش و مهارت‌ها
          </h2>
          <button
            type="button"
            onClick={() => openPillarDirect("all")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/35 bg-violet-500/15 px-4 py-2 text-[11.5px] font-bold text-violet-200 transition-colors hover:bg-violet-500/25"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="font-numeric">
              باز کردن کاوشگر کامل {faNum(DESIGN_LAB_TOTAL_FILES)} اسکیل
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {DESIGN_LAB_PILLARS.map((pillar, idx) => {
            const ratio = Math.max(8, Math.min(100, Math.round((pillar.totalFiles / 850) * 100)));
            const cleanNum = faNum(parseInt(pillar.code, 10));
            return (
              <motion.button
                key={pillar.id}
                type="button"
                whileHover={reduced ? undefined : { y: -3 }}
                onClick={() => openPillarDirect(pillar.id)}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-start transition-colors hover:border-violet-400/45 hover:bg-violet-500/[0.06]"
              >
                {/* Watermarked Engraved Background Number */}
                <span
                  aria-hidden
                  className="font-numeric pointer-events-none absolute -bottom-2 end-3 select-none text-[46px] font-bold leading-none text-white/[0.045] transition-colors group-hover:text-white/[0.09]"
                >
                  {cleanNum}
                </span>

                <div className="relative z-10 flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="truncate font-bold text-zinc-100 group-hover:text-white">
                    {pillar.titleFa}
                  </span>
                  <span className="font-numeric shrink-0 text-[10.5px] text-zinc-400">
                    {faNum(pillar.totalFiles)} فایل · {faNum(pillar.subcategories.length)} زیرشاخه
                  </span>
                </div>

                <div className="relative z-10 mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div
                    initial={{ width: "0%" }}
                    whileInView={{ width: `${ratio}%` }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.85, delay: 0.08 + idx * 0.03, ease: "easeOut" }}
                    className="h-full rounded-full bg-gradient-to-l from-violet-400 via-cyan-400 to-[color:var(--accent)]"
                  />
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

/** @alias */
export default Dashboard;
