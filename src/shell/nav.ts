/**
 * Copy, grouping & layout constants for the app navigation chrome (Right Sidebar,
 * appearance/theme panels, command palette). Keeping strings centralized makes
 * Persian proofreading clean and prevents inline literal sprawl across shell files.
 */

import type { RouteId } from "../lib/router";

/* ------------------------------------------------------------- right sidebar */

export const SIDEBAR_WIDTHS = {
  expanded: 224,
  collapsed: 68,
} as const;

export interface SidebarGroupSpec {
  id: string;
  labelFa: string;
  routes: RouteId[];
}

export const SIDEBAR_GROUPS: SidebarGroupSpec[] = [
  {
    id: "overview",
    labelFa: "نمای کلی",
    routes: ["home", "dashboard"],
  },
  {
    id: "studios",
    labelFa: "استودیوهای ساخت",
    routes: ["fonts", "motion", "components", "sounds"],
  },
  {
    id: "vault",
    labelFa: "دانش و موتورها",
    routes: ["skills", "engines", "ai"],
  },
];

export const SIDEBAR_COPY = {
  brandTitle: "آزمایشگاه موشن",
  navLabel: "ناوبری بخش‌ها",
  mobileMenuLabel: "منوی جامع موبایل و استودیوها",
  closeMobileMenu: "بستن منوی موبایل",
  collapse: "جمع‌کردن منوی کناری",
  expand: "بازکردن منوی کناری",
  appearanceLabel: "تنظیمات و رنگ",
  enterStudios: "ورود به استودیوها",
} as const;

/* ---------------------------------------------------------------- appearance */

export interface DisplayFontOption {
  id: string;
  /** label shown in the panel — the typeface name, always in its own face */
  label: string;
  /** short proof word rendered in that face */
  sample: string;
  hint: string;
}

export const DISPLAY_FONTS: DisplayFontOption[] = [
  { id: "font-hasti", label: "هستی", sample: "هستی", hint: "پیش‌فرض نمایشی" },
  { id: "font-nastaliq", label: "ایران‌نستعلیق", sample: "نستعلیق", hint: "خوشنویسی اصیل" },
  { id: "font-morabba", label: "مربع", sample: "مربع", hint: "هندسی مدرن" },
  { id: "font-kahroba", label: "کهربا", sample: "کهربا", hint: "متغیر سه‌محوره" },
  { id: "font-peyda", label: "پیدا", sample: "پیدا", hint: "تایپوگرافی پوستری" },
];

export const TEXT_SCALES: { value: 1 | 1.08 | 1.15; label: string; sample: string }[] = [
  { value: 1, label: "استاندارد", sample: "الف" },
  { value: 1.08, label: "بزرگ‌تر", sample: "الف" },
  { value: 1.15, label: "بزرگ", sample: "الف" },
];

export const MOTION_LEVELS: { value: 1 | 2 | 3; label: string; hint: string }[] = [
  { value: 1, label: "کم", hint: "حداقل حرکت" },
  { value: 2, label: "معمول", hint: "متعادل" },
  { value: 3, label: "کامل", hint: "کامل" },
];

/* ------------------------------------------------------------------ utilities */

export const TOPBAR_COPY = {
  brandName: "آزمایشگاه موشن فارسی",
  search: "جستجو",
  searchHint: "جستجو و پرش",
  appearance: "تنظیمات نمایش",
  accent: "رنگ پلتفرم",
  github: "مخزن گیت‌هاب",
  closeAppearance: "بستن تنظیمات نمایش",
  resetTitle: "بازگشت به حالت پیش‌فرض",
} as const;

export const ACCENT_COPY = {
  panelTitle: "پالت روانشناسی رنگ",
  panelTitleFull: "پالت روانشناسی رنگ (۶۰·۳۰·۱۰)",
  ratio: "۶۰ · ۳۰ · ۱۰",
  close: "بستن انتخاب رنگ",
  custom: "رنگ دلخواه",
  customPicker: "انتخاب رنگ سفارشی",
  backToPalette: "بازگشت به پالت",
} as const;

export const COMMAND_COPY = {
  placeholder: "جستجوی استودیو، فونت، شیدر یا ابزار…",
  close: "بستن",
  results: "نتایج جستجو",
} as const;

export const APPEARANCE_COPY = {
  title: "تنظیمات نمایش",
  subtitle: "تایپوگرافی، حرکت، کنتراست و صدا",
  reset: "بازنشانی",
  font: "فونت تیترها",
  scale: "اندازهٔ متن",
  motion: "شدت حرکت",
  contrast: "کنتراست بالا",
  contrastHint: "برای آستیگماتیسم و نور شدید",
  sound: "صدای رابط",
  soundHint: "کلیک و فیدبک صوتی",
  replayIntro: "پخش مجدد موشن ورود",
} as const;
