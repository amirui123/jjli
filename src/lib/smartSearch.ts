/**
 * Client-side bilingual (Persian <-> English) semantic & BM25-weighted search engine
 * across all Design Lab files, Skills, and Brand Design Systems.
 */

export interface SemanticDocEntry {
  /** Extracted dense headings + content keywords + domain tags */
  kw: string;
  /** Short crisp single-line summary */
  desc?: string;
}

export type SemanticIndexMap = Record<string, SemanticDocEntry>;

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "are",
  "was",
  "use",
  "using",
  "into",
  "your",
  "when",
  "how",
  "what",
  "you",
  "can",
  "not",
  "all",
  "any",
  "has",
  "have",
  "will",
  "در",
  "به",
  "از",
  "با",
  "برای",
  "این",
  "آن",
  "که",
  "را",
  "یا",
  "و",
  "است",
  "یک",
  "تا",
  "بر",
  "هم",
]);

/** Bidirectional concept graph so Persian queries match English engineering docs & vice versa. */
const BILINGUAL_CONCEPTS: [RegExp, string[]][] = [
  [
    /فونت|قلم|تایپوگرافی|خط|نستعلیق/,
    ["font", "typography", "typeface", "nastaliq", "glyph", "variable"],
  ],
  [
    /موشن|حرکت|انیمیشن|فنر|اینرسی|اسکرول/,
    ["motion", "animation", "spring", "gsap", "framer", "inertia", "scroll", "physics"],
  ],
  [
    /شیدر|گرافیک|نور|سه‌بعدی|سه بعدی|مایع/,
    ["shader", "glsl", "webgl", "wgsl", "three", "3d", "liquid", "caustics", "blur", "glass"],
  ],
  [
    /صدا|صوت|آهنگ|موزیک|کلیک|تیک/,
    ["sound", "audio", "sonic", "synth", "webaudio", "haptic", "click", "sfx"],
  ],
  [
    /رنگ|پالت|کنتراست|تم|تیره|لوکس/,
    ["color", "palette", "oklch", "contrast", "apca", "dark", "luxury", "theme"],
  ],
  [
    /کامپوننت|دکمه|کارت|مودال|منو|ناوبری|فرم|جدول/,
    [
      "component",
      "button",
      "card",
      "modal",
      "dialog",
      "nav",
      "menu",
      "form",
      "table",
      "bento",
      "dock",
    ],
  ],
  [
    /فین‌تک|فینتک|بانک|شتاب|شبا|پرداخت|پول/,
    ["fintech", "bank", "card", "payment", "shatab", "sheba", "iran", "luhn"],
  ],
  [/تقویم|تاریخ|شمسی|جلالی/, ["jalali", "shamsi", "calendar", "date", "picker", "persian"]],
  [/برند|سیستم طراحی|لوگو|هویت/, ["brand", "design-system", "tokens", "identity", "logo"]],
  [/هوش مصنوعی|پرامپت|مدل|چت/, ["ai", "prompt", "llm", "stream", "chat", "model", "rag"]],
  [
    /دسترس|کیبورد|ممیزی|سرعت|بهینه|پرفورمنس/,
    ["a11y", "aria", "wcag", "apg", "performance", "speed", "cls", "audit"],
  ],
  [
    /ریاضی|فیزیک|هندسه|گره‌چینی|شمسه|افتر/,
    ["math", "physics", "geometry", "girih", "after-effects", "jsx", "expression"],
  ],
];

export function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u064A\u0649]/g, "\u06CC")
    .replace(/\u0643/g, "\u06A9")
    .replace(/[\u064B-\u065F\u0670\u200C\u200F\u200E]/g, " ")
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[^\p{L}\p{N}\s_-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface ExpandedQuery {
  rawNorm: string;
  tokens: string[];
  expanded: string[];
}

export function buildExpandedQuery(query: string): ExpandedQuery {
  const rawNorm = normalizeSearchText(query);
  const tokens = rawNorm.split(/[\s_-]+/).filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  const expandedSet = new Set<string>(tokens);
  for (const [re, synonyms] of BILINGUAL_CONCEPTS) {
    if (re.test(rawNorm)) {
      for (const s of synonyms) expandedSet.add(s);
    }
  }

  return {
    rawNorm,
    tokens,
    expanded: Array.from(expandedSet),
  };
}

export function scoreSemanticCandidate(
  eq: ExpandedQuery,
  fields: {
    title: string;
    category?: string;
    path?: string;
    keywords?: string;
  }
): number {
  if (!eq.rawNorm) return 1;

  const titleN = normalizeSearchText(fields.title);
  const catN = normalizeSearchText(fields.category || "");
  const pathN = normalizeSearchText(fields.path || "");
  const kwN = normalizeSearchText(fields.keywords || "");

  let score = 0;

  // Exact full phrase matches carry top priority
  if (titleN === eq.rawNorm) score += 240;
  else if (titleN.includes(eq.rawNorm)) score += 125;
  if (kwN.includes(eq.rawNorm)) score += 75;
  if (catN.includes(eq.rawNorm)) score += 45;

  let directTokenHits = 0;
  for (const tok of eq.tokens) {
    let hit = false;
    if (titleN.includes(tok)) {
      score += titleN.startsWith(tok) ? 62 : 46;
      hit = true;
    }
    if (kwN.includes(tok)) {
      score += 28;
      hit = true;
    }
    if (pathN.includes(tok)) {
      score += 18;
      hit = true;
    }
    if (catN.includes(tok)) {
      score += 15;
      hit = true;
    }
    if (hit) directTokenHits++;
  }

  // Bilingual synonym & conceptual resonance (weighted slightly lower than direct matches)
  for (const syn of eq.expanded) {
    if (eq.tokens.includes(syn)) continue;
    if (titleN.includes(syn)) score += 22;
    else if (kwN.includes(syn)) score += 14;
    else if (catN.includes(syn) || pathN.includes(syn)) score += 8;
  }

  // Bonus when multiple explicit query tokens co-occur in the same document
  if (eq.tokens.length > 1 && directTokenHits === eq.tokens.length) {
    score += 55;
  }

  return score;
}
