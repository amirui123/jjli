/**
 * Domain-distinct architectural prompt recipes, 5-target structural compiler,
 * and client-side dataset quality validator for AI Studio.
 */

export type RecipeId =
  | "kinetic-typography"
  | "fintech-shatab-card"
  | "magnetic-nav-dock"
  | "rtl-data-grid"
  | "webgl-hero-shader"
  | "jalali-date-picker"
  | "ai-streaming-panel"
  | "bottom-sheet-modal"
  | "otp-auth-flow"
  | "procedural-sound-ux";

export type RecipeCategory =
  "typography-ui" | "fintech-forms" | "motion-nav" | "webgl-audio" | "ai-dialogs";

export type TargetModelId = "claude-4-sonnet" | "gpt-4o" | "o3" | "gemini-2.5-pro" | "cursor-agent";

export type OutputLevel = "architecture-code" | "production-tests";

export interface TargetModelMeta {
  id: TargetModelId;
  label: string;
  syntaxBadge: string;
  descFa: string;
}

export const TARGET_MODELS: TargetModelMeta[] = [
  {
    id: "claude-4-sonnet",
    label: "Claude 4 / Sonnet",
    syntaxBadge: "XML",
    descFa: "تگ‌های معنایی XML؛ کانتکست در بالا و تسک در انتها",
  },
  {
    id: "gpt-4o",
    label: "GPT-4o",
    syntaxBadge: "Phased",
    descFa: "فازهای شماره‌گذاری‌شده + اسکیمای تایپ‌اسکریپت و چک‌لیست",
  },
  {
    id: "o3",
    label: "o3 / Reasoning",
    syntaxBadge: "Zero-CoT",
    descFa: "مشخصات فشرده با جداکننده ### بدون دستور CoT یا تکرار",
  },
  {
    id: "gemini-2.5-pro",
    label: "Gemini 2.5 Pro",
    syntaxBadge: "4-Part",
    descFa: "چارچوب ۴بخشی (پرسونا، کانتکست، تسک، فرمت) + لنگر انتهایی",
  },
  {
    id: "cursor-agent",
    label: "Cursor Agent",
    syntaxBadge: ".mdc",
    descFa: "قانون .cursor/rules/*.mdc با YAML frontmatter و دستور CLI",
  },
];

export const RECIPE_CATEGORY_LABELS: Record<RecipeCategory | "all", string> = {
  all: "همه الگوها",
  "typography-ui": "تایپوگرافی و گرید",
  "fintech-forms": "فین‌تک و فرم",
  "motion-nav": "موشن و ناوبری",
  "webgl-audio": "WebGL و صدا",
  "ai-dialogs": "هوش مصنوعی و دیالوگ",
};

export interface PromptRecipe {
  id: RecipeId;
  label: string;
  subtitle: string;
  category: RecipeCategory;
  accent: string;
  globs: string;
  skillSlug: string;
  persona: string;
  stateMachine: string[];
  architectureContract: string[];
  rtlCssRules: string[];
  a11yAndPerfRules: string[];
  antiPatterns: string[];
  acceptanceCriteria: string[];
  edgeCaseMatrix: { caseName: string; guard: string }[];
  verifyCli: string;
  starterCode: string;
}

export const PROMPT_RECIPES: PromptRecipe[] = [
  {
    id: "kinetic-typography",
    label: "تایپوگرافی جنبشی فارسی",
    subtitle: "split(/\\s+/) · Intl.Segmenter · بدون گسست حروف",
    category: "typography-ui",
    accent: "#E8B33A",
    globs: "src/components/**/*Text*.tsx,src/pages/**/*.tsx",
    skillSlug: "persian-rtl-and-bidi-rules",
    persona: "مهندس ارشد تایپوگرافی خط فارسی (Cursive Script) و موشن ۱۲۰ فریم",
    stateMachine: [
      "IDLE -> SEGMENTING (tokenizing Persian phrase via split(/\\s+/) + Intl.Segmenter('fa', { granularity: 'word' }))",
      "SEGMENTING -> STAGGER_ENTER (staggerChildren: 0.045, spring k=280, d=26, m=0.8)",
      "REDUCED_MOTION -> INSTANT_FADE (disable translateY/blur filter; opacity 0 -> 1 in 120ms)",
    ],
    architectureContract: [
      "توکنایز متن فقط در مرز واژه با `phrase.trim().split(/\\s+/)` و fallback به `Intl.Segmenter('fa', { granularity: 'word' })` انجام شود.",
      "فونت تیتر `<h1>` با `.font-hasti` (leading >= 2.2 برای نستعلیق/هستی) و متن بدنه با `Vazirmatn` (`leading-[1.85]`).",
      "فاصله‌گذاری حروف روی کل متن فارسی قفل روی `letter-spacing: normal` (۰px) بماند تا اتصال حروف میانی/آغازی حفظ شود.",
      "آپتیک‌های فیلتر (`blur`) فقط با `will-change: transform, opacity` و سقف `<= 6px` تا افت فریم ایجاد نشود.",
    ],
    rtlCssRules: [
      'رشته‌های مختلط لاتین درون جمله فارسی (نام API یا نسخه) درون `<bdi dir="ltr">` ایزوله شوند.',
      'جهت چیدمان `flex-wrap` از `dir="rtl"` و فاصله منطقی `gap-x-1.5 gap-y-1` استفاده کند.',
    ],
    a11yAndPerfRules: [
      'روی کانتینر والد `aria-label={fullSentence}` قرار بگیرد و spanهای کلمه‌به‌کلمه `aria-hidden="true"` باشند تا صفحه‌خوان کلمات را تکه‌تکه نخواند.',
      "بررسی `useReducedMotion()` اجباری است؛ در حالت کاهش حرکت جابه‌جایی و بلور به محوشدگی ساده تبدیل شود.",
    ],
    antiPatterns: [
      'هرگز از `.split("")` یا تفکیک کاراکتر-محور روی متن فارسی/عربی استفاده نکن (اتصال حروف را می‌شکند).',
      "هرگز `tracking-wide`، `tracking-widest` یا `letter-spacing` مثبت روی فارسی نگذار.",
      "هرگز روی تگ‌های `<motion.*>` کلاس `transition-all` یا `transition-transform` قرار نده.",
    ],
    acceptanceCriteria: [
      "جمله آزمایشی «در امتدادِ نور، هر خط جان می‌گیرد» بدون شکستن نیم‌فاصله و حروف «گ/ی» به ترتیب واژه‌ها ظاهر شود.",
      "صفحه‌خوان جمله کامل را یکپارچه بخواند و کل زمان ورود زیر ۶۵۰ms تکمیل شود.",
    ],
    edgeCaseMatrix: [
      {
        caseName: "وجود نیم‌فاصله (ZWNJ) در «می‌گیرد»",
        guard: "split(/\\s+/) نیم‌فاصله را نمی‌شکند",
      },
      {
        caseName: "عبارت ترکیبی فارسی + English Token",
        guard: 'بسته‌بندی توکن لاتین در <bdi dir="ltr">',
      },
      {
        caseName: "prefers-reduced-motion: reduce",
        guard: "حذف فیلتر blur و translateY؛ فقط opacity",
      },
    ],
    verifyCli: "npx tsc --noEmit && npx eslint src/components/",
    starterCode: `import React, { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface KineticPersianHeadlineProps {
  text: string;
  className?: string;
}

export const KineticPersianHeadline: React.FC<KineticPersianHeadlineProps> = ({ text, className }) => {
  const reduced = useReducedMotion();
  const words = useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) return [];
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
      const seg = new Intl.Segmenter("fa", { granularity: "word" });
      return Array.from(seg.segment(trimmed))
        .filter((s) => s.segment.trim().length > 0)
        .map((s) => s.segment);
    }
    return trimmed.split(/\\s+/);
  }, [text]);

  return (
    <h1
      aria-label={text}
      className={\`font-hasti flex flex-wrap gap-x-2 gap-y-1 text-start tracking-normal \${className ?? ""}\`}
      style={{ letterSpacing: "normal" }}
    >
      {words.map((word, idx) => (
        <motion.span
          key={\`\${word}-\${idx}\`}
          aria-hidden="true"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, filter: "blur(4px)" }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ type: "spring", stiffness: 280, damping: 26, delay: reduced ? 0 : idx * 0.045 }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </h1>
  );
};`,
  },
  {
    id: "fintech-shatab-card",
    label: "کارت بانکی شتاب و شبا",
    subtitle: "Luhn Mod-10 · تشخیص BIN · شبا ISO-7064 · OLED #05060A",
    category: "fintech-forms",
    accent: "#2DD4BF",
    globs: "src/components/**/*Card*.tsx,src/components/**/*Shatab*.tsx",
    skillSlug: "persian-rtl-and-bidi-rules",
    persona: "معمار ارشد سیستم‌های پرداخت بانکی ایران (شتاب/شاپرک) و گرافیک سه بعدی ۶۰fps",
    stateMachine: [
      "INPUT_NORMALIZE (convert ۰-۹ / ٠-٩ to ASCII 0-9, strip non-digits, clamp 16/24 len)",
      "DETECT_BIN (match 6-digit prefix against Iranian bank registry: 603799 Melli, 610433 Mellat, 621986 Saman, 622106 Parsian, 603769 Saderat)",
      "VALIDATE_LUHN_AND_IBAN (Luhn Mod-10 for 16-digit PAN; ISO-7064 Mod-97-10 on IR + 24 digits)",
      "POINTER_TILT (useMotionValue x/y -> useSpring -> useTransform RTL mirrored -rotateY)",
    ],
    architectureContract: [
      "اعتبارسنجی شماره کارت ۱۶ رقمی با الگوریتم دقیق Luhn Mod-10 و تشخیص بانک صادرکننده با پیش‌شماره ۶ رقمی (BIN).",
      "اعتبارسنجی شماره شبا (۲۶ کاراکتر `IR` + ۲۴ رقم) با جابه‌جایی ۴ کاراکتر اول به انتها، تبدیل `I=18, R=27` و باقی‌مانده `mod 97 === 1` (محاسبه بدون سرریز `BigInt` یا تکه‌بندی).",
      "زاویه چرخش سه‌بعدی کارت با `useMotionValue` + `useSpring(k=240, d=24)` و قرینه‌سازی در RTL (`rotateY` معکوس) خارج از `useState`.",
    ],
    rtlCssRules: [
      'شماره کارت، تاریخ انقضا (`MM/YY`)، CVV2 و شبا حتماً درون `<bdi dir="ltr">` و با کلاس `.font-numeric` (`tabular-nums`, `ss01`) رندر شوند.',
      "بوم کارت روی `#05060A` و `#0B0D14` با حاشیه `oklch` اسپکیولار و بدون `#000000` خالص طراحی شود.",
    ],
    a11yAndPerfRules: [
      'ورودی عددی با `type="text"`، `inputMode="numeric"` و `autoComplete="cc-number"` (هرگز `type="number"`).',
      'نام بانک تشخیص‌داده‌شده و خطای Luhn درون ناحیه `aria-live="polite"` به کاربر اعلام شود.',
    ],
    antiPatterns: [
      "هرگز مختصات `onPointerMove` را در `useState` ذخیره نکن (باعث re-render در هر فریم می‌شود).",
      "هرگز `#000000` مطلق در پس‌زمینه کارت OLED به‌کار نبر.",
      'هرگز شماره کارت یا شبا را بدون `dir="ltr"` رندر نکن.',
    ],
    acceptanceCriteria: [
      "ورود شماره کارت با ارقام فارسی «۶۰۳۷۹۹...» نام بانک «ملی ایران» و وضعیت اعتبار Luhn را درجا نمایش دهد.",
      "شماره شبا نامعتبر با پیام خطای Mod-97 و تغییر حالت نشانگر اعتبار متوقف شود.",
    ],
    edgeCaseMatrix: [
      {
        caseName: "چسباندن شماره کارت با خط تیره و ارقام فارسی",
        guard: "نرمال‌سازی ۰-۹ به 0-9 و گروه‌بندی ۴تایی",
      },
      {
        caseName: "محاسبه Mod-97 روی ۲۸ رقم بدون BigInt overflow",
        guard: "محاسبه چرخه‌ای remainder = (remainder * 10 + digit) % 97",
      },
      {
        caseName: "عدم پشتیبانی از چرخش در reduced motion",
        guard: "صفر کردن rotateX/rotateY وقتی useReducedMotion() true است",
      },
    ],
    verifyCli: "npx tsc --noEmit && npx eslint src/components/",
    starterCode: `export const IR_BANK_BINS: Record<string, string> = {
  "603799": "بانک ملی ایران",
  "610433": "بانک ملت",
  "621986": "بانک سامان",
  "622106": "بانک پارسیان",
  "603769": "بانک صادرات",
  "589210": "بانک سپه",
};

export function normalizeDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\\D/g, "");
}

export function isValidLuhn(pan: string): boolean {
  const digits = normalizeDigits(pan);
  if (digits.length !== 16) return false;
  let sum = 0;
  for (let i = 0; i < 16; i++) {
    let n = Number(digits[15 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

export function isValidIranIban(ibanRaw: string): boolean {
  const clean = ibanRaw.replace(/\\s+/g, "").toUpperCase();
  if (!/^IR\\d{24}$/.test(clean)) return false;
  const rearranged = clean.slice(4) + "1827" + clean.slice(2, 4);
  let mod = 0;
  for (const ch of rearranged) {
    mod = (mod * 10 + Number(ch)) % 97;
  }
  return mod === 1;
}`,
  },
  {
    id: "magnetic-nav-dock",
    label: "داک ناوبری مغناطیسی RTL",
    subtitle: "useMotionValue(Infinity) · فنر سریع k=420 · Roving TabIndex",
    category: "motion-nav",
    accent: "#6366F1",
    globs: "src/components/**/*Dock*.tsx,src/components/**/*Nav*.tsx",
    skillSlug: "persian-rtl-and-bidi-rules",
    persona: "مهندس تعاملات فیزیکی (Apple Dock Physics) و دسترس‌پذیری صفحه‌کلید W3C APG",
    stateMachine: [
      "DOCK_REST (mouseX = useMotionValue(Infinity); item scale = 1.0)",
      "HOVER_PROXIMITY (pointerMove updates mouseX; Gaussian falloff exp(-d^2 / (2*sigma^2)) maps distance -> width/scale)",
      "SPRING_SETTLE (useSpring with crisp stiffness=420, damping=28, mass=0.6)",
      "ROVING_FOCUS (ArrowLeft -> next item in RTL, ArrowRight -> prev item, Home/End)",
    ],
    architectureContract: [
      "فاصله افقی نشانگر تا مرکز هر آیتم در `useTransform(mouseX, ...)` با تابع گاوسی/کسینوسی نرم و فنر تیز `stiffness: 420, damping: 28, mass: 0.6` محاسبه شود.",
      "مقدار اولیه و خروج نشانگر `mouseX.set(Infinity)` باشد تا تمام آیکون‌ها در حالت استراحت یک‌دست بمانند.",
      "فراخوانی `soundEngine.playTick()` هنگام تغییر فوکوس یا کلیک آیتم داک (با احترام به تنظیم صدا).",
    ],
    rtlCssRules: [
      "فاصله بین آیتم‌ها و حاشیه‌ها فقط با کلاس‌های منطقی (`ps-*`, `pe-*`, `gap-2`) تعریف شود.",
      "در عرض موبایل یا دستگاه لمسی (`hover: none`)، نوار با `scroll-snap-type: x proximity` قابل اسکرول افقی باشد.",
    ],
    a11yAndPerfRules: [
      'کانتینر دارای `role="navigation"` و `aria-label` فارسی؛ هر دکمه `type="button"` با تولتیپ قابل‌نمایش در `:focus-visible`.',
      "پشتیبانی کامل از ناوبری RTL: کلید `ArrowLeft` به آیتم بعدی و `ArrowRight` به آیتم قبلی می‌رود.",
    ],
    antiPatterns: [
      "هرگز `getBoundingClientRect()` را داخل بدنه `render` صدا نزن (فقط درون رویداد pointer یا ref خوانده شود).",
      "هرگز تعامل لمسی موبایل را پشت افکت hover قفل نکن.",
    ],
    acceptanceCriteria: [
      "با حرکت سریع موس روی داک، بزرگ‌نمایی همسایه‌ها بدون پرش فریم و بدون re-render در React DevTools انجام شود.",
      "با کلیدهای `ArrowLeft`/`ArrowRight`/`Home`/`End` فوکوس بین تمام آیتم‌ها بچرخد.",
    ],
    edgeCaseMatrix: [
      { caseName: "خروج سریع نشانگر از لبه داک", guard: "onPointerLeave -> mouseX.set(Infinity)" },
      {
        caseName: "حالت کاهش حرکت کاربر",
        guard: "ثابت ماندن ابعاد آیکون (scale=1) هنگام reduceMotion",
      },
      { caseName: "صفحه لمسی بدون موس", guard: "اسکرول افقی snap-x-soft بدون افکت hover چسبنده" },
    ],
    verifyCli: "npx tsc --noEmit && npx eslint src/components/",
    starterCode: `import React, { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion, type MotionValue } from "framer-motion";

const SPRING = { stiffness: 420, damping: 28, mass: 0.6 };

export const DockItem: React.FC<{
  label: string;
  mouseX: MotionValue<number>;
  tabIndex: number;
  onActivate: () => void;
  onKeyNav: (e: React.KeyboardEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
}> = ({ label, mouseX, tabIndex, onActivate, onKeyNav, children }) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const reduced = useReducedMotion();

  const distance = useTransform(mouseX, (val) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || !Number.isFinite(val)) return 9999;
    return val - (rect.left + rect.width / 2);
  });

  const rawSize = useTransform(distance, (d) => {
    if (reduced || Math.abs(d) > 160) return 44;
    const gaussian = Math.exp(-(d * d) / (2 * 64 * 64));
    return 44 + 22 * gaussian;
  });
  const size = useSpring(rawSize, SPRING);

  return (
    <motion.button
      ref={ref}
      type="button"
      tabIndex={tabIndex}
      aria-label={label}
      onClick={onActivate}
      onKeyDown={onKeyNav}
      style={{ width: size, height: size }}
      className="relative flex shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-[#0B0D14] text-zinc-200 hover:border-white/25"
    >
      {children}
    </motion.button>
  );
};`,
  },
  {
    id: "rtl-data-grid",
    label: "جدول داده و مالی RTL",
    subtitle: "sticky start-0 · tabular-nums ss01 · aria-sort",
    category: "typography-ui",
    accent: "#34D399",
    globs: "src/components/**/*Grid*.tsx,src/components/**/*Table*.tsx",
    skillSlug: "wcag-apg-accessibility-rules",
    persona: "معمار گریدهای مالی پرتراکم (High Data-Ink) و استانداردهای جدول دسترس‌پذیر W3C",
    stateMachine: [
      "IDLE_SORT (sortKey, sortDir: 'asc' | 'desc' | 'none')",
      "SORT_COMPARE (deterministic comparator: Intl.Collator('fa') for strings, numeric diff for numbers)",
      "SCROLL_CONTAINER (horizontal scroll with sticky start-0 first column + scrollbar-gutter: stable)",
    ],
    architectureContract: [
      "ستون نخست شناسه/نام با کلاس منطقی `sticky start-0 z-10 bg-[#0B0C10]` در اسکرول افقی قفل بماند.",
      "کانتینر اسکرول دارای `scrollbar-gutter: stable` باشد تا هنگام فیلتر شدن سطرها عرض جدول نلرزد.",
      "مقایسه‌گر مرتب‌سازی برای متون از `new Intl.Collator('fa').compare(a, b)` و برای مقادیر عددی از مقایسه عددی قطعی استفاده کند.",
    ],
    rtlCssRules: [
      'ستون‌های عددی، درصد سود/زیان و شناسه‌های لاتین با `.font-numeric` (`tabular-nums`, `"ss01" 1`) و اعداد منفی/کدها درون `<bdi dir="ltr">` رندر شوند.',
      "تراز متون فارسی همیشه `text-start` باشد؛ هرگز از `left-0` یا `text-left` استفاده نشود.",
    ],
    a11yAndPerfRules: [
      'سرستون‌های قابل مرتب‌سازی باید `<th scope="col" aria-sort={...}>` و دکمه `type="button"` با برچسب وضعیت مرتب‌سازی داشته باشند.',
      "تمایز ردیف‌ها با حاشیه ظریف `border-white/[0.06]` و کنتراست >= 4.5:1 روی `#05060A` حفظ شود.",
    ],
    antiPatterns: [
      "هرگز برای ستون چسبان راست از `left-0` یا `right-0` فیزیکی استفاده نکن (فقط `start-0`).",
      "هرگز اعداد مالی را با فونت proportional بدون `tabular-nums` نمایش نده.",
    ],
    acceptanceCriteria: [
      "با کلیک یا Enter روی سرستون، ویژگی `aria-sort` بین `ascending` و `descending` تغییر کند و ستون اعداد هم‌تراز عمودی بماند.",
      "اسکرول افقی در موبایل ستون نخست را سمت راست (start) ثابت نگه دارد.",
    ],
    edgeCaseMatrix: [
      {
        caseName: "اعداد منفی و علامت درصد کنار متن فارسی",
        guard: '<bdi dir="ltr" className="font-numeric">-2.45%</bdi>',
      },
      {
        caseName: "تغییر تعداد ردیف از ۲۰ به ۲ و حذف اسکرول‌بار",
        guard: "اعمال scrollbar-gutter: stable روی کانتینر",
      },
      {
        caseName: "داده‌های خالی پس از جستجو",
        guard: 'نمایش EmptyState با colspan کامل و aria-live="polite"',
      },
    ],
    verifyCli: "npx tsc --noEmit && npx eslint src/components/",
    starterCode: `import React, { useMemo, useState } from "react";

export interface TxRow {
  id: string;
  titleFa: string;
  amountIrr: number;
  deltaPct: number;
}

export const RtlDataGrid: React.FC<{ rows: TxRow[] }> = ({ rows }) => {
  const [sortKey, setSortKey] = useState<keyof TxRow>("amountIrr");
  const [dir, setDir] = useState<"ascending" | "descending">("descending");

  const sorted = useMemo(() => {
    const collator = new Intl.Collator("fa");
    return [...rows].sort((a, b) => {
      const mul = dir === "ascending" ? 1 : -1;
      if (sortKey === "titleFa" || sortKey === "id") return collator.compare(a[sortKey], b[sortKey]) * mul;
      return (a[sortKey] - b[sortKey]) * mul;
    });
  }, [rows, sortKey, dir]);

  const toggle = (key: keyof TxRow) => {
    if (sortKey === key) setDir((d) => (d === "ascending" ? "descending" : "ascending"));
    else {
      setSortKey(key);
      setDir("descending");
    }
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#05060A]" style={{ scrollbarGutter: "stable" }}>
      <table className="w-full border-collapse text-start text-[13px]">
        <thead className="border-b border-white/10 bg-[#0B0C10] text-zinc-400">
          <tr>
            <th scope="col" aria-sort={sortKey === "titleFa" ? dir : "none"} className="sticky start-0 bg-[#0B0C10] px-4 py-2.5 text-start">
              <button type="button" onClick={() => toggle("titleFa")} className="font-bold text-zinc-200">شرح تراکنش</button>
            </th>
            <th scope="col" aria-sort={sortKey === "amountIrr" ? dir : "none"} className="px-4 py-2.5 text-start">
              <button type="button" onClick={() => toggle("amountIrr")} className="font-bold text-zinc-200">مبلغ (ریال)</button>
            </th>
            <th scope="col" aria-sort={sortKey === "deltaPct" ? dir : "none"} className="px-4 py-2.5 text-start">
              <button type="button" onClick={() => toggle("deltaPct")} className="font-bold text-zinc-200">تغییر</button>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.06]">
          {sorted.map((r) => (
            <tr key={r.id} className="hover:bg-white/[0.03]">
              <td className="sticky start-0 bg-[#05060A] px-4 py-2.5 text-zinc-100">{r.titleFa}</td>
              <td className="font-numeric px-4 py-2.5 text-zinc-200">{r.amountIrr.toLocaleString("fa-IR")}</td>
              <td className="px-4 py-2.5"><bdi dir="ltr" className="font-numeric">{r.deltaPct > 0 ? \`+\${r.deltaPct}%\` : \`\${r.deltaPct}%\`}</bdi></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};`,
  },
  {
    id: "webgl-hero-shader",
    label: "شیدر هیرو WebGL با لنز موضعی",
    subtitle: "GLSL ES 1.0 localOpticWarp · Context Loss · IO Pause",
    category: "webgl-audio",
    accent: "#22D3EE",
    globs: "src/engines/**/*shader*.ts,src/components/**/*Shader*.tsx",
    skillSlug: "threejs-webgl",
    persona: "مهندس ارشد گرافیک GLSL ES 1.0 و مدیریت چرخه حیات WebGL در مرورگر",
    stateMachine: [
      "INIT_GL (compile vertex+fragment shaders, bind quad VBO, cache uniform locations)",
      "OPTICAL_FRAME (lerp u_mouseActive 0..1 on pointerenter/leave; compute localOpticWarp without global scene shift)",
      "VISIBILITY_GATE (pause RAF when IntersectionObserver isIntersecting===false OR document.hidden===true)",
      "CONTEXT_RECOVERY (preventDefault on webglcontextlost; re-compile & re-bind on webglcontextrestored; deleteBuffer/deleteProgram on unmount)",
    ],
    architectureContract: [
      "در Fragment Shader تابع `localOpticWarp(vec2 p, vec2 mScaled, float active, float lens)` فقط ناحیه اطراف نشانگر (`exp(-dot(d, d) * 5.2) * u_lens * u_mouseActive`) را منبسط/منکسر کند؛ بقیه صحنه کاملاً ثابت بماند.",
      "انحراف کروماتیک RGB (`u_chroma`) و تیرگی اپتیکال لبه (`u_vignette`) مستقیماً درون شیدر محاسبه شوند.",
      "ایجاد شنونده‌های `webglcontextlost` (با `e.preventDefault()`) و `webglcontextrestored` به‌همراه آزادسازی `gl.deleteBuffer`/`gl.deleteProgram`/`gl.deleteShader` در cleanup.",
    ],
    rtlCssRules: [
      'تگ `<canvas dir="ltr">` زیر لایه متنی RTL قرار گیرد و متن روی شیدر روی اسکریمی با کنتراست `>= 4.5:1` نسبت به `#05060A` قرار بگیرد.',
      "کنترل‌های توقف/تنظیم روی بوم با `start-*` و `end-*` منطقی چیده شوند.",
    ],
    a11yAndPerfRules: [
      "حلقه `requestAnimationFrame` با `IntersectionObserver` و رویداد `visibilitychange` (`document.hidden`) در پس‌زمینه متوقف شود.",
      "در حالت `prefers-reduced-motion: reduce` مقدار `u_time` فریز شود و دکمه توقف/پخش با `aria-pressed` در دسترس باشد.",
    ],
    antiPatterns: [
      "هرگز کل صحنه را با `scene(p + u_mouse * 0.35, t)` جابه‌جا نکن (حس کشیدن ویدیو ایجاد می‌کند).",
      "هرگز بافرها و پروگرم‌های WebGL را هنگام unmount رها نکن.",
    ],
    acceptanceCriteria: [
      "حرکت نشانگر موس فقط حروف/بافت زیر شعاع لنز را بزرگ‌نمایی کند و حروف اطراف ثابت بمانند.",
      "با شبیه‌سازی `WEBGL_lose_context` خطای کنسول ثبت نشود و پس از restore دوباره رندر شود.",
    ],
    edgeCaseMatrix: [
      { caseName: "خروج کارت شیدر از viewport", guard: "IntersectionObserver توقف حلقه RAF" },
      {
        caseName: "devicePixelRatio > 2 روی نمایشگر Retina",
        guard: "محدودسازی DPR به Math.min(window.devicePixelRatio, 2)",
      },
      {
        caseName: "عدم پشتیبانی WebGL در مرورگر",
        guard: "نمایش پس‌زمینه گرادیانت CSS امن بدون crash",
      },
    ],
    verifyCli: "npx tsc --noEmit && npx eslint src/engines/ src/components/",
    starterCode: `// GLSL ES 1.0 localized optical dome lens — NO global scene(p + m) shift
export const LOCAL_LENS_GLSL = /* glsl */ \`
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_mouseActive;
uniform float u_lens;
uniform float u_chroma;

vec2 localOpticWarp(vec2 p, vec2 mScaled) {
  vec2 d = p - mScaled;
  float r2 = dot(d, d);
  float mask = exp(-r2 * 5.2) * u_lens * u_mouseActive;
  return p - d * mask * 0.42;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
  vec2 mScaled = u_mouse * vec2(u_res.x / min(u_res.x, u_res.y), u_res.y / min(u_res.x, u_res.y));
  vec2 warped = localOpticWarp(uv, mScaled);
  float dist = length(warped - mScaled);
  float cShift = u_chroma * 0.014 * exp(-dist * dist * 4.5) * u_mouseActive;
  float r = 0.5 + 0.5 * sin((warped.x + cShift) * 8.0 + u_time);
  float g = 0.5 + 0.5 * sin(warped.y * 8.0 - u_time * 0.8);
  float b = 0.5 + 0.5 * cos((warped.x - cShift) * 8.0 + u_time * 1.2);
  gl_FragColor = vec4(vec3(r * 0.25, g * 0.55, b * 0.85) + vec3(0.02, 0.024, 0.04), 1.0);
}\`;`,
  },
  {
    id: "jalali-date-picker",
    label: "انتخابگر تاریخ و بازه جلالی",
    subtitle: "چرخه‌ ۳۳ساله کبیسه · ناوبری RTL Grid · rounded-s/e-full",
    category: "fintech-forms",
    accent: "#F59E0B",
    globs: "src/components/**/*Calendar*.tsx,src/components/**/*Jalali*.tsx",
    skillSlug: "persian-rtl-and-bidi-rules",
    persona: "متخصص تقویم جلالی (شمسی) و الگوی W3C ARIA APG Date Picker Grid",
    stateMachine: [
      "VIEW_MONTH (activeJYear, activeJMonth 1..12; compute daysInMonth via 33-year leap cycle)",
      "RANGE_PICK (startDate | null, endDate | null, hoverDate | null; swap if end < start)",
      "GRID_NAV (ArrowLeft = +1 day in RTL, ArrowRight = -1 day, ArrowDown = +7, ArrowUp = -7, PageUp/Down = -/+1 month)",
    ],
    architectureContract: [
      "تبدیل و اعتبارسنجی سال کبیسه شمسی با چرخه ۳۳ساله (`[1, 5, 9, 13, 17, 22, 26, 30].includes(year % 33)`) و هماهنگی کامل با `Intl.DateTimeFormat('fa-IR-u-ca-persian')` بدون نیاز به کتابخانه حجیم.",
      "پشتیبانی از انتخاب بازه (`rangeStart` تا `rangeEnd`) با پیش‌نمایش هاور (`hoverPreview`) قبل از کلیک دوم.",
      "محاسبه روز هفته آغاز هر ماه (`۰ = شنبه` تا `۶ = جمعه`) در گرید ۷ستونه.",
    ],
    rtlCssRules: [
      "سرستون هفتگی از راست به چپ: `ش · ی · د · س · چ · پ · ج`.",
      "گوشه‌های گرد ابتدای بازه از راست و انتهای بازه از چپ حتماً با `rounded-s-full` و `rounded-e-full` منطقی باشند.",
      "اعداد روزهای تقویم با `.font-numeric` (`tabular-nums`, `ss01`) بدون پرش ستونی چیده شوند.",
    ],
    a11yAndPerfRules: [
      'اجرای دقیق الگوی W3C APG Grid: `role="grid"`، `role="row"`، `role="gridcell"` و `aria-selected` روی روزهای بازه.',
      "در RTL، فشار دادن `ArrowLeft` به روز بعدی (به سمت چپ) و `ArrowRight` به روز قبلی (به سمت راست) حرکت کند.",
    ],
    antiPatterns: [
      "هرگز `rounded-l-full` یا `rounded-r-full` فیزیکی برای دو سر بازه تاریخی به‌کار نبر.",
      "هرگز کلیدهای جهت‌نمای گرید را با ترتیب LTR چپ‌به‌راست اشتباه نگیر.",
    ],
    acceptanceCriteria: [
      "اسفند سال‌های کبیسه مثل ۱۴۰۳ دقیقاً ۳۰ روز و سال‌های عادی مثل ۱۴۰۴ دقیقاً ۲۹ روز داشته باشد.",
      "انتخاب بازه با کیبورد (`ArrowLeft`/`Enter`) کاملاً بدون موس انجام‌پذیر باشد.",
    ],
    edgeCaseMatrix: [
      {
        caseName: "انتخاب تاریخ پایان قبل از تاریخ شروع",
        guard: "جابه‌جایی خودکار start/end در حالت RANGE_PICK",
      },
      {
        caseName: "اسفند سال کبیسه ۳۰ روزه (۱۴۰۳)",
        guard: "isJalaliLeap(1403) === true -> 30 days",
      },
      {
        caseName: "فوکوس بین ماه‌ها با PageUp/PageDown",
        guard: "انتقال ماه و نگه‌داشتن روز معتبر در ماه جدید",
      },
    ],
    verifyCli: "npx tsc --noEmit && npx eslint src/components/",
    starterCode: `const JALALI_LEAP_MOD33 = new Set([1, 5, 9, 13, 17, 22, 26, 30]);

export function isJalaliLeap(jYear: number): boolean {
  const mod = ((jYear % 33) + 33) % 33;
  return JALALI_LEAP_MOD33.has(mod);
}

export function jalaliMonthDays(jYear: number, jMonth: number): number {
  if (jMonth <= 6) return 31;
  if (jMonth <= 11) return 30;
  return isJalaliLeap(jYear) ? 30 : 29;
}

export const JALALI_WEEKDAYS_SHORT = ["ش", "ی", "د", "س", "چ", "پ", "ج"] as const;`,
  },
  {
    id: "ai-streaming-panel",
    label: "پنل استریم و استدلال AI",
    subtitle: "SSE ReadableStream rAF · قفل اسکرول کاربر · کپی ایمن",
    category: "ai-dialogs",
    accent: "#A78BFA",
    globs: "src/components/**/*Ai*.tsx,src/components/**/*Chat*.tsx",
    skillSlug: "wcag-apg-accessibility-rules",
    persona: "معمار رابط‌های گفت‌وگوی زنده هوش مصنوعی (Prompt Kit / Assistant UI) با فوکوس بر RTL",
    stateMachine: [
      "IDLE -> CONNECTING (AbortController ready, clear previous token buffer)",
      "STREAMING (ReadableStream chunk decode -> pendingBuffer -> requestAnimationFrame batch flush)",
      "USER_SCROLL_DETACHED (if scrollHeight - scrollTop - clientHeight > 32, pause auto-scroll & show jump-to-bottom pill)",
      "TOOL_APPROVAL_GATE -> COMPLETED (render interactive tool-call approval & safe LTR code copy)",
    ],
    architectureContract: [
      "خوانش استریم SSE با `ReadableStream` و تجمیع توکن‌ها در `requestAnimationFrame` به‌جای `setState` به ازای هر بایت.",
      "تشخیص اسکرول کاربر به بالا (`autoScrollPaused = true` وقتی فاصله از انتها > ۳۲px باشد) و توقف اسکرول خودکار تا زمانی که کاربر دکمه «پرش به انتها» را بزند.",
      "بخش استدلال زنجیره‌ای (Thinking) با الگوی Disclosure (`aria-expanded`, `aria-controls`) و کارت تایید اجرای ابزار (Tool Approval).",
    ],
    rtlCssRules: [
      "متن استریم فارسی با فونت `Vazirmatn` (`13.5px`، `leading-[1.85]`, `text-start`) نمایش داده شود (هرگز `Hasti`).",
      'بلوک‌های کد و مسیر فایل درون `<bdi dir="ltr">` و `font-mono` همراه با دکمه کپی ایمن قرار گیرند.',
    ],
    a11yAndPerfRules: [
      'وضعیت اتمام یا خطای پاسخ در `aria-live="polite"` به‌صورت خلاصه اعلام شود (نه خواندن هر توکن!).',
      "دکمه توقف تولید (`AbortController.abort()`) همیشه هنگام استریم فعال و با کلید کیبورد در دسترس باشد.",
    ],
    antiPatterns: [
      "هرگز وقتی کاربر برای خواندن به بالا اسکرول کرده، اسکرول صفحه را به زور به پایین برنگردان.",
      "هرگز متن پاسخ مدل را با فونت خطاطی/نمایشی مثل Hasti رندر نکن.",
    ],
    acceptanceCriteria: [
      "در حین استریم سریع، با اسکرول به بالا صفحه ثابت بماند و دکمه بازگشت به پایین ظاهر شود.",
      "کلیک روی توقف بلافاصله اتصال `fetch` را با `AbortController` قطع کند.",
    ],
    edgeCaseMatrix: [
      { caseName: "قطع وسط خط JSON در بسته SSE", guard: "بافر کردن خط ناقص تا دریافت \\n بعدی" },
      {
        caseName: "اسکرول دستی کاربر به بالا هنگام تولید توکن",
        guard: "غیرفعال‌شدن autoFollow تا کلیک بازگشت",
      },
      {
        caseName: "متن مختلط کد و توضیح فارسی",
        guard: 'ایزوله‌سازی کد در <pre dir="ltr"> و بدنه در Vazirmatn RTL',
      },
    ],
    verifyCli: "npx tsc --noEmit && npx eslint src/components/",
    starterCode: `import { useCallback, useEffect, useRef, useState } from "react";

export function useRafStreamBuffer() {
  const [text, setText] = useState("");
  const pendingRef = useRef("");
  const rafRef = useRef<number | null>(null);

  const flush = useCallback(() => {
    rafRef.current = null;
    if (!pendingRef.current) return;
    const chunk = pendingRef.current;
    pendingRef.current = "";
    setText((prev) => prev + chunk);
  }, []);

  const pushToken = useCallback((token: string) => {
    pendingRef.current += token;
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(flush);
    }
  }, [flush]);

  const reset = useCallback(() => {
    pendingRef.current = "";
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setText("");
  }, []);

  useEffect(() => () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); }, []);
  return { text, pushToken, reset };
}`,
  },
  {
    id: "bottom-sheet-modal",
    label: "مودال و کشوی موبایل W3C APG",
    subtitle: "Framer drag='y' · inert پس‌زمینه · تله و بازگشت Focus",
    category: "ai-dialogs",
    accent: "#FB7185",
    globs: "src/components/**/*Modal*.tsx,src/components/**/*Sheet*.tsx",
    skillSlug: "wcag-apg-accessibility-rules",
    persona: "مهندس تعاملات لمسی موبایل و انطباق کامل با W3C ARIA APG Dialog Modal",
    stateMachine: [
      "CLOSED (trigger button retains focus)",
      "OPENING (capture activeElement, set background inert=true, move focus inside dialog)",
      "DRAGGING_SHEET (mobile drag='y', dragConstraints={{ top: 0 }}; dismiss if velocity.y > 420 or offset.y > 140)",
      "CLOSING (Escape or backdrop or swipe -> release inert, restore focus to trigger button)",
    ],
    architectureContract: [
      'در دسکتاپ به‌صورت دیالوگ مرکزی (`max-w-lg`) و در موبایل به‌صورت کشوی پایینی با `drag="y"` و آستانه سرعت بستن (`velocity.y > 420`) عمل کند.',
      "دستگیره کشیدن بالایی دارای `touch-action: none` و بدنه اسکرول‌شونده دارای `touch-action: pan-y` باشد تا اسکرول محتوا با بستن کشو تداخل نکند.",
      "هنگام باز بودن مودال، کانتینر پس‌زمینه `inert = true` شود و `Tab`/`Shift+Tab` درون مودال قفل بماند.",
    ],
    rtlCssRules: [
      "فضای امن کف گوشی با `.pb-safe` (`env(safe-area-inset-bottom)`) و حاشیه‌های منطقی `ps-*`/`pe-*` رعایت شود.",
      "سطح مودال روی `#090B12` با حاشیه `border-white/10` و حلقه فوکوس با کنتراست `>= 3:1`.",
    ],
    a11yAndPerfRules: [
      'الزامات کامل W3C APG: `role="dialog"`، `aria-modal="true"`، `aria-labelledby`، بستن با `Escape`، و بازگشت دقیق فوکوس به دکمه بازکننده.',
      "در `useReducedMotion()` انیمیشن جابه‌جایی `y` به محوشدگی ساده تبدیل شود.",
    ],
    antiPatterns: [
      "هرگز پس‌زمینه را هنگام باز بودن مودال قابل Tab زدن یا کلیک رها نکن (`inert` الزامی است).",
      "هرگز پس از بستن مودال فوکوس کاربر را گم نکن (بازگشت به trigger).",
    ],
    acceptanceCriteria: [
      "فشار دادن `Tab` در آخرین دکمه مودال، فوکوس را به اولین المان مودال برگرداند.",
      "فشار دادن `Escape` مودال را ببندد و فوکوس را دقیقاً به دکمه بازکننده برگرداند.",
    ],
    edgeCaseMatrix: [
      {
        caseName: "کشیدن محتوای اسکرول‌شونده داخل شیت موبایل",
        guard: "جداسازی touch-action: none روی هندل و pan-y روی بدنه",
      },
      {
        caseName: "بستن با کلید Escape در فرم تو در تو",
        guard: "e.preventDefault(); e.stopPropagation(); restoreFocus()",
      },
      { caseName: "صفحه‌نمایش بدون safe-area", guard: "max(0.75rem, env(safe-area-inset-bottom))" },
    ],
    verifyCli: "npx tsc --noEmit && npx eslint src/components/",
    starterCode: `import { useEffect, useRef } from "react";

const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function useApgDialog(open: boolean, dialogRef: React.RefObject<HTMLElement | null>, onClose: () => void) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      wasOpen.current = true;
      triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const raf = requestAnimationFrame(() => {
        const el = dialogRef.current;
        if (!el) return;
        const nodes = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
        (nodes[0] ?? el).focus();
      });
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
        if (e.key !== "Tab" || !dialogRef.current) return;
        const nodes = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (!nodes.length) { e.preventDefault(); return; }
        const [first, last] = [nodes[0], nodes[nodes.length - 1]];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      };
      window.addEventListener("keydown", onKey, true);
      return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", onKey, true); };
    }
    if (!open && wasOpen.current) {
      wasOpen.current = false;
      triggerRef.current?.focus();
    }
  }, [open, dialogRef, onClose]);
}`,
  },
  {
    id: "otp-auth-flow",
    label: "احراز هویت OTP ۶ رقمی",
    subtitle: "کانتینر dir='ltr' · WebOTP · تبدیل ۰-۹ به 0-9",
    category: "fintech-forms",
    accent: "#38BDF8",
    globs: "src/components/**/*Otp*.tsx,src/components/**/*Auth*.tsx",
    skillSlug: "persian-rtl-and-bidi-rules",
    persona: "مهندس فرم‌های امنیتی موبایل و ایزوله‌سازی Bidi در احراز هویت پیامکی",
    stateMachine: [
      "WAIT_INPUT (6-slot array ['', '', '', '', '', '']; WebOTP AbortController listening)",
      "PASTE_OR_SMS_FILL (normalize Persian ۰-۹ / Arabic ٠-٩ -> 0-9; distribute 6 digits across slots)",
      "VERIFYING -> RESULT (aria-live='assertive' status + soundEngine success/error cue)",
    ],
    architectureContract: [
      'هر ۶ خانه با `inputMode="numeric"`، `pattern="[0-9]*"` و `autoComplete="one-time-code"` روی خانه اول تعریف شوند.',
      "پیاده‌سازی هوک WebOTP (`navigator.credentials.get({ otp: { transport: ['sms'] }, signal })`) با `AbortController` هنگام unmount.",
      "نرمال‌سازی لحظه‌ای ارقام فارسی و عربی (`۰-۹`/`٠-٩` → `0-9`) در رویداد `onChange` و `onPaste` با توزیع خودکار بین خانه‌ها.",
    ],
    rtlCssRules: [
      'ظرف ۶ خانه OTP حتی درون فرم کاملاً RTL باید قاطعانه `dir="ltr"` داشته باشد تا چیدمان ۱←۶ برعکس نشود.',
      "نمایش ارقام درون خانه‌ها با `.font-numeric` و حلقه خطا با کنتراست حداقل `3:1` روی `#05060A`.",
    ],
    a11yAndPerfRules: [
      "هر خانه دارای برچسب دقیق `aria-label={`رقم ${i + 1} از ۶`}` و رفتار درست `Backspace` برای بازگشت به خانه قبل.",
      'نتیجه تایید یا خطای کد درون `aria-live="assertive"` اعلام شود.',
    ],
    antiPatterns: [
      'هرگز اجازه نده `dir="rtl"` ترتیب خانه‌های OTP را از راست به چپ معکوس کند.',
      "هرگز ارقام فارسی تایپ‌شده یا چسبانده‌شده از کیبورد فارسی را رد نکن.",
    ],
    acceptanceCriteria: [
      "چسباندن رشته «۱۲۳۴۵۶» در خانه اول هر ۶ خانه را با «1 2 3 4 5 6» به ترتیب چپ‌به‌راست پر کند.",
      "فشار Backspace روی خانه خالی فوکوس را به خانه قبلی برگرداند.",
    ],
    edgeCaseMatrix: [
      {
        caseName: "چسباندن متن پیامک شامل حروف و ارقام فارسی",
        guard: "استخراج ۶ رقم متوالی پس از تبدیل ۰-۹ به 0-9",
      },
      {
        caseName: "بازگشت فوکوس با Backspace روی خانه خالی",
        guard: "if (!slots[i] && i > 0) inputs[i-1]?.focus()",
      },
      {
        caseName: "مرورگر فاقد OTPCredential API",
        guard: "بررسی feature detection بدون خطای runtime",
      },
    ],
    verifyCli: "npx tsc --noEmit && npx eslint src/components/",
    starterCode: `export function parseOtpDigits(raw: string, length = 6): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\\D/g, "")
    .slice(0, length);
}

// Required JSX container inside RTL form:
// <div dir="ltr" role="group" aria-label="کد تایید ۶ رقمی" className="flex flex-row justify-center gap-2">`,
  },
  {
    id: "procedural-sound-ux",
    label: "طراحی صدای رویه‌ای Web Audio",
    subtitle: "Singleton AudioContext · currentTime · suspend · Fallback",
    category: "webgl-audio",
    accent: "#F472B6",
    globs: "src/engines/**/*sound*.ts,src/pages/SoundStudio.tsx",
    skillSlug: "procedural-sound-ux",
    persona: "مهندس سنتز صوتی Web Audio API بدون فایل خارجی و طراحی بازخورد حسی دسترسی‌پذیر",
    stateMachine: [
      "SUSPENDED (lazy AudioContext created only on first user gesture)",
      "TRIGGER_ONESHOT (fresh OscillatorNode -> BiquadFilterNode -> GainNode envelope scheduled via ctx.currentTime)",
      "BACKGROUND_SUSPEND (ctx.suspend() when document.hidden === true; resume() on return + click)",
      "MUTED_VISUAL_FALLBACK (persisted mute toggle + visual ripple/meter for deaf/muted users)",
    ],
    architectureContract: [
      "نگهداری یک `AudioContext` یگانه (Singleton) با زمان‌بندی دقیق روی `ctx.currentTime` (`linearRampToValueAtTime` / `exponentialRampToValueAtTime`).",
      "هر نت/افکت فقط یک `OscillatorNode` یک‌بارمصرف بسازد، از `BiquadFilterNode` عبور دهد و در `onended` اتصالات را `disconnect()` کند.",
      "مدیریت خودکار `ctx.suspend()` در رویداد `visibilitychange` وقتی `document.hidden` است.",
    ],
    rtlCssRules: [
      "برچسب پارامترهای صدا (زیر و بم، فیلتر، گین) RTL و ریل اسلایدر/نوب دایره‌ای با `.font-numeric` (`Hz`, `ms`, `dB`) ایزوله شود.",
      "دکمه‌های بی‌صدا کردن و پخش با `aria-pressed` و برچسب فارسی روشن طراحی شوند.",
    ],
    a11yAndPerfRules: [
      "دروازه فعال‌سازی فقط با تعامل مستقیم کاربر (`pointerdown`/`keydown`) برای احترام به Autoplay Policy.",
      "تعبیه بازخورد بصری جایگزین (موج یا نشانگر نورانی) تا کاربران ناشنوا یا در حالت سکوت بازخورد را ببینند.",
    ],
    antiPatterns: [
      "هرگز در هر کلیک یک `new AudioContext()` جدید نساز (محدودیت مرورگر و نشت حافظه).",
      "هرگز روی یک `OscillatorNode` متوقف‌شده دوباره `.start()` صدا نزن (`InvalidStateError`).",
    ],
    acceptanceCriteria: [
      "با ۵۰ کلیک متوالی هیچ نشت نود صوتی یا خطای `InvalidStateError` رخ ندهد.",
      "در حالت `muted` هم بازخورد بصری UI به کاربر نمایش داده شود.",
    ],
    edgeCaseMatrix: [
      {
        caseName: "تماس قبل از اولین ژست کاربر",
        guard: "بررسی ctx.state === 'suspended' و resume ایمن",
      },
      {
        caseName: "مقدار صفر در exponentialRampToValueAtTime",
        guard: "کف ایمن 0.0001 به جای 0 مطلق",
      },
      { caseName: "پنجره در پس‌زمینه", guard: "document.hidden -> ctx.suspend()" },
    ],
    verifyCli: "npx tsc --noEmit && npx eslint src/engines/",
    starterCode: `class ProceduralAudioController {
  private ctx: AudioContext | null = null;
  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.ctx) this.ctx = new Ctor();
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }
  playClick(freq = 640) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.06);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.onended = () => { osc.disconnect(); filter.disconnect(); gain.disconnect(); };
    osc.start(now);
    osc.stop(now + 0.075);
  }
}
export const audioUx = new ProceduralAudioController();`,
  },
];

export interface CompilePromptOptions {
  recipeId: RecipeId;
  targetModel: TargetModelId;
  outputLevel: OutputLevel;
  customTask: string;
  enforceIranFintech: boolean;
  enforceZeroCls: boolean;
  enforceOledSafe: boolean;
  skillTitle?: string;
  skillSummary?: string;
}

export function getRecipeById(id: string): PromptRecipe {
  return PROMPT_RECIPES.find((r) => r.id === id) ?? PROMPT_RECIPES[0];
}

function buildSwitchConstraints(opts: CompilePromptOptions): string[] {
  const lines: string[] = [];
  if (opts.enforceIranFintech) {
    lines.push(
      "پشتیبانی بومی فین‌تک ایران: اعتبارسنجی کارت شتاب (Luhn Mod-10 + BIN)، شبا (ISO-7064 Mod-97-10)، تقویم جلالی و تبدیل خودکار ارقام فارسی `۰-۹`."
    );
  }
  if (opts.enforceZeroCls) {
    lines.push(
      "تضمین ۰ CLS تایپوگرافی: `@font-face` با `size-adjust: 98%` و `ascent-override: 90%`، `Vazirmatn` برای UI/متن، `.font-numeric` (`tabular-nums`, `ss01`) برای اعداد، و ابعاد صریح کانتینرها."
    );
  }
  if (opts.enforceOledSafe) {
    lines.push(
      "پالت OLED ایمن (`#05060A`): سطح اصلی `#05060A` و لایه دوم `#0B0C10` با حاشیه `border-white/10`، کنتراست متن `>= 4.5:1` و منع کامل `#000000`."
    );
  }
  return lines;
}

/**
 * 5-Target Structural Compiler: adapts delimiters, section ordering, reasoning directives,
 * and schema formatting genuinely per target model.
 */
export function compilePrompt(opts: CompilePromptOptions): string {
  const recipe = getRecipeById(opts.recipeId);
  const extraRules = buildSwitchConstraints(opts);
  const taskBody = opts.customTask.trim()
    ? `${recipe.label} — ${recipe.subtitle}\nنیاز اختصاصی پروژه: ${opts.customTask.trim()}`
    : `${recipe.label} — ${recipe.subtitle}`;
  const outputScope =
    opts.outputLevel === "production-tests"
      ? "کد کامل TypeScript + React 18 + Tailwind CSS v4 + تست‌های واحد (Edge cases & A11y)"
      : "معماری ماشین حالت + پیاده‌سازی کامل و تایپ‌شده React 18 + TypeScript + Tailwind CSS v4";
  const skillRef = opts.skillTitle
    ? `${opts.skillTitle}: ${(opts.skillSummary ?? "").slice(0, 180)}`
    : `${recipe.skillSlug} — RTL-First, Logical CSS, W3C ARIA APG & Dark OLED`;
  const rtlAndA11yLines = [...recipe.rtlCssRules, ...recipe.a11yAndPerfRules, ...extraRules];

  switch (opts.targetModel) {
    case "claude-4-sonnet": {
      const acceptanceLines = recipe.acceptanceCriteria.map((s, i) => `${i + 1}. ${s}`);
      if (opts.outputLevel === "production-tests") {
        acceptanceLines.push(
          `${recipe.acceptanceCriteria.length + 1}. شامل تست واحد برای حالات مرزی: ${recipe.edgeCaseMatrix.map((e) => e.caseName).join("، ")}.`
        );
      }
      return `<role>
${recipe.persona}
پشته خروجی: ${outputScope}
اگر اطلاعات دامنه‌ای یا فیلد ضروری در درخواست مبهم بود، به‌جای حدس زدن صریحاً اعلام کن.
</role>

<reference_skill>
${skillRef}
ماشین حالت مرجع:
${recipe.stateMachine.map((s) => `- ${s}`).join("\n")}
</reference_skill>

<architecture_contract>
${recipe.architectureContract.map((s) => `- ${s}`).join("\n")}
</architecture_contract>

<rtl_oled_rules>
${rtlAndA11yLines.map((s) => `- ${s}`).join("\n")}
</rtl_oled_rules>

<anti_patterns>
${recipe.antiPatterns.map((s) => `- ${s}`).join("\n")}
- ممنوعیت کلاس‌های فیزیکی Tailwind (\`ml-*\`, \`mr-*\`, \`pl-*\`, \`pr-*\`, \`left-*\`, \`right-*\`, \`text-left\`, \`text-right\`)؛ فقط \`ms-*\`, \`me-*\`, \`ps-*\`, \`pe-*\`, \`start-*\`, \`end-*\`, \`text-start\`.
</anti_patterns>

<user_task>
${taskBody}
</user_task>

<acceptance_criteria>
${acceptanceLines.join("\n")}
</acceptance_criteria>`;
    }

    case "gpt-4o": {
      const checklistRows = recipe.edgeCaseMatrix
        .map((e) => `| ${e.caseName} | ${e.guard} |`)
        .join("\n");
      return `# سیستم مهندسی RTL — الگوی ${recipe.label} (GPT-4o Execution Plan)

**نقش:** ${recipe.persona}
**مرجع اسکیل:** ${skillRef}

## Phase 1: قرارداد تایپ و ماشین حالت (State Machine)
${recipe.stateMachine.map((s, i) => `${i + 1}. ${s}`).join("\n")}

## Phase 2: معماری هسته و منطق فنی
${recipe.architectureContract.map((s, i) => `${i + 1}. ${s}`).join("\n")}

## Phase 3: چیدمان RTL-First، تایپوگرافی و دسترس‌پذیری
${rtlAndA11yLines.map((s) => `- ${s}`).join("\n")}

## Phase 4: ساختار خروجی تایپ‌اسکریپت و چک‌لیست حالات مرزی
\`\`\`ts
// خروجی: ${outputScope}
// بدون کلاس فیزیکی (ml/mr/left/right) و بدون transition-all روی <motion.*>
\`\`\`

| سناریوی مرزی (Edge Case) | گارد الزامی (Required Guard) |
|---|---|
${checklistRows}

### ضدالگوها (Forbidden)
${recipe.antiPatterns.map((s) => `- ❌ ${s}`).join("\n")}

### دستور اجرا
${taskBody}
**معیار قبولی:** ${recipe.acceptanceCriteria.join(" | ")}`;
    }

    case "o3": {
      // OpenAI o3: concise delimiter-separated zero-shot spec, ZERO step-by-step / CoT lecturing!
      return `### TARGET_SPEC
Domain: ${recipe.id} (${recipe.label})
Deliverable: ${outputScope}
Reference: ${skillRef}

### STATE_AND_MATH
${recipe.stateMachine.map((s) => `- ${s}`).join("\n")}
${recipe.architectureContract.map((s) => `- ${s}`).join("\n")}

### RTL_AND_A11Y_INVARIANTS
${rtlAndA11yLines.map((s) => `- ${s}`).join("\n")}

### FORBIDDEN
${recipe.antiPatterns.map((s) => `- ${s}`).join("\n")}
- Physical CSS directions (ml/mr/pl/pr/left/right/text-left/text-right)

### TASK
${taskBody}

### PASS_FAIL_CRITERIA
${recipe.acceptanceCriteria.map((s) => `- [ ] ${s}`).join("\n")}`;
    }

    case "gemini-2.5-pro": {
      return `## 1. Persona
تو ${recipe.persona} هستی. خروجی را به‌صورت کد آماده تولید (${outputScope}) بدون مقدمه‌گویی محاوره‌ای بنویس.

## 2. Context & Reference Architecture
- **مهارت مرجع:** ${skillRef}
- **ماشین حالت:**
${recipe.stateMachine.map((s) => `  * ${s}`).join("\n")}
- **قرارداد مهندسی:**
${recipe.architectureContract.map((s) => `  * ${s}`).join("\n")}

## 3. Task & Stepwise Implementation
**هدف:** ${taskBody}
**قوانین RTL، تایپوگرافی و دسترس‌پذیری:**
${rtlAndA11yLines.map((s) => `- ${s}`).join("\n")}

## 4. Output Format & Negative Constraints
- خروجی فقط بلوک‌های کد تایپ‌شده React 18 / TypeScript / Tailwind v4${opts.outputLevel === "production-tests" ? " + فایل تست واحد" : ""} باشد.
- **محدودیت‌های منفی (Do NOT):**
${recipe.antiPatterns.map((s) => `  - Do not violate: ${s}`).join("\n")}
  - Do not use physical directional Tailwind utilities (\`ml-*\`, \`mr-*\`, \`left-*\`, \`right-*\`, \`text-left\`, \`text-right\`).

### Tail Directive
هم‌اکنون «${recipe.label}» را با رعایت تمام قیود بخش‌های ۱ تا ۴ و معیارهای زیر پیاده‌سازی کن:
${recipe.acceptanceCriteria.map((s) => `- ${s}`).join("\n")}`;
    }

    case "cursor-agent": {
      return `---
description: "${recipe.label} — RTL-First, OLED #05060A, and W3C APG engineering rule"
globs: "${recipe.globs}"
alwaysApply: false
---

# ${recipe.label} (${recipe.id})

## Imperative Rules
${recipe.architectureContract.map((s) => `- ${s}`).join("\n")}
${rtlAndA11yLines.map((s) => `- ${s}`).join("\n")}

## Negative Constraints
${recipe.antiPatterns.map((s) => `- NEVER: ${s}`).join("\n")}
- NEVER use \`any\`, physical CSS (\`ml-\`, \`mr-\`, \`left-\`, \`right-\`, \`text-left\`, \`text-right\`), or add new npm dependencies without approval.

## Active Task (${outputScope})
- ${taskBody}
- State flow: ${recipe.stateMachine.join(" -> ")}

## Verification CLI
\`\`\`bash
${recipe.verifyCli}
\`\`\``;
    }
  }
}

/* ------------------------------------------------ client dataset validator */

export interface DatasetPairRecord {
  id?: string;
  category?: string;
  registry: string;
  component: string;
  sourcePath?: string;
  features: string[];
  user: string;
  assistant: string;
  system: string;
  messages?: Array<{ role: string; content: string }>;
}

export interface DatasetValidationReport {
  ok: boolean;
  total: number;
  uniqueComponents: number;
  uniquePrompts: number;
  distinctRegistries: number;
  maxTokens: number;
  avgTokens: number;
  physicalCssCount: number;
  motionTransitionCount: number;
  chatMlValidCount: number;
  errors: string[];
  checks: { id: string; label: string; pass: boolean; detail: string }[];
}

const PHYSICAL_CSS_RE =
  /(?:^|[\s"'`:])(-?(?:ml|mr|pl|pr|left|right)-(?:\d+|\[[^\]]+\]|auto|px|full|1\/2|1\/3|2\/3|1\/4|3\/4)|text-(?:left|right))(?=$|[\s"'`])/g;
const MOTION_TRANSITION_RE = /<motion\.[A-Za-z0-9_]+[^>]*\btransition-(?:all|transform)\b[^>]*>/g;

export function estimateTokensClient(text: string): number {
  return text ? Math.ceil(text.length / 3.2) : 0;
}

export function validateDatasetClient(
  pairs: DatasetPairRecord[],
  seqLimit = 4096
): DatasetValidationReport {
  const seenComponents = new Set<string>();
  const seenUsers = new Set<string>();
  const registries = new Set<string>();
  const errors: string[] = [];

  let maxTokens = 0;
  let tokenSum = 0;
  let physicalCssCount = 0;
  let motionTransitionCount = 0;
  let chatMlValidCount = 0;
  let fillerCount = 0;

  pairs.forEach((p, i) => {
    const key = `${p.registry}/${p.component}`;
    if (p.component === "index" || key === "animate-ui/index") {
      fillerCount++;
      errors.push(`ردیف ${i + 1}: نام تکراری/ساختگی ${key}`);
    }
    if (seenComponents.has(key)) {
      errors.push(`ردیف ${i + 1}: کامپوننت تکراری ${key}`);
    } else {
      seenComponents.add(key);
    }

    const userNorm = (p.user ?? "").trim();
    if (!userNorm) errors.push(`ردیف ${i + 1}: پرامپت کاربر خالی است`);
    else if (seenUsers.has(userNorm)) errors.push(`ردیف ${i + 1}: پرامپت کاربر تکراری است`);
    else seenUsers.add(userNorm);

    if (p.registry) registries.add(p.registry);

    const tsxMatch = p.assistant.match(/```(?:tsx|typescript|jsx|ts)?\s*\n([\s\S]*?)```/i);
    const body = (tsxMatch ? tsxMatch[1] : p.assistant).trim();

    PHYSICAL_CSS_RE.lastIndex = 0;
    const phys = body.match(PHYSICAL_CSS_RE) ?? [];
    if (phys.length > 0) {
      physicalCssCount += phys.length;
      errors.push(`${key}: کلاس فیزیکی Tailwind یافت شد (${phys.slice(0, 3).join(", ")})`);
    }

    const mot = body.match(MOTION_TRANSITION_RE) ?? [];
    if (mot.length > 0) {
      motionTransitionCount += mot.length;
      errors.push(`${key}: استفاده از transition-all/transform روی <motion.*>`);
    }

    const tokens =
      estimateTokensClient(p.system) +
      estimateTokensClient(p.user) +
      estimateTokensClient(p.assistant);
    tokenSum += tokens;
    if (tokens > maxTokens) maxTokens = tokens;
    if (tokens > seqLimit) {
      errors.push(`${key}: طول تخمینی ${tokens} توکن از سقف ${seqLimit} بیشتر است`);
    }

    const msgs = p.messages;
    if (
      Array.isArray(msgs) &&
      msgs.length === 3 &&
      msgs[0]?.role === "system" &&
      msgs[1]?.role === "user" &&
      msgs[2]?.role === "assistant" &&
      msgs[0].content === p.system &&
      msgs[1].content === p.user &&
      msgs[2].content === p.assistant
    ) {
      chatMlValidCount++;
    }
  });

  const checks = [
    {
      id: "diversity",
      label: "تنوع کامپوننت‌ها و عدم تکرار",
      pass: pairs.length >= 40 && seenComponents.size === pairs.length && fillerCount === 0,
      detail: `${seenComponents.size} کامپوننت یکتا از ${pairs.length} جفت (${fillerCount} فیلر)`,
    },
    {
      id: "registries",
      label: "پوشش کتابخانه‌های مخزن",
      pass: registries.size >= 10,
      detail: `${registries.size} رجیستری فعال`,
    },
    {
      id: "logical-css",
      label: "پاک بودن از CSS فیزیکی و تداخل موشن",
      pass: physicalCssCount === 0 && motionTransitionCount === 0,
      detail: `${physicalCssCount} خطای جهت فیزیکی · ${motionTransitionCount} خطای motion`,
    },
    {
      id: "tokens",
      label: `سقف توکن آموزشی (${seqLimit})`,
      pass: maxTokens <= seqLimit && pairs.length > 0,
      detail: `حداکثر ${maxTokens} توکن (میانگین ${pairs.length ? Math.round(tokenSum / pairs.length) : 0})`,
    },
    {
      id: "chatml",
      label: "انطباق کامل فرمت ChatML",
      pass: chatMlValidCount === pairs.length && pairs.length > 0,
      detail: `${chatMlValidCount} از ${pairs.length} رکورد استاندارد`,
    },
  ];

  return {
    ok: errors.length === 0 && checks.every((c) => c.pass),
    total: pairs.length,
    uniqueComponents: seenComponents.size,
    uniquePrompts: seenUsers.size,
    distinctRegistries: registries.size,
    maxTokens,
    avgTokens: pairs.length ? Math.round(tokenSum / pairs.length) : 0,
    physicalCssCount,
    motionTransitionCount,
    chatMlValidCount,
    errors,
    checks,
  };
}
