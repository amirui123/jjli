#!/usr/bin/env node
/**
 * Builds a clean, diverse ChatML + UI-compatible AI dataset (`public/ai/dataset.json`)
 * by sampling real components across ALL 12 curated registries in `public/regcode/chunks/*`.
 *
 * Guarantees:
 * - >= 40 pairs (48 pairs: 4 distinct components per registry x 12 registries)
 * - Real `parentDir/fileName` component identifiers (zero `animate-ui/index` filler)
 * - Zero duplicate `registry/component` or duplicate `user` prompts
 * - Validated against `scripts/lib/dataset-validator.mjs` before writing
 */
import fs from "node:fs";
import path from "node:path";
import {
  estimateTokens,
  findMotionTransitionViolations,
  findPhysicalCssViolations,
  validateDataset,
} from "./lib/dataset-validator.mjs";

const CHUNKS_ROOT = "public/regcode/chunks";
const OUT_DATASET = "public/ai/dataset.json";
const SYSTEM_PROMPT_FILE = "public/ai/system-prompt.md";
const TARGET_PER_REGISTRY = 4;
const MAX_TOKENS = 4096;

const RUNTIME_SYSTEM_PROMPT = [
  "You are a senior Persian RTL Design & Motion Engineer building production React 18, TypeScript, Tailwind CSS v4, and Framer Motion components.",
  "Hard constraints:",
  '1) RTL-First & Logical CSS: strictly use ms-*, me-*, ps-*, pe-*, start-*, end-*, text-start, text-end; NEVER use ml-*, mr-*, pl-*, pr-*, left-*, right-*, text-left, text-right. Mirror horizontal motion (x) for dir="rtl" and wrap LTR tokens/numbers/OTP/IBAN in <bdi dir="ltr">.',
  '2) Persian Typography: use Vazirmatn for UI/body/prompts and .font-hasti only for large display titles; NEVER apply tracking-wide, tracking-widest, or positive letter-spacing to Persian text; format numbers/currency/dates with tabular-nums and font-feature-settings: "ss01" 1.',
  "3) Dark OLED Surface (#05060A): ground surfaces on #05060A / #0B0C10 with hairline border-white/10 and calibrated contrast >= 4.5:1.",
  "4) 60fps Motion: use useMotionValue, useSpring, and useTransform outside React render state for continuous pointer/scroll motion; NEVER put transition-all or transition-transform on <motion.*>; always honor useReducedMotion().",
  '5) WCAG APG Accessibility: include type="button" and accessible labels on buttons, keyboard navigation (Arrow/Home/End/Escape), and aria-modal/aria-live semantics where appropriate.',
].join("\n");

const REGISTRY_FA = {
  "animate-ui": "مجموعه انیمیشنی Animate UI",
  "cult-ui-registry": "مجموعه تعاملی Cult UI",
  "effect-ui": "مجموعه جلوه‌های Effect UI",
  "eldora-ui": "مجموعه رابط Eldora UI",
  "fancy-components": "مجموعه تایپوگرافی و تعامل Fancy",
  "kokonut-ui": "مجموعه میکروتعامل Kokonut UI",
  "magic-ui-registry": "مجموعه موشن Magic UI",
  "motion-primitives": "هسته Motion Primitives",
  "persian-blocks-and-calendar": "بلوک‌های فارسی و تقویم جلالی",
  "react-bits-ts-tailwind": "مجموعه React Bits",
  "smooth-ui": "مجموعه Smooth UI",
  "tailark-blocks": "بلوک‌های لندینگ Tailark",
};

const GENERIC_DIRS = new Set(["components", "ui", "src", "lib", "utils", "blocks"]);

/**
 * Derive a clean, non-generic `parentDir/fileName` (or `fileName` if at root).
 * Avoids bare `"index"` and avoids repeating `"Foo/Foo"`.
 * @param {string} relPath
 * @returns {string}
 */
function formatComponentName(relPath) {
  const withoutExt = relPath.replace(/\.[^.]+$/, "");
  const segments = withoutExt.split("/");
  const file = segments[segments.length - 1];
  if (segments.length === 1) return file;

  let parentIdx = segments.length - 2;
  while (
    parentIdx > 0 &&
    (GENERIC_DIRS.has(segments[parentIdx].toLowerCase()) ||
      segments[parentIdx].toLowerCase() === file.toLowerCase())
  ) {
    parentIdx--;
  }
  const parent = segments[parentIdx];
  if (!parent || parent.toLowerCase() === file.toLowerCase()) {
    return file;
  }
  return `${parent}/${file}`;
}

/**
 * Classify a component into a functional category slug based on path first, then code.
 * @param {string} relPath
 * @param {string} code
 * @returns {string}
 */
function detectCategory(relPath, code) {
  const pathLower = relPath.toLowerCase();
  if (
    /(?:^|[/_-])(calendar|jalali|shamsi|billing|subscription|invoice|otp|iban)(?:$|[/_.-])/.test(
      pathLower
    )
  ) {
    return "fintech-rtl";
  }
  if (/(?:^|[/_-])(ai|prompt|chat|llm|reasoning|token|citation)(?:$|[/_.-])/.test(pathLower)) {
    return "ai-interfaces";
  }
  if (
    /(?:^|[/_-])(button|toggle|switch|checkbox|radio|subscribe|magnetic-button)(?:$|[/_.-])/.test(
      pathLower
    )
  ) {
    return "interactive-buttons";
  }
  if (
    /(?:^|[/_-])(input|form|upload|slider|select|combobox|search|field)(?:$|[/_.-])/.test(pathLower)
  ) {
    return "forms-inputs";
  }
  if (
    /(?:^|[/_-])(nav|navbar|tab|tabs|menu|dock|breadcrumb|pagination|sidebar|accordion|disclosure)(?:$|[/_.-])/.test(
      pathLower
    )
  ) {
    return "navigation-menus";
  }
  if (
    /(?:^|[/_-])(dialog|modal|popover|tooltip|toast|alert|notification|drawer)(?:$|[/_.-])/.test(
      pathLower
    )
  ) {
    return "feedback-dialogs";
  }
  if (
    /(?:^|[/_-])(text|texts|typing|morph|shimmer|number|count|rolling|split-flap|heading|gradual|perspective-text|typewriter|velocity)(?:$|[/_.-])/.test(
      pathLower
    )
  ) {
    return "text-typography";
  }
  if (
    /(?:^|[/_-])(background|backgrounds|gradient|aurora|particles|shader|noise|grid|blur|trail|glow|spotlight|pixel|globe|orbiting|ripple)(?:$|[/_.-])/.test(
      pathLower
    )
  ) {
    return "backgrounds-shaders";
  }
  if (
    /(?:^|[/_-])(hero|header|footer|cta|ctas|faq|faqs|testimonial|pricing|landing|logo-cloud|features)(?:$|[/_.-])/.test(
      pathLower
    )
  ) {
    return "landing-blocks";
  }
  if (
    /(?:^|[/_-])(avatar|presence|feed|stats|progress|loader|chart|badge|status|attachment)(?:$|[/_.-])/.test(
      pathLower
    )
  ) {
    return "data-display";
  }
  if (
    /(?:^|[/_-])(bento|card|cards|box|carousel|scroll|list|comparison|article)(?:$|[/_.-])/.test(
      pathLower
    )
  ) {
    return "cards-layout";
  }
  if (/rasa-farsi|jalali|shamsi/.test(pathLower) || /[\u0600-\u06FF]/.test(code.slice(0, 800))) {
    return "fintech-rtl";
  }
  return "motion-primitives";
}

const CATEGORY_FA = {
  "fintech-rtl": "رابط کاربری بومی فارسی و فین‌تک",
  "ai-interfaces": "رابط کاربری هوشمند و پردازش متن",
  "interactive-buttons": "دکمه و کنترل تعاملی",
  "forms-inputs": "ورودی فرم و انتخابگر",
  "navigation-menus": "ناوبری، تب و منوی تعاملی",
  "feedback-dialogs": "مودال، پاپ‌اور و بازخورد",
  "text-typography": "تایپوگرافی متحرک و شمارنده",
  "backgrounds-shaders": "پس‌زمینه، نورپردازی و افکت بصری",
  "landing-blocks": "بخش لندینگ و ارائه محصول",
  "data-display": "نمایش داده، وضعیت و پروفایل",
  "cards-layout": "کارت، چیدمان و کانتینر موشن",
  "motion-primitives": "الگوی پایه فیزیک حرکت",
};

/**
 * Extract exported symbol names from TSX source.
 * @param {string} code
 * @returns {string[]}
 */
function extractExports(code) {
  const names = new Set();
  const declRe =
    /export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class)\s+([A-Z][A-Za-z0-9_]*)/g;
  let m;
  while ((m = declRe.exec(code)) !== null) {
    names.add(m[1]);
  }
  const blockRe = /export\s*\{([^}]+)\}/g;
  while ((m = blockRe.exec(code)) !== null) {
    for (const part of m[1].split(",")) {
      const clean = part
        .replace(/^\s*type\s+/, "")
        .split(/\s+as\s+/)[0]
        .trim();
      if (/^[A-Z][A-Za-z0-9_]*$/.test(clean)) {
        names.add(clean);
      }
    }
  }
  return [...names].slice(0, 4);
}

/**
 * Inspect real TSX code to generate rich feature tags.
 * @param {string} regId
 * @param {string} category
 * @param {string} code
 * @returns {string[]}
 */
function extractFeatures(regId, category, code) {
  const features = new Set(["rtl-logical-css", "typescript", "tailwind-v4"]);
  if (regId === "persian-blocks-and-calendar" || category === "fintech-rtl") {
    features.add("persian-typography");
  }
  if (/useMotionValue|useSpring|useTransform/.test(code)) {
    features.add("use-motion-value");
  }
  if (/motion\/react|framer-motion/.test(code)) {
    features.add("motion-spring");
  }
  if (/useReducedMotion/.test(code)) {
    features.add("reduced-motion");
  }
  if (/aria-|role=/.test(code)) {
    features.add("wcag-apg");
  }
  if (/#05060A|#09090B|dark:|bg-zinc-9|bg-neutral-9|bg-black/.test(code)) {
    features.add("dark-oled");
  }
  if (/useEffect|useRef|requestAnimationFrame|IntersectionObserver/.test(code)) {
    features.add("gpu-composited");
  }
  if (/lucide-react/.test(code)) {
    features.add("lucide-icons");
  }
  return [...features];
}

/**
 * Build a genuine, component-specific Persian user prompt referencing the real
 * component identifier, functional category, exported symbols, and RTL/Motion rules.
 */
function buildUserPrompt({ regId, component, category, exportsList, code }) {
  const categoryLabel = CATEGORY_FA[category] ?? "کامپوننت رابط کاربری";
  const regLabel = REGISTRY_FA[regId] ?? regId;
  const symbolHint =
    exportsList.length > 0 ? ` با اکسپورت‌های تایپ‌اسکریپتی ${exportsList.join("، ")}` : "";
  const hasMotion = /motion\/react|framer-motion/.test(code);
  const hasPointer = /onPointer|onMouse|clientX|clientY/.test(code);
  const hasMotionValue = /useMotionValue|useSpring|useTransform/.test(code);
  const hasAria = /aria-|role=/.test(code);

  const motionDetail = hasPointer
    ? "رهگیری نشانگر را بدون useState و با useMotionValue / useSpring خارج از چرخه رندر انجام بده و در راست‌چین جهت x را قرینه کن"
    : hasMotionValue
      ? "پویایی‌های پیوسته را با useMotionValue / useSpring خارج از چرخه رندر، بدون transition-all روی تگ‌های motion و با پشتیبانی useReducedMotion پیاده‌سازی کن"
      : hasMotion
        ? "انیمیشن‌ها را با فیزیک فنری ۶۰fps، بدون transition-all روی تگ‌های motion و با پشتیبانی useReducedMotion پیاده‌سازی کن"
        : "ساختار کلاس‌ها را سبک، سازگار با Tailwind v4 و آماده ترکیب با انیمیشن فنری ۶۰fps نگه دار";

  const a11yDetail = hasAria
    ? "نقش‌های ARIA، دسترسی صفحه‌کلید مطابق W3C APG و کنتراست خوانا روی بوم تیره OLED (#05060A) را حفظ کن"
    : "دسترس‌پذیری صفحه‌کلید، برچسب‌های قابل‌خواندن و کنتراست مناسب روی پس‌زمینه تیره (#05060A) را رعایت کن";

  return (
    `یک ${categoryLabel} برای کامپوننت «${component}» از ${regLabel}${symbolHint} به زبان TypeScript/TSX پیاده‌سازی کن. ` +
    `چیدمان را کاملاً راست‌به‌چپ (RTL-First) با ویژگی‌های منطقی Tailwind v4 (ms/me/ps/pe/start/end/text-start) بنویس، ` +
    `از فونت Vazirmatn بدون فاصله‌گذاری حروف فارسی و .font-numeric برای اعداد استفاده کن، ` +
    `${motionDetail} و ${a11yDetail}.`
  );
}

function loadCleanedRegistryEntries(regId) {
  const regDir = path.join(CHUNKS_ROOT, regId);
  const chunkFiles = fs
    .readdirSync(regDir)
    .filter((f) => /^\d+\.json$/.test(f))
    .sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10));

  const entries = [];
  for (const file of chunkFiles) {
    const arr = JSON.parse(fs.readFileSync(path.join(regDir, file), "utf8"));
    for (const item of arr) {
      entries.push(item);
    }
  }
  return entries;
}

/**
 * Score candidate TSX components so we select self-contained, diverse,
 * moderately sized real components with clean RTL & Motion hygiene.
 */
function selectCandidatesForRegistry(regId, entries, targetCount) {
  const sysTokens = estimateTokens(RUNTIME_SYSTEM_PROMPT);
  const scored = [];

  for (const item of entries) {
    if (!item.p.endsWith(".tsx")) continue;
    const content = typeof item.c === "string" ? item.c.trim() : "";
    const bytes = Buffer.byteLength(content, "utf8");
    if (bytes < 850 || bytes > 9800) continue;
    if (!/\bexport\b/.test(content) || !/<[A-Za-z]/.test(content)) continue;
    if (findPhysicalCssViolations(content).length > 0) continue;
    if (findMotionTransitionViolations(content).length > 0) continue;

    const componentName = formatComponentName(item.p);
    if (!componentName || componentName === "index") continue;

    const assistant = `\`\`\`tsx\n${content}\n\`\`\``;
    // Leave ample room (~350 tokens) for system + user prompt
    if (sysTokens + estimateTokens(assistant) + 350 > MAX_TOKENS) continue;

    const category = detectCategory(item.p, content);
    const exportsList = extractExports(content);

    let score = 0;
    if (/motion\/react|framer-motion/.test(content)) score += 3;
    if (/useMotionValue|useSpring|useTransform/.test(content)) score += 3;
    if (/useReducedMotion/.test(content)) score += 2;
    if (/aria-|role=/.test(content)) score += 2;
    if (exportsList.length > 0) score += 2;
    if (bytes >= 1500 && bytes <= 6200) score += 2;
    if (item.p.includes("examples/") || item.p.includes("demo")) score -= 1;

    scored.push({
      item,
      content,
      componentName,
      category,
      exportsList,
      score,
    });
  }

  // Sort deterministically by quality score desc, then path asc
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.p < b.item.p ? -1 : a.item.p > b.item.p ? 1 : 0;
  });

  // First pass: pick highest-scoring candidate from distinct categories, stems & componentNames
  const chosen = [];
  const usedComponents = new Set();
  const usedCategories = new Set();
  const usedStems = new Set();

  const stemOf = (name) =>
    name
      .split("/")
      .map((s) => s.replace(/-\d+$/, ""))
      .filter((s) => s !== "index")
      .join("/");

  for (const cand of scored) {
    if (chosen.length >= targetCount) break;
    const stem = stemOf(cand.componentName);
    if (usedComponents.has(cand.componentName)) continue;
    if (usedStems.has(stem)) continue;
    if (usedCategories.has(cand.category)) continue;
    usedComponents.add(cand.componentName);
    usedStems.add(stem);
    usedCategories.add(cand.category);
    chosen.push(cand);
  }

  // Second pass: fill up to targetCount from remaining unique stems/componentNames
  for (const cand of scored) {
    if (chosen.length >= targetCount) break;
    const stem = stemOf(cand.componentName);
    if (usedComponents.has(cand.componentName)) continue;
    if (usedStems.has(stem)) continue;
    usedComponents.add(cand.componentName);
    usedStems.add(stem);
    chosen.push(cand);
  }

  // Third pass (fallback): fill any remaining slot from unique componentNames
  for (const cand of scored) {
    if (chosen.length >= targetCount) break;
    if (usedComponents.has(cand.componentName)) continue;
    usedComponents.add(cand.componentName);
    chosen.push(cand);
  }

  if (chosen.length < targetCount) {
    throw new Error(
      `Registry "${regId}" yielded only ${chosen.length}/${targetCount} clean TSX candidates.`
    );
  }

  return chosen;
}

if (!fs.existsSync(CHUNKS_ROOT)) {
  throw new Error(`Missing cleaned chunks directory: ${CHUNKS_ROOT}`);
}
if (!fs.existsSync(SYSTEM_PROMPT_FILE)) {
  throw new Error(`Missing system prompt file: ${SYSTEM_PROMPT_FILE}`);
}

const registryIds = fs
  .readdirSync(CHUNKS_ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

const pairs = [];
let seq = 1;

for (const regId of registryIds) {
  const entries = loadCleanedRegistryEntries(regId);
  const selected = selectCandidatesForRegistry(regId, entries, TARGET_PER_REGISTRY);

  for (const cand of selected) {
    const id = `rtl-motion-${String(seq++).padStart(3, "0")}`;
    const features = extractFeatures(regId, cand.category, cand.content);
    const user = buildUserPrompt({
      regId,
      component: cand.componentName,
      category: cand.category,
      exportsList: cand.exportsList,
      code: cand.content,
    });
    const assistant = `\`\`\`tsx\n${cand.content}\n\`\`\``;

    pairs.push({
      id,
      category: cand.category,
      registry: regId,
      component: cand.componentName,
      sourcePath: cand.item.p,
      features,
      system: RUNTIME_SYSTEM_PROMPT,
      user,
      assistant,
      messages: [
        { role: "system", content: RUNTIME_SYSTEM_PROMPT },
        { role: "user", content: user },
        { role: "assistant", content: assistant },
      ],
    });
  }
}

const dataset = {
  total: pairs.length,
  registriesCount: registryIds.length,
  pairs,
};

const validation = validateDataset(dataset, {
  minPairs: 40,
  minRegistries: 10,
  maxTokens: MAX_TOKENS,
});

if (!validation.ok) {
  throw new Error(`Dataset validation failed:\n${validation.errors.join("\n")}`);
}

fs.mkdirSync(path.dirname(OUT_DATASET), { recursive: true });
fs.writeFileSync(OUT_DATASET, `${JSON.stringify(dataset, null, 2)}\n`);

console.log("✅ Rebuilt public/ai/dataset.json:");
console.log(
  `   total=${validation.stats.total} · uniqueComponents=${validation.stats.uniqueComponents} · uniqueUsers=${validation.stats.uniqueUsers} · distinctRegistries=${validation.stats.distinctRegistries} · maxTokens=${validation.stats.maxTokens}`
);
console.log("   registries:", validation.stats.registries);
console.log("   categories:", validation.stats.categories);
