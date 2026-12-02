export type ComponentCategoryId =
  | "buttons"
  | "cards"
  | "navigation"
  | "overlays"
  | "forms"
  | "data"
  | "typography"
  | "backgrounds"
  | "ai-blocks";

export interface ComponentCategoryMeta {
  id: ComponentCategoryId;
  labelFa: string;
}

export const COMPONENT_CATEGORIES: ComponentCategoryMeta[] = [
  { id: "buttons", labelFa: "دکمه‌ها و نشانگرها" },
  { id: "cards", labelFa: "کارت‌ها و بنرها" },
  { id: "navigation", labelFa: "منوها و ناوبری" },
  { id: "overlays", labelFa: "مدال، کشو و پاپ‌اور" },
  { id: "forms", labelFa: "فرم‌ها، ورودی و تقویم" },
  { id: "data", labelFa: "جداول و داده‌نمایی" },
  { id: "typography", labelFa: "متن و تایپوگرافی" },
  { id: "backgrounds", labelFa: "پس‌زمینه و شیدر" },
  { id: "ai-blocks", labelFa: "واسط‌های هوش مصنوعی و بلاک‌ها" },
];

export const CATEGORY_LABEL_MAP: Record<ComponentCategoryId, string> = {
  buttons: "دکمه‌ها و نشانگرها",
  cards: "کارت‌ها و بنرها",
  navigation: "منوها و ناوبری",
  overlays: "مدال، کشو و پاپ‌اور",
  forms: "فرم‌ها، ورودی و تقویم",
  data: "جداول و داده‌نمایی",
  typography: "متن و تایپوگرافی",
  backgrounds: "پس‌زمینه و شیدر",
  "ai-blocks": "واسط‌های هوش مصنوعی و بلاک‌ها",
};

export type PreviewArchetypeId =
  | "kinetic-text"
  | "button-interactive"
  | "card-bento"
  | "bank-card-3d"
  | "nav-dock"
  | "modal-drawer"
  | "form-otp-input"
  | "calendar-date"
  | "dashboard-table-chart"
  | "ai-chat-ui"
  | "device-mockup"
  | "background-canvas"
  | "billing-cta-block"
  | "code-anatomy-live";

export interface ArchetypeMeta {
  id: PreviewArchetypeId;
  labelFa: string;
  descFa: string;
}

export const ARCHETYPE_META: Record<PreviewArchetypeId, ArchetypeMeta> = {
  "kinetic-text": {
    id: "kinetic-text",
    labelFa: "تایپوگرافی جنبشی",
    descFa: "تایپ، مورف، شمارنده زنده و درخشش فارسی بدون شکستن حروف چسبان",
  },
  "button-interactive": {
    id: "button-interactive",
    labelFa: "دکمه تعاملی",
    descFa: "جذب مغناطیسی، موج کلیک، فلیپ و دکمه‌های کپی/ستاره با واکنش آنی",
  },
  "card-bento": {
    id: "card-bento",
    labelFa: "کارت بنتو سه‌بعدی",
    descFa: "زاویه سه‌بعدی حساس به موس و پرتو نوری شعاعی روی شبکه بنتو",
  },
  "bank-card-3d": {
    id: "bank-card-3d",
    labelFa: "کارت بانکی شتاب",
    descFa: "تشخیص پیش‌شماره ۱۸ بانک ایران، الگوریتم Luhn و هولوگرام سه‌بعدی RTL",
  },
  "nav-dock": {
    id: "nav-dock",
    labelFa: "داک و ناوبری",
    descFa: "داک مغناطیسی، تب‌های فنری با layoutId و فهرست پین‌شده RTL",
  },
  "modal-drawer": {
    id: "modal-drawer",
    labelFa: "مدال، کشو و پاپ‌اور",
    descFa: "پیش‌نمایش زنده باز و بسته شدن دیالوگ، کشو و پاپ‌اور دسترس‌پذیر",
  },
  "form-otp-input": {
    id: "form-otp-input",
    labelFa: "فرم، OTP و کنترل ورودی",
    descFa: "کد تایید ایزوله‌شده LTR، اسلایدر بازه‌ای، کلید و انتخابگر رنگ",
  },
  "calendar-date": {
    id: "calendar-date",
    labelFa: "تقویم جلالی و تاریخ",
    descFa: "تقویم خورشیدی بومی با انتخاب بازه زمانی و تفکیک تعطیلات",
  },
  "dashboard-table-chart": {
    id: "dashboard-table-chart",
    labelFa: "جدول و داده‌نمایی",
    descFa: "جدول مالی مرتب‌شونده با ارقام هم‌عرض .font-numeric و نمودار زنده",
  },
  "ai-chat-ui": {
    id: "ai-chat-ui",
    labelFa: "رابط هوش مصنوعی",
    descFa: "زنجیره استدلال، کامپوزر پرامپت و کارت تایید ابزارهای هوشمند",
  },
  "device-mockup": {
    id: "device-mockup",
    labelFa: "موکاپ دستگاه و کیبورد",
    descFa: "کیبورد تعاملی، آیفون با جزیره پویا و قاب مک‌بوک/مرورگر",
  },
  "background-canvas": {
    id: "background-canvas",
    labelFa: "پس‌زمینه زنده و شیدر",
    descFa: "ذرات تعاملی، شفق قطبی، گرید نقطه‌ای و میدان ستاره‌باران واکنش‌گر",
  },
  "billing-cta-block": {
    id: "billing-cta-block",
    labelFa: "بلاک قیمت‌گذاری و CTA",
    descFa: "بلاک‌های تعرفه، صورتحساب و فراخوان اقدام بومی فارسی",
  },
  "code-anatomy-live": {
    id: "code-anatomy-live",
    labelFa: "آناتومی کد و هوک",
    descFa: "تحلیل زنده Props، نمادهای خروجی و گراف وابستگی‌های فایل سورس",
  },
};

export interface ArchetypeControlValues {
  dirMode: "rtl" | "ltr";
  // kinetic-text
  textSample: string;
  textVariant: "typing" | "morphing" | "shimmer" | "counter";
  textSpeed: number;
  // button-interactive
  buttonLabel: string;
  buttonVariant: "solid" | "glass" | "glow";
  magneticEnabled: boolean;
  rippleEnabled: boolean;
  // card-bento / bank-card-3d
  tiltAngle: number;
  spotlightEnabled: boolean;
  bentoCols: 1 | 2 | 3;
  cardPan: string;
  showLuhnBadge: boolean;
  // nav-dock
  navVariant: "dock" | "tabs" | "pinned";
  navItemsCount: number;
  navMagnify: number;
  // modal-drawer
  overlayVariant: "modal" | "drawer" | "popover";
  overlayBlur: boolean;
  // form-otp-input
  formVariant: "otp" | "slider" | "switch" | "color";
  otpLength: 4 | 5 | 6;
  persianDigits: boolean;
  // calendar-date
  calendarRangeMode: boolean;
  showHolidays: boolean;
  // dashboard-table-chart
  chartMode: "table" | "bars" | "spark";
  showSparkline: boolean;
  // ai-chat-ui
  aiVariant: "reasoning" | "composer" | "tool-approval";
  showTokenMeter: boolean;
  // device-mockup
  deviceVariant: "keyboard" | "iphone-island" | "macbook";
  soundFeedback: boolean;
  // background-canvas
  bgVariant: "particles" | "aurora" | "dot-grid" | "waves";
  bgDensity: number;
  bgSpeed: number;
  bgInteractive: boolean;
  // billing-cta-block
  billingCycle: "monthly" | "yearly";
  blockVariant: "pricing" | "cta" | "invoice";
  highlightPopular: boolean;
}

export const DEFAULT_ARCHETYPE_CONTROLS: ArchetypeControlValues = {
  dirMode: "rtl",
  textSample: "مهندسی رابط کاربری اصیل فارسی در ۶۰ فریم",
  textVariant: "typing",
  textSpeed: 1,
  buttonLabel: "اجرای تعامل زنده",
  buttonVariant: "glow",
  magneticEnabled: true,
  rippleEnabled: true,
  tiltAngle: 12,
  spotlightEnabled: true,
  bentoCols: 2,
  cardPan: "6219861940285519",
  showLuhnBadge: true,
  navVariant: "dock",
  navItemsCount: 5,
  navMagnify: 1.4,
  overlayVariant: "modal",
  overlayBlur: true,
  formVariant: "otp",
  otpLength: 5,
  persianDigits: true,
  calendarRangeMode: true,
  showHolidays: true,
  chartMode: "table",
  showSparkline: true,
  aiVariant: "reasoning",
  showTokenMeter: true,
  deviceVariant: "keyboard",
  soundFeedback: true,
  bgVariant: "particles",
  bgDensity: 32,
  bgSpeed: 1,
  bgInteractive: true,
  billingCycle: "yearly",
  blockVariant: "pricing",
  highlightPopular: true,
};

export interface ExtractedProp {
  name: string;
  type: string;
  required: boolean;
  defaultValue?: string;
}

export interface ExportedSymbol {
  kind: "component" | "hook" | "function" | "type" | "const";
  name: string;
}

export interface ComponentDependencies {
  packages: string[];
  internalImports: string[];
  installCommand: string;
}

export interface CatalogHighlight {
  id: string;
  titleFa: string;
  descriptionFa: string;
  archetype: PreviewArchetypeId;
}

export const COMPONENT_CATALOG: CatalogHighlight[] = [
  {
    id: "iranian-3d-bank-card",
    titleFa: "کارت بانکی سه‌بعدی و هولوگرافیک شتاب",
    descriptionFa:
      "تشخیص خودکار ۱۸ بانک ایران از روی BIN، اعتبارسنجی Luhn و قرینه‌سازی محور چرخش در RTL.",
    archetype: "bank-card-3d",
  },
  {
    id: "persian-kinetic-typography",
    titleFa: "تایپوگرافی جنبشی فارسی",
    descriptionFa:
      "انیمیشن کلمه‌به‌کلمه با حفظ اتصال حروف و نیم‌فاصله (ZWNJ) و تایمر ۶۰ فریم.",
    archetype: "kinetic-text",
  },
  {
    id: "rtl-magnetic-dock",
    titleFa: "داک مغناطیسی ۶۰ فریم",
    descriptionFa: "بزرگ‌نمایی پیوسته آیکون‌ها بر اساس فاصله اشاره‌گر موس بدون Re-render.",
    archetype: "nav-dock",
  },
  {
    id: "dynamic-island",
    titleFa: "جزیره پویا (Dynamic Island)",
    descriptionFa: "تغییر ابعاد سیال با فیزیک فنر بین حالت دستیار، پخش و تایمر.",
    archetype: "device-mockup",
  },
  {
    id: "jalali-calendar",
    titleFa: "تقویم خورشیدی (جلالی) با فنر",
    descriptionFa: "تقویم شمسی RTL با انتخاب بازه، نشانگر سیال و تفکیک تعطیلات.",
    archetype: "calendar-date",
  },
  {
    id: "spotlight-card",
    titleFa: "کارت بنتو با پرتو نوری ماوس",
    descriptionFa: "هاله نوری شعاعی روی مرز و سطح کارت با رهگیری ۶۰ فریم ماوس.",
    archetype: "card-bento",
  },
  {
    id: "prompt-composer",
    titleFa: "کامپوزر پرامپت و زنجیره استدلال هوش مصنوعی",
    descriptionFa: "نمایش مرحله‌به‌مرحله تحلیل مدل، تایید ابزار و ورودی پیام هوشمند.",
    archetype: "ai-chat-ui",
  },
  {
    id: "account-billing",
    titleFa: "بلاک تعرفه و صورتحساب فارسی",
    descriptionFa: "سوئیچ دوره ماهانه/سالانه و نمایش ارقام تومانی با فونت هم‌عرض.",
    archetype: "billing-cta-block",
  },
];

const GENERIC_FILENAMES = new Set([
  "index",
  "page",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "main",
  "component",
  "header",
  "footer",
  "hero-section",
  "logo-cloud",
  "loading-state",
  "landing-page",
  "features",
  "banner",
  "data-table",
  "cta",
  "pricing",
  "stats",
  "testimonials",
  "navbar",
  "account-billing",
  "account-notifications",
  "attachment-list",
  "calendar-block",
  "conversation",
  "empty-search",
  "file-manager",
  "identity-review",
  "login-form",
  "payment-methods",
  "recent-items",
  "app-sidebar",
  "team",
]);

const SKIP_FOLDER_SEGMENTS = new Set([
  "components",
  "ui",
  "primitives",
  "registry-components",
  "registry-primitives",
  "v2-primitives",
  "blocks",
  "rasa-farsi-blocks",
  "rasa-farsi-ui",
  "effects",
  "src",
]);

/** Formats a clear parent + filename display title so `index.tsx` or `one.tsx` is never anonymous. */
export function formatComponentDisplayName(filePath: string): {
  title: string;
  parent: string;
  fileName: string;
} {
  const parts = filePath.split("/").filter(Boolean);
  const fileName = parts[parts.length - 1] ?? filePath;
  const stem = fileName.replace(/\.[^.]+$/, "").toLowerCase();
  const parentDirs = parts.slice(0, -1);

  let contextFolder = "";
  for (let i = parentDirs.length - 1; i >= 0; i--) {
    const seg = parentDirs[i];
    if (!SKIP_FOLDER_SEGMENTS.has(seg.toLowerCase()) && seg.toLowerCase() !== stem) {
      contextFolder = seg;
      break;
    }
  }
  if (!contextFolder && parentDirs.length > 0) {
    const last = parentDirs[parentDirs.length - 1];
    if (last.toLowerCase() !== stem) contextFolder = last;
  }

  const parent = parentDirs.join("/");
  if (GENERIC_FILENAMES.has(stem) && contextFolder) {
    return {
      title: `${contextFolder} · ${fileName}`,
      parent,
      fileName,
    };
  }
  return {
    title: fileName,
    parent: contextFolder || parent,
    fileName,
  };
}

/** Classifies any registry file into one of 9 clean functional categories. */
export function classifyComponentCategory(
  filePath: string,
  registryId: string
): ComponentCategoryId {
  const p = filePath.toLowerCase();

  if (
    /(dialog|modal|drawer|sheet|popover|tooltip|hover-card|preview-card|preview-link|alert-dialog|toast|notification|disclosure|floating-panel|expandable-screen|wizard)/.test(
      p
    )
  ) {
    return "overlays";
  }

  if (
    /(dock|navbar|navigation|menubar|menu|sidebar|tabs|tab-|breadcrumb|pagination|pinned-list|radial-menu|radial-nav|toolbar|action-search|scroll-progress|collapsible|team-selector|command)/.test(
      p
    )
  ) {
    return "navigation";
  }

  if (
    /(calendar|date|day-picker|otp|input|textarea|form|select|combobox|checkbox|radio|switch|toggle|slider|color-picker|dropzone|file-input|password|coupon|login|signup|search-input|rating|poll|signature|credit-card-form|vote)/.test(
      p
    )
  ) {
    return "forms";
  }

  if (
    /(text|typography|typewriter|typing|morphing|counting-number|rolling-number|sliding-number|scrolling-number|number-flow|shimmer|heading|spoiler|ransom|blockquote|cradle-text|fuzzy-text|glitch-text|scramble|split-text|split-flap|dia-text|aurora-text|comic-text|marquee|gravity-letters|slide-text)/.test(
      p
    )
  ) {
    return "typography";
  }

  if (
    /(background|bg-|shader|aurora|stars|meteors|particles|grid-pattern|dot-pattern|dot-field|dither|ether|warp|liquid-metal|confetti|fireworks|hexagon|topography|globe|cobe|retro-grid|light-beams|light-rays|lightning|iridescence|silk|novatrix|singularity|siri-orb|cursor|spark|blob|trail|crtwarp|waves|ripple-grid|ripple-bg)/.test(
      p
    )
  ) {
    return "backgrounds";
  }

  if (
    /(chart|table|analytics|heatmap|kpi|sparkline|graph|slope|streamgraph|ridgeline|progress|gauge|timer|countdown|kanban|sortable-list|file-manager|activity|diff-viewer|json-viewer|spending-ring|bar-list|stat-trend|elapsed)/.test(
      p
    )
  ) {
    return "data";
  }

  if (
    /(^|\/)(ai-|prompt|reasoning|chain-of-thought|chat|conversation|agent|citation|context-meter|tool-approval|voice|billing|pricing|invoice|cta|call-to-action|hero|footer|faq|testimonial|checkout|payment-methods|account-|subscription)/.test(
      p
    ) ||
    registryId === "tailark-blocks"
  ) {
    return "ai-blocks";
  }

  if (
    /(button|btn|badge|pill|copy|share-button|follow-button|like-button|star|subscribe|hold-button|undo-button|theme-toggler|bell-toggle|switchboard|tactile)/.test(
      p
    )
  ) {
    return "buttons";
  }

  if (
    /(card|bento|banner|carousel|gallery|avatar|apple-|iphone|ipad|macbook|safari|android|keyboard|display-xdr|watch-ultra|tilted|folded|shift-card|glow|spotlight|evervault|hologram|lenticular|scratch-card|ticket|receipt|tweet|dynamic-island|browser-window)/.test(
      p
    )
  ) {
    return "cards";
  }

  if (registryId === "persian-blocks-and-calendar") return "ai-blocks";
  if (registryId === "react-bits-ts-tailwind") return "backgrounds";
  return "cards";
}

/**
 * Resolves the best-matching interactive live preview archetype from filePath, loaded TSX source, and registryId.
 * Strictly keeps `bank-card-3d` scoped to genuine bank/fintech/payment components.
 */
export function resolvePreviewArchetype(
  filePath: string,
  code: string,
  registryId: string
): PreviewArchetypeId {
  const p = filePath.toLowerCase();
  const sample = code.slice(0, 4000);
  const sampleLower = sample.toLowerCase();

  // 1. Pure hooks / non-JSX utilities / registry manifests
  const isRegistryConfig = /_registry\.ts|_components-registry\.ts|_pages-registry\.ts/.test(p);
  const isPureTs =
    p.endsWith(".ts") &&
    !p.endsWith(".tsx") &&
    !/return\s*\(?\s*</.test(sample);
  const isHookFile = /(^|\/)(use-[a-z0-9-]+|strict-context|hydration-locale|part|press|glide|origin)\.(ts|tsx)$/.test(
    p
  );
  if (isRegistryConfig || isPureTs || isHookFile) {
    return "code-anatomy-live";
  }

  // 2. Bank / Fintech / Payment 3D Card — STRICTLY only when bank/payment/fintech related
  if (
    /(bank-card|credit-card|shetab|fintech|card-field|payment-method|debit-card)/.test(p) ||
    (/(shetab|luhn|بانک|شبا|شماره کارت)/.test(sampleLower) && /card/.test(p))
  ) {
    return "bank-card-3d";
  }

  // 3. Hardware & Device Mockups (keyboard, iphone, ipad, macbook, safari, android, dynamic island)
  if (
    /(keyboard|apple-keyboard|macbook|mac-screen|iphone|ipad|android|safari|dynamic-island|pro-display|watch-ultra|browser-window)/.test(
      p
    )
  ) {
    return "device-mockup";
  }

  // 4. Jalali / Date & Calendar
  if (/(calendar|day-picker|date-picker|jalali|mini-calendar|flip-calendar|heatmap-calendar)/.test(p)) {
    return "calendar-date";
  }

  // 5. AI Chat / Prompt / Reasoning / Tool Approval
  if (
    /(^|\/|-)(ai-|prompt|reasoning|chain-of-thought|conversation|chat-message|expandable-chat|tool-approval|context-meter|citations|agent-|response-stream|ai-voice)/.test(
      p
    )
  ) {
    return "ai-chat-ui";
  }

  // 6. Billing / Pricing / Invoice / CTA / Hero Marketing Blocks
  if (
    (!/(button|btn)/.test(p) &&
      /(pricing|billing|invoice|receipt|cta|call-to-action|hero-section|price-flow|checkout|plan|account-billing|subscribe)/.test(
        p
      )) ||
    (registryId === "tailark-blocks" && /(pricing|cta|hero|feature)/.test(p))
  ) {
    return "billing-cta-block";
  }

  // 7. Dashboard Tables, Charts, Gauges & Data Grids
  if (
    /(table|chart|analytics|kpi|sparkline|slope|streamgraph|ridgeline|bar-list|file-manager|kanban|gauge|stat-trend|diff-viewer|json-viewer|spending-ring|countdown|timer)/.test(
      p
    )
  ) {
    return "dashboard-table-chart";
  }

  // 8. Modals, Drawers, Sheets, Popovers, Dialogs, Accordions
  if (
    /(dialog|modal|drawer|sheet|popover|tooltip|hover-card|preview-card|preview-link|alert-dialog|toast|floating-panel|disclosure|accordion|wizard|expandable-screen)/.test(
      p
    )
  ) {
    return "modal-drawer";
  }

  // 9. Forms, OTP, Sliders, Switches, Pickers
  if (
    /(otp|input|form|slider|switch|toggle|checkbox|radio|select|combobox|color-picker|dropzone|file-input|password|coupon|login|signup|search-input|rating|poll|signature|vote)/.test(
      p
    )
  ) {
    return "form-otp-input";
  }

  // 10. Navigation, Dock, Tabs, Menus, Sidebars
  if (
    /(dock|navbar|navigation|menubar|menu|sidebar|tabs|tab-|breadcrumb|pagination|pinned-list|radial-menu|radial-nav|toolbar|action-search|scroll-progress|collapsible|team-selector|command)/.test(
      p
    )
  ) {
    return "nav-dock";
  }

  // 11. Kinetic Typography & Animated Numbers
  if (
    /(text|typing|typewriter|morphing|counting-number|rolling-number|sliding-number|scrolling-number|number-flow|shimmer|heading|spoiler|ransom|blockquote|cradle|fuzzy|glitch|scramble|split-text|split-flap|dia-text|aurora-text|comic-text|marquee|gravity-letters)/.test(
      p
    )
  ) {
    return "kinetic-text";
  }

  // 12. Interactive Buttons & Micro-triggers
  if (
    /(button|btn|copy|share-button|follow-button|like-button|star|hold-button|undo-button|theme-toggler|bell-toggle|switchboard|tactile)/.test(
      p
    )
  ) {
    return "button-interactive";
  }

  // 13. Backgrounds, Shaders, Particles, Globes & Cursor Effects
  if (
    /(background|bg-|shader|aurora|stars|meteors|particles|grid-pattern|dot-pattern|dot-field|dither|ether|warp|liquid-metal|confetti|fireworks|hexagon|topography|globe|cobe|retro-grid|light-beams|light-rays|lightning|iridescence|silk|novatrix|singularity|siri-orb|cursor|spark|blob|trail|crtwarp|waves|ripple)/.test(
      p
    )
  ) {
    return "background-canvas";
  }

  // 14. Bento & 3D Interactive Cards
  if (/(bento|card|carousel|gallery|avatar|tweet|testimonial|feature|logo-cloud)/.test(p)) {
    return "card-bento";
  }

  // Code-content fallback heuristics for generic filenames like `one.tsx` or `index.tsx`
  if (code) {
    if (/<table|recharts|ResponsiveContainer|BarChart/.test(sample)) return "dashboard-table-chart";
    if (/<form|<input|useForm/.test(sampleLower)) return "form-otp-input";
    if (/dialog|modal|drawer|popover/i.test(sample)) return "modal-drawer";
    if (/canvas|requestAnimationFrame|THREE|glsl|shader/i.test(sample)) return "background-canvas";
    if (/تومان|ریال|قیمت|تعرفه|pricing|billing/i.test(sample)) return "billing-cta-block";
    if (/<button/i.test(sample) && !/<section/i.test(sample)) return "button-interactive";
    if (!/<[A-Za-z]/.test(sample)) return "code-anatomy-live";
  }

  return "card-bento";
}

/** Normalizes an import specifier to its root npm package name, or returns null for local/react imports. */
function normalizeNpmPackage(specifier: string): string | null {
  if (!specifier) return null;
  if (
    specifier.startsWith(".") ||
    specifier.startsWith("/") ||
    specifier.startsWith("@/") ||
    specifier.startsWith("~/") ||
    specifier.startsWith("@workspace/") ||
    specifier.startsWith("node:")
  ) {
    return null;
  }
  if (specifier === "react" || specifier === "react-dom" || specifier.startsWith("react/")) {
    return null;
  }
  if (specifier.startsWith("@")) {
    const parts = specifier.split("/");
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : specifier;
  }
  return specifier.split("/")[0] ?? null;
}

/** Parses real `import ... from "..."` packages and internal paths from TSX/TS source code. */
export function extractComponentDependencies(code: string): ComponentDependencies {
  const pkgSet = new Set<string>();
  const internalSet = new Set<string>();
  const re =
    /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;

  let m: RegExpExecArray | null;
  while ((m = re.exec(code)) !== null) {
    const spec = (m[1] ?? m[2] ?? "").trim();
    if (!spec) continue;
    if (spec.startsWith("@/") || spec.startsWith("@workspace/") || spec.startsWith("./") || spec.startsWith("../")) {
      internalSet.add(spec);
      continue;
    }
    const pkg = normalizeNpmPackage(spec);
    if (pkg) pkgSet.add(pkg);
  }

  const packages = Array.from(pkgSet).sort();
  const internalImports = Array.from(internalSet).slice(0, 8);
  const installCommand = packages.length > 0 ? `npm i ${packages.join(" ")}` : "";

  return { packages, internalImports, installCommand };
}

/** Extracts TypeScript Props from interface/type declarations or destructured component parameters. */
export function extractComponentProps(code: string): ExtractedProp[] {
  const props: ExtractedProp[] = [];
  const seen = new Set<string>();

  const addProp = (name: string, type: string, required: boolean, defaultValue?: string) => {
    const cleanName = name.trim();
    if (!cleanName || cleanName.startsWith("...") || seen.has(cleanName)) return;
    seen.add(cleanName);
    props.push({
      name: cleanName,
      type: type.trim().replace(/\s+/g, " ").slice(0, 64) || "unknown",
      required,
      defaultValue: defaultValue?.trim().slice(0, 36),
    });
  };

  // Match `interface FooProps ... { ... }` or `type FooProps = { ... }`
  const blockRe =
    /(?:interface\s+\w*Props\w*(?:\s+extends\s+[^{]+)?|type\s+\w*Props\w*\s*=\s*(?:[^;{]*&\s*)?)\{([^}]{1,2600})\}/g;
  let bm: RegExpExecArray | null;
  while ((bm = blockRe.exec(code)) !== null) {
    const body = bm[1] ?? "";
    const lines = body.split(/\n|;/);
    for (const rawLine of lines) {
      const line = rawLine.replace(/\/\/.*$/, "").trim();
      if (!line || line.startsWith("/*") || line.startsWith("*")) continue;
      const pm = /^([A-Za-z_$][\w$]*)(\?)?\s*:\s*(.+?)(?:,)?$/.exec(line);
      if (pm) {
        addProp(pm[1], pm[3], !pm[2]);
      }
      if (props.length >= 14) break;
    }
    if (props.length >= 14) break;
  }

  // Enrich default values from destructured parameters `{ prop = defaultVal, ... }`
  const defaultsMap = new Map<string, string>();
  const paramRe = /(?:function\s+\w+|const\s+\w+\s*=\s*(?:React\.)?forwardRef[^(]*)\(\s*\{([\s\S]{1,1400}?)\}/g;
  let dm: RegExpExecArray | null;
  while ((dm = paramRe.exec(code)) !== null) {
    const inside = dm[1] ?? "";
    for (const part of inside.split(",")) {
      const cleaned = part.replace(/\/\/.*$/, "").trim();
      const eq = /^([A-Za-z_$][\w$]*)\s*=\s*(.+)$/.exec(cleaned);
      if (eq) defaultsMap.set(eq[1], eq[2].trim());
    }
  }

  for (const p of props) {
    if (!p.defaultValue && defaultsMap.has(p.name)) {
      p.defaultValue = defaultsMap.get(p.name)?.slice(0, 36);
      p.required = false;
    }
  }

  // Fallback: if no Props interface/type found, collect inline destructured parameters
  if (props.length === 0) {
    for (const [k, v] of defaultsMap.entries()) {
      addProp(k, inferLiteralType(v), false, v);
      if (props.length >= 12) break;
    }
  }

  return props;
}

function inferLiteralType(val: string): string {
  if (val === "true" || val === "false") return "boolean";
  if (/^-?\d+(\.\d+)?$/.test(val)) return "number";
  if (/^["'`]/.test(val)) return "string";
  if (val.startsWith("[")) return "array";
  if (val.startsWith("{")) return "object";
  return "unknown";
}

/** Extracts exported component/hook/type/const symbols from source code. */
export function extractExportedSymbols(code: string): ExportedSymbol[] {
  const out: ExportedSymbol[] = [];
  const seen = new Set<string>();
  const push = (kind: ExportedSymbol["kind"], name: string) => {
    if (!name || seen.has(name)) return;
    seen.add(name);
    out.push({ kind, name });
  };

  const fnRe = /export\s+(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g;
  let m: RegExpExecArray | null;
  while ((m = fnRe.exec(code)) !== null) {
    const n = m[1];
    push(n.startsWith("use") ? "hook" : /^[A-Z]/.test(n) ? "component" : "function", n);
  }

  const constRe = /export\s+const\s+([A-Za-z_$][\w$]*)/g;
  while ((m = constRe.exec(code)) !== null) {
    const n = m[1];
    push(n.startsWith("use") ? "hook" : /^[A-Z]/.test(n) ? "component" : "const", n);
  }

  const typeRe = /export\s+(?:type|interface)\s+([A-Za-z_$][\w$]*)/g;
  while ((m = typeRe.exec(code)) !== null) {
    push("type", m[1]);
  }

  const braceRe = /export\s*\{([^}]+)\}/g;
  while ((m = braceRe.exec(code)) !== null) {
    for (const token of m[1].split(",")) {
      const clean = token.trim().replace(/^type\s+/, "").split(/\s+as\s+/).pop()?.trim() ?? "";
      if (clean) {
        push(clean.startsWith("use") ? "hook" : /^[A-Z]/.test(clean) ? "component" : "const", clean);
      }
    }
  }

  return out.slice(0, 14);
}

/** Returns a non-intrusive license/attribution badge when a registry carries specific license terms. */
export function getRegistryLicenseNotice(
  registryId: string
): { badge: string; note: string } | null {
  if (registryId === "react-bits-ts-tailwind") {
    return {
      badge: "MIT + Commons Clause — بدون بازفروش مستقل",
      note: "استفاده در پروژه‌ها آزاد است؛ بازفروش به‌عنوان کتابخانه یا پکیج رقیب کامپوننت مجاز نیست.",
    };
  }
  return null;
}

/** Suggests smart control defaults when switching to a specific file path. */
export function deriveControlOverridesForFile(
  filePath: string,
  archetype: PreviewArchetypeId
): Partial<ArchetypeControlValues> {
  const p = filePath.toLowerCase();
  if (archetype === "kinetic-text") {
    if (/(counting|rolling|sliding|scrolling|number-flow)/.test(p)) return { textVariant: "counter" };
    if (/shimmer/.test(p)) return { textVariant: "shimmer" };
    if (/(morph|swap|rotating|scramble)/.test(p)) return { textVariant: "morphing" };
    return { textVariant: "typing" };
  }
  if (archetype === "nav-dock") {
    if (/tab/.test(p)) return { navVariant: "tabs" };
    if (/pinned|list/.test(p)) return { navVariant: "pinned" };
    return { navVariant: "dock" };
  }
  if (archetype === "modal-drawer") {
    if (/(drawer|sheet)/.test(p)) return { overlayVariant: "drawer" };
    if (/(popover|tooltip|hover-card|preview)/.test(p)) return { overlayVariant: "popover" };
    return { overlayVariant: "modal" };
  }
  if (archetype === "form-otp-input") {
    if (/color/.test(p)) return { formVariant: "color" };
    if (/(switch|toggle|checkbox)/.test(p)) return { formVariant: "switch" };
    if (/slider/.test(p)) return { formVariant: "slider" };
    return { formVariant: "otp" };
  }
  if (archetype === "dashboard-table-chart") {
    if (/(sparkline|slope|streamgraph|ridgeline)/.test(p)) return { chartMode: "spark" };
    if (/(chart|bar-list|analytics|gauge)/.test(p)) return { chartMode: "bars" };
    return { chartMode: "table" };
  }
  if (archetype === "ai-chat-ui") {
    if (/tool-approval/.test(p)) return { aiVariant: "tool-approval" };
    if (/(prompt|composer)/.test(p)) return { aiVariant: "composer" };
    return { aiVariant: "reasoning" };
  }
  if (archetype === "device-mockup") {
    if (/(iphone|ipad|android|dynamic-island|watch)/.test(p)) return { deviceVariant: "iphone-island" };
    if (/(macbook|mac-screen|safari|display|browser)/.test(p)) return { deviceVariant: "macbook" };
    return { deviceVariant: "keyboard" };
  }
  if (archetype === "background-canvas") {
    if (/aurora/.test(p)) return { bgVariant: "aurora" };
    if (/(dot|grid|hexagon)/.test(p)) return { bgVariant: "dot-grid" };
    if (/(wave|ether|warp|silk|liquid)/.test(p)) return { bgVariant: "waves" };
    return { bgVariant: "particles" };
  }
  if (archetype === "billing-cta-block") {
    if (/(invoice|receipt|billing)/.test(p)) return { blockVariant: "invoice" };
    if (/(cta|call-to-action|hero)/.test(p)) return { blockVariant: "cta" };
    return { blockVariant: "pricing" };
  }
  return {};
}
