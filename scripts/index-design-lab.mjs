#!/usr/bin/env node
/**
 * Indexes d:\Project\design-lab\ into src/data/designLabManifest.ts with
 * clean human-readable file titles, 0 broken 404 paths, proper 12-pillar
 * separation (including 02-TYPOGRAPHY-AND-PERSIAN-FONTS), and cleans/updates
 * src/data/skillsManifest.ts + public/vault/skills/ for R3 external skills.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DESIGN_LAB_DIR = path.join(ROOT, "design-lab");
const PUBLIC_DESIGN_LAB_DIR = path.join(ROOT, "public", "design-lab");
const VAULT_SKILLS_DIR = path.join(ROOT, "public", "vault", "skills");
const VAULT_BRANDS_DIR = path.join(ROOT, "public", "vault", "brands");

const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const PILLAR_META = {
  "00-INDEX-AND-BLUEPRINTS": {
    code: "00",
    titleFa: "بلوپرینت‌های مرجع و اطلس کل",
    descFa: "۱۰ بلوپرینت جامع معماری، روانشناسی، ریاضی، شیدر، صدا و فهرست مرجع کل آزمایشگاه",
    accent: "#E8B33A",
  },
  "01-WEB-DESIGN-AND-UI-SKILLS": {
    code: "01",
    titleFa: "طراحی وب، رابط کاربری و برندها",
    descFa: "اسکیل‌های رسمی و استانداردهای RTL، دسترس‌پذیری WCAG APG، طراحی رابط و سیستم‌های برند",
    accent: "#38BDF8",
  },
  "02-TYPOGRAPHY-AND-PERSIAN-FONTS": {
    code: "02",
    titleFa: "تایپوگرافی، خوشنویسی و فونت‌های فارسی",
    descFa:
      "دانشنامهٔ ۹۳ خانواده فونت فارسی، عربی و انگلیسی، قوانین اتصال حروف و بهینه‌سازی بدون پرش",
    accent: "#EC4899",
  },
  "02-WEB-MOTION-GRAPHICS-SKILLS": {
    code: "02",
    titleFa: "موشن گرافیک وب، GSAP و ۶۰ فریم",
    descFa: "اسکیل‌های انیمیشن Emil Kowalski، GSAP، Framer Motion، Remotion، Lenis و Lottie",
    accent: "#22D3EE",
  },
  "03-AFTER-EFFECTS-LAB": {
    code: "03",
    titleFa: "آزمایشگاه افترافکت و اکسپرشن‌ها",
    descFa: "موتورهای اینرسی، فنر، تقویم شمسی افترافکت، اسکریپت‌های ExtendScript و اتوماسیون",
    accent: "#A78BFA",
  },
  "04-UI-COMPONENT-REGISTRIES": {
    code: "04",
    titleFa: "رجیستری‌های کامپوننت و بومی فارسی",
    descFa:
      "کامپوننت‌های تعاملی، تقویم‌های جلالی، ابزارهای اعداد و مبالغ فارسی و کیت‌های استاندارد",
    accent: "#34D399",
  },
  "05-SHADERS-WEBGL-AND-ENGINES": {
    code: "05",
    titleFa: "شیدرهای GLSL، WebGL و Three.js",
    descFa: "شیدرهای Lygia، توابع نویز و SDF، عدسی اپتیکی، افکت‌های پس‌پردازش و صحنه‌های سه‌بعدی",
    accent: "#60A5FA",
  },
  "06-COPYWRITING-TRUST-AND-ANTI-CLICHE": {
    code: "06",
    titleFa: "کپی‌رایتینگ، اعتمادسازی و ضدکلیشه",
    descFa:
      "مهندسی متن تبلیغاتی، روان‌شناسی اقناع، حذف کلیشه‌های هوش مصنوعی و نگارش استاندارد فارسی",
    accent: "#F59E0B",
  },
  "07-COLOR-AND-HUMAN-VISUAL-PSYCHOLOGY": {
    code: "07",
    titleFa: "روانشناسی رنگ، ادراک بصری و تافتی",
    descFa: "فضای رنگی OKLCH، کنتراست APCA، قوانین ادوارد تافتی، گشتالت و عصب‌زیبایی‌شناسی",
    accent: "#2DD4BF",
  },
  "08-UI-SOUND-DESIGN-AND-SONIC-UX": {
    code: "08",
    titleFa: "مهندسی صدا، سینت‌سایزر و Sonic UX",
    descFa: "سنتز رویه‌ای Web Audio، الگوهای AudioBits و Tonely، اسیلاتورها و صدای تعاملی رابط",
    accent: "#FB7185",
  },
  "09-NEXT-GEN-WEB-LANGUAGES-AND-WASM-STACK": {
    code: "09",
    titleFa: "زبان‌های نسل جدید وب، WebGPU و WASM",
    descFa: "شیدرهای WGSL، موتورهای Rust/WASM، View Transitions، Scroll-Driven CSS و معماری مدرن",
    accent: "#F472B6",
  },
  "10-MATH-PHYSICS-CHEMISTRY-AND-COMPUTATIONAL-GEOMETRY": {
    code: "10",
    titleFa: "ریاضی، فیزیک، شیمی و هندسهٔ ایرانی",
    descFa: "گره‌چینی و شمسهٔ ایرانی، کاشی انیشتین، متابال و واکنش-نفوذ، شیشهٔ مایع و فیلتر ۱ یورو",
    accent: "#C084FC",
  },
};

const SUBCAT_TITLE_FA = {
  "00-INDEX-AND-BLUEPRINTS": {
    root: "مستندات و نقشه‌های مرجع",
  },
  "01-WEB-DESIGN-AND-UI-SKILLS": {
    "addyosmani-ui-engineering": "مهندسی رابط کاربری و عملکرد (Addy Osmani)",
    "anthropics-design-skills": "اسکیل رسمی طراحی فرانت‌اند آنتروپیک (Claude)",
    "emilkowalski-skills": "انیمیشن، جزئیات و طراحی اپل (Emil Kowalski)",
    "mengto-web-and-swiftui-skills": "طراحی وب، SwiftUI و موشن (Meng To)",
    "minimax-frontend-and-shader": "معماری فرانت‌اند پیشرفته و شیدر (MiniMax)",
    "modern-frontend-css-2026": "استانداردهای نوین CSS و معماری ۲۰۲۶",
    "perfect-design-anti-slop": "طراحی بی‌نقص و حذف کلیشه‌های هوش مصنوعی",
    "persian-rtl-and-bidi-rules": "قوانین RTL فارسی، Bidi و تایپوگرافی (R3)",
    "rauno-devouring-details": "جزئیات میکروتعاملی و مهندسی حس (Rauno Freiberg)",
    "ui-craft-and-interface-design": "صنعت رابط کاربری، عملکرد موشن و سیستم طراحی (R3)",
    "ui-ux-pro-max-system": "سیستم جامع UI/UX Pro Max (۶۷ استایل و پالت)",
    "vercel-agent-skills": "مهارت‌های رسمی مهندسی رابط Vercel",
    "vercel-design-guidelines": "راهنمای رسمی رابط کاربری و دسترسی‌پذیری Vercel",
    "wcag-apg-accessibility-rules": "دسترس‌پذیری WCAG 2.2 و الگوهای WAI-ARIA APG (R3)",
  },
  "02-TYPOGRAPHY-AND-PERSIAN-FONTS": {
    root: "دانشنامه و استانداردهای تایپوگرافی فارسی",
  },
  "02-WEB-MOTION-GRAPHICS-SKILLS": {
    "heygen-hyperframes-gsap": "موتور تایم‌لاین و موشن گرافیک GSAP",
    "howseen-code-motion-pipeline": "خط لولهٔ تولید موشن گرافیک با کد",
    "iart-motion-design-fundamentals": "اصول ۱۲گانه انیمیشن و FastDom بدون پرش",
    "kylezantos-motion-principles": "فیزیک فنر، زمان‌بندی و کارگردانی حرکت",
    "lottie-svg-animator": "انیمیشن‌های برداری SVG و Lottie",
    "lottiefiles-motion-director": "کارگردانی موشن و بهینه‌سازی وکتور",
    "motion-atlases-2026": "اطلس جامع ترنزیشن‌ها و میکروتعامل‌های ۶۰ فریم",
    "remotion-gsap-skill": "ترکیب Remotion و GSAP برای تیزرهای سینمایی",
    "remotion-motion-graphics-pro": "تولید موشن گرافیک حرفه‌ای با React",
    "remotion-official-skills": "مجموعه کامل مهارت‌های رسمی Remotion",
  },
  "03-AFTER-EFFECTS-LAB": {
    "00-masterpiece-showreel": "شوریل و پروژهٔ مرجع افترافکت",
    "01-ae-skills-and-sdk-kb": "پایگاه دانش، اسکیل‌ها و SDK افترافکت",
    "02-ae-expression-engines": "موتورهای اکسپرشن، فنر و اینرسی افترافکت",
    "03-ae-automation-jsx-scripts": "اسکریپت‌های اتوماسیون و فارسی‌ساز افترافکت",
  },
  "04-UI-COMPONENT-REGISTRIES": {
    "01-workbench-and-primitives": "میز کار و پریمیتیوهای پایهٔ رابط کاربری",
    "02-micro-interaction-and-springs": "کامپوننت‌های میکروتعاملی و فنری",
    "03-hero-bento-and-showcase": "بخش‌های هیرو، بنتو گرید و ویترین محصول",
  },
  "05-SHADERS-WEBGL-AND-ENGINES": {
    "hacker-persian-glyph-shaders": "شیدرهای هکری، ماتریکس و اطلس حروف فارسی (WebGL)",
    "01-webgl-and-glsl-shaders": "کتابخانهٔ جامع شیدرهای WebGL و GLSL",
    "02-scroll-and-timeline-engines": "موتورهای اسکرول نرم و تایم‌لاین سه‌بعدی",
  },
  "06-COPYWRITING-TRUST-AND-ANTI-CLICHE": {
    "01-copywriting-and-cro-frameworks": "چارچوب‌های کپی‌رایتینگ، تیترنویسی و CRO",
    "02-anti-cliche-and-humanizer": "ضدکلیشه و انسانی‌سازی لحن متن",
    "03-ux-writing-and-microcopy": "میکروکپی تجربهٔ کاربری، دکمه‌ها و پیام‌های خطا",
    "readme-copywriting-mastery": "کپی‌رایتینگ پیشرفته و معماری README",
  },
  "07-COLOR-AND-HUMAN-VISUAL-PSYCHOLOGY": {
    "01-color-science-60-30-10-and-cinematic": "علوم رنگ، قانون ۶۰-۳۰-۱۰، OKLCH و پالت سینمایی",
    "02-laws-of-ux-and-gestalt-perception": "قوانین روانشناسی UX، هیک، فیتز و گشتالت",
    "03-behavioral-psychology-and-persuasion": "روانشناسی رفتاری، اعتمادسازی و اقتصاد رفتاری",
    "color-psychology-intelligence": "روانشناسی رنگ، ادراک بصری و قانون ۶۰-۳۰-۱۰",
  },
  "08-UI-SOUND-DESIGN-AND-SONIC-UX": {
    "01-sonic-ux-skills-and-ai-agents": "اسکیل‌های مهندسی صدا و Sonic UX",
    "02-procedural-web-audio-ui-synths": "سینت‌سایزرهای رویه‌ای Web Audio بدون فایل خارجی",
    "03-react-sound-systems-and-packs": "سیستم‌ها و پکیج‌های صوتی تعاملی React",
    "04-tactile-switches-and-haptic-audio": "صداهای کلید مکانیکی، تیک و بازخورد لمسی",
  },
  "09-NEXT-GEN-WEB-LANGUAGES-AND-WASM-STACK": {
    "01-rust-wasm-and-min-size-skills": "موتورهای فوق‌سریع Rust و WebAssembly",
    "03-zero-vdom-signals-and-compilers": "معماری سیگنال، بدون Virtual DOM و کامپایلرها",
    "04-webgpu-wgsl-and-hybrid-engines": "شیدرهای نسل جدید WebGPU و زبان WGSL",
    "react-doctor-bug-audit": "کشف باگ، ممیزی کد و بهینه‌سازی React Doctor",
  },
  "10-MATH-PHYSICS-CHEMISTRY-AND-COMPUTATIONAL-GEOMETRY": {
    "01-applied-math-splines-and-noise-skills": "ریاضیات کاربردی، منحنی‌های اسپلاین و نویز فرکتالی",
    "02-physics-fluids-optics-and-softbody": "فیزیک سیالات، اپتیک اسنل-کوشی و شیشهٔ مایع",
    "03-chemistry-reaction-diffusion-and-emergence": "شیمی محاسباتی، متابال و واکنش-نفوذ گری-اسکات",
    "04-discrete-math-tilings-graphs-and-wfc": "ریاضیات گسسته، کاشی انیشتین و دیسک پواسون",
    "05-computational-geometry-sdf-and-persian-girih":
      "هندسهٔ محاسباتی، SDF و گره‌چینی و شمسهٔ ایرانی",
    "06-hidden-1-percent-disciplines-filters-and-horology":
      "فیلتر ۱ یورو، چرخ‌دنده‌های ساعت‌سازی، گیوشه و ریتم اقلیدسی",
  },
};

const GENERIC_HEADINGS = new Set([
  "overview",
  "introduction",
  "usage",
  "installation",
  "install",
  "getting started",
  "references",
  "reference",
  "readme",
  "skill",
  "changelog",
  "contributing",
  "license",
  "table of contents",
  "examples",
  "api",
  "notes",
  "summary",
]);

const GENERIC_BASENAMES = new Set([
  "skill",
  "readme",
  "references",
  "reference",
  "index",
  "page",
  "route",
  "types",
  "utils",
  "styles",
  "style",
  "main",
  "mod",
  "lib",
  "claude",
  "agents",
  "changelog",
  "contributing",
  "license",
  "unlicense",
  "bin",
  "cname",
  "package",
  "tsconfig",
  "design",
]);

function humanizeSlug(raw) {
  if (!raw) return "";
  const cleaned = raw
    .replace(/^\d+[-_]+/, "")
    .replace(
      /\.(md|mdx|tsx?|jsx?|mjs|mts|glsl|frag|vert|wgsl|py|rs|gd|css|html|json|ya?ml|wav|txt)$/i,
      ""
    )
    .replace(/\.assets$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  return cleaned
    .split(" ")
    .map((w) => {
      if (
        /^(ui|ux|rtl|ltr|webgl|wgsl|glsl|css|html|svg|api|apg|wcag|ai|3d|2d|crt|sdf|wfc|jsx|ae|sdk|wav|json|oklch|gsap|vdom|wasm|ssr|ios|fwa|cro|bin|otp)$/i.test(
          w
        )
      ) {
        return w.toUpperCase();
      }
      if (/^[A-Z0-9]{2,}$/.test(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

function cleanTitleText(str, maxLen = 60) {
  if (!str) return "";
  let s = str
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[`*_~#]/g, "")
    .replace(/^[-–—•·:\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > maxLen) {
    const cut = s.slice(0, maxLen);
    const lastSpace = cut.lastIndexOf(" ");
    s = (lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim() + "…";
  }
  return s;
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { fm: {}, body: raw };
  const fm = {};
  const lines = m[1].split(/\r?\n/);
  let currentKey = null;
  for (const line of lines) {
    const kv = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
    if (kv) {
      currentKey = kv[1].toLowerCase();
      let val = kv[2].trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (val !== "|" && val !== ">") {
        fm[currentKey] = val;
      } else {
        fm[currentKey] = "";
      }
    } else if (currentKey && /^\s+/.test(line)) {
      fm[currentKey] = `${fm[currentKey] || ""} ${line.trim()}`.trim();
    }
  }
  return { fm, body: raw.slice(m[0].length) };
}

const SKIP_CONTEXT_FOLDERS = new Set([
  "src",
  "lib",
  "core",
  "dist",
  "docs",
  "references",
  "skills",
  "rules",
  "scripts",
  "examples",
  "runs",
  "packages",
  "components",
  "addons",
  "react",
  "website",
]);

function pickContextFolder(relPath, subcatId) {
  const parts = relPath.split("/").filter(Boolean);
  parts.pop(); // remove filename
  const meaningful = parts.filter((p) => !SKIP_CONTEXT_FOLDERS.has(p.toLowerCase()));
  const candidate =
    meaningful[meaningful.length - 1] ||
    parts[parts.length - 1] ||
    (subcatId !== "root" ? subcatId : "");
  return humanizeSlug(candidate);
}

function extractFileTitle(fullPath, relPath, subcatId) {
  const fileName = path.basename(relPath);
  const ext = path.extname(fileName).toLowerCase();
  const baseNoExt = fileName.slice(0, fileName.length - ext.length);
  const ctx = pickContextFolder(relPath, subcatId);
  const humanFile = humanizeSlug(fileName);
  const isGenericFile = GENERIC_BASENAMES.has(baseNoExt.toLowerCase());

  let raw = "";
  try {
    const fd = fs.openSync(fullPath, "r");
    const buf = Buffer.alloc(4096);
    const bytesRead = fs.readSync(fd, buf, 0, 4096, 0);
    fs.closeSync(fd);
    raw = buf.toString("utf8", 0, bytesRead);
  } catch {
    return cleanTitleText(
      ctx ? (isGenericFile ? ctx : `${ctx} · ${humanFile}`) : humanFile || fileName
    );
  }

  // 1. Markdown / MDX
  if (ext === ".md" || ext === ".mdx") {
    const { fm, body } = parseFrontmatter(raw);
    const fmTitle = cleanTitleText(fm.title || "");
    const fmName = cleanTitleText(humanizeSlug(fm.name || ""));
    let heading = "";
    for (const line of body.split(/\r?\n/).slice(0, 45)) {
      const h = line.match(/^#{1,2}\s+(.+)$/);
      if (h) {
        heading = cleanTitleText(h[1]);
        break;
      }
    }
    const best = fmTitle || heading || fmName;
    if (
      best &&
      !GENERIC_HEADINGS.has(best.toLowerCase()) &&
      best.toLowerCase() !== baseNoExt.toLowerCase()
    ) {
      return best;
    }
    if (ctx && humanFile) {
      return isGenericFile ? cleanTitleText(ctx) : cleanTitleText(`${ctx} — ${humanFile}`);
    }
    return cleanTitleText(best || humanFile || fileName);
  }

  // 2. HTML
  if (ext === ".html") {
    const m = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (m) {
      const t = cleanTitleText(m[1]);
      if (t) return t;
    }
    return cleanTitleText(isGenericFile && ctx ? `${ctx} Demo` : humanFile || fileName);
  }

  // 3. JSON
  if (ext === ".json") {
    try {
      const fullText = fs.readFileSync(fullPath, "utf8");
      const obj = JSON.parse(fullText);
      const t = cleanTitleText(obj.title || obj.name || "");
      if (t && !GENERIC_BASENAMES.has(t.toLowerCase())) {
        return isGenericFile && ctx && !t.toLowerCase().includes(ctx.toLowerCase())
          ? cleanTitleText(`${ctx} · ${t}`)
          : t;
      }
    } catch {
      /* ignore partial/non-object json */
    }
    return cleanTitleText(ctx && isGenericFile ? ctx : humanFile || fileName);
  }

  // 4. Shaders (.glsl, .frag, .vert, .wgsl)
  if ([".glsl", ".frag", ".vert", ".wgsl"].includes(ext)) {
    const commentLines = raw
      .split(/\r?\n/)
      .slice(0, 12)
      .map((l) => l.trim())
      .filter(
        (l) =>
          l.startsWith("//") &&
          !/^\/\/\s*(http|copyright|license|spdx|@|original shader collected from)/i.test(l)
      )
      .map((l) => l.replace(/^\/\/\s*/, "").trim())
      .filter((l) => l.length > 3 && l.length < 72 && !/^[=\-*#]+$/.test(l));
    if (commentLines[0] && humanFile && commentLines[0].toLowerCase() !== humanFile.toLowerCase()) {
      return cleanTitleText(`${humanFile} — ${commentLines[0]}`);
    }
    return cleanTitleText(ctx && isGenericFile ? `${ctx} Shader` : `${humanFile} Shader`);
  }

  // 5. TypeScript / JavaScript / TSX / JSX / Svelte / Python / Rust / CSS
  if (
    [".ts", ".tsx", ".js", ".jsx", ".mjs", ".mts", ".svelte", ".py", ".rs", ".gd", ".css"].includes(
      ext
    )
  ) {
    const lines = raw.split(/\r?\n/).slice(0, 40);
    // Look for meaningful first-line JSDoc or header comment
    let docComment = "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || /^['"]use (client|strict)['"];?$/.test(trimmed)) continue;
      if (trimmed.startsWith("import ") || trimmed.startsWith("export ")) break;
      const cm = trimmed.match(/^(?:\/\/|\*|#|--)\s*(.+)$/);
      if (cm) {
        const cand = cm[1].replace(/\*\/$/, "").trim();
        if (
          cand.length >= 6 &&
          cand.length <= 72 &&
          !/^(@|copyright|license|spdx|eslint|ts-|http|!\/|-\*-|===|---)/i.test(cand)
        ) {
          docComment = cleanTitleText(cand);
          break;
        }
      }
    }

    // Look for primary exported symbol
    const expMatch = raw.match(
      /export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class|interface|type)\s+([A-Za-z_][A-Za-z0-9_]*)/
    );
    const expName = expMatch ? humanizeSlug(expMatch[1]) : "";

    if (fileName.startsWith("before-") || fileName.startsWith("after-")) {
      return cleanTitleText(ctx ? `${humanFile} (${ctx})` : humanFile);
    }

    if (isGenericFile) {
      if (expName && ctx && !expName.toLowerCase().includes(ctx.toLowerCase())) {
        return cleanTitleText(`${ctx} · ${expName}`);
      }
      if (ctx) {
        if (docComment && docComment.toLowerCase() !== ctx.toLowerCase()) {
          return cleanTitleText(`${ctx} — ${docComment}`);
        }
        return cleanTitleText(ctx);
      }
    }

    if (expName && expName.toLowerCase() !== humanFile.toLowerCase() && expName.length > 2) {
      return cleanTitleText(expName);
    }
    if (docComment && humanFile && !docComment.toLowerCase().includes(humanFile.toLowerCase())) {
      return cleanTitleText(`${humanFile} — ${docComment}`);
    }
    return cleanTitleText(ctx && isGenericFile ? ctx : humanFile || fileName);
  }

  // 6. Audio / Binary / Extensionless
  if (ext === ".wav") {
    return cleanTitleText(ctx ? `${ctx} — ${humanFile} WAV` : `${humanFile} WAV`);
  }
  return cleanTitleText(ctx ? `${ctx} · ${humanFile || fileName}` : humanFile || fileName);
}

function walkRegularFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".DS_Store" || entry.name === "Thumbs.db") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkRegularFiles(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function buildDesignLabManifest() {
  if (!fs.existsSync(DESIGN_LAB_DIR)) {
    throw new Error(`design-lab directory not found: ${DESIGN_LAB_DIR}`);
  }

  const pillarDirs = fs
    .readdirSync(DESIGN_LAB_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort(byCodeUnit);

  const pillars = [];
  let grandTotalFiles = 0;

  for (const pillarId of pillarDirs) {
    const pillarPath = path.join(DESIGN_LAB_DIR, pillarId);
    const meta = PILLAR_META[pillarId] || {
      code: pillarId.slice(0, 2),
      titleFa: pillarId,
      descFa: pillarId,
      accent: "#38BDF8",
    };

    const entries = fs
      .readdirSync(pillarPath, { withFileTypes: true })
      .filter((e) => e.name !== ".DS_Store" && e.name !== "Thumbs.db")
      .sort((a, b) => byCodeUnit(a.name, b.name));

    const directFiles = entries.filter((e) => e.isFile()).map((e) => path.join(pillarPath, e.name));
    const subDirs = entries.filter((e) => e.isDirectory());

    const subcategories = [];
    let pillarFilesCount = 0;
    let pillarBytesCount = 0;

    if (directFiles.length > 0) {
      const sorted = directFiles.sort((a, b) => byCodeUnit(path.basename(a), path.basename(b)));
      const files = sorted.map((full) => {
        const rel = path.basename(full);
        const bytes = fs.statSync(full).size;
        const title = extractFileTitle(full, rel, "root");
        pillarBytesCount += bytes;
        return [rel, bytes, title];
      });
      pillarFilesCount += files.length;
      subcategories.push({
        id: "root",
        titleFa: SUBCAT_TITLE_FA[pillarId]?.root || "مستندات و منابع اصلی",
        packCount: files.length,
        totalFiles: files.length,
        files,
      });
    }

    for (const sub of subDirs) {
      const subPath = path.join(pillarPath, sub.name);
      const subEntries = fs
        .readdirSync(subPath, { withFileTypes: true })
        .filter((e) => e.name !== ".DS_Store" && e.name !== "Thumbs.db");
      const allSubFiles = walkRegularFiles(subPath)
        .map((full) => ({
          full,
          rel: path.relative(subPath, full).split(path.sep).join("/"),
        }))
        .sort((a, b) => byCodeUnit(a.rel, b.rel));

      if (allSubFiles.length === 0) continue;

      const files = allSubFiles.map(({ full, rel }) => {
        const bytes = fs.statSync(full).size;
        const title = extractFileTitle(full, rel, sub.name);
        pillarBytesCount += bytes;
        return [rel, bytes, title];
      });
      pillarFilesCount += files.length;

      subcategories.push({
        id: sub.name,
        titleFa: SUBCAT_TITLE_FA[pillarId]?.[sub.name] || humanizeSlug(sub.name),
        packCount: subEntries.length,
        totalFiles: files.length,
        files,
      });
    }

    grandTotalFiles += pillarFilesCount;
    pillars.push({
      id: pillarId,
      code: meta.code,
      titleFa: meta.titleFa,
      descFa: meta.descFa,
      accent: meta.accent,
      totalFiles: pillarFilesCount,
      totalBytes: pillarBytesCount,
      subcategories,
    });
  }

  const outTs = `/**
 * Auto-generated Complete Design-Lab Vault Manifest
 * Total Files: ${grandTotalFiles} across ${pillars.length} Pillars
 * Generated by scripts/index-design-lab.mjs
 */

export interface DesignLabSubcategory {
  id: string;
  titleFa: string;
  packCount: number;
  totalFiles: number;
  /** [relativePathInsideSubcategoryOrRoot, sizeBytes, readableTitle?] */
  files: [string, number, string?][];
}

export interface DesignLabPillar {
  id: string;
  code: string;
  titleFa: string;
  descFa: string;
  accent: string;
  totalFiles: number;
  totalBytes: number;
  subcategories: DesignLabSubcategory[];
}

export const DESIGN_LAB_TOTAL_FILES = ${grandTotalFiles};

export const DESIGN_LAB_PILLARS: DesignLabPillar[] = ${JSON.stringify(pillars, null, 2)};
`;

  const outPath = path.join(ROOT, "src", "data", "designLabManifest.ts");
  fs.writeFileSync(outPath, outTs, "utf8");
  return { pillars, grandTotalFiles, outPath, outTs };
}

function cleanMarkdownSummary(raw) {
  const { fm, body } = parseFrontmatter(raw);
  if (fm.description && fm.description.trim().length > 15) {
    return cleanTitleText(fm.description.trim(), 190);
  }
  const paragraphs = body
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(
      (l) =>
        l &&
        !l.startsWith("#") &&
        !l.startsWith("---") &&
        !l.startsWith("```") &&
        !l.startsWith(">") &&
        !l.startsWith("|") &&
        !/^(name|description|license|allowed-tools|metadata|version|title)\s*:/i.test(l) &&
        l.length > 24
    );
  const picked = paragraphs.slice(0, 2).join(" ");
  return cleanTitleText(picked, 190) || "استاندارد و مهارت تخصصی مهندسی رابط کاربری و موشن";
}

function cleanMarkdownExcerpt(raw) {
  const { fm, body } = parseFrontmatter(raw);
  const trimmedBody = body.trim();
  if (fm.description) {
    return `${fm.description.trim()}\n\n${trimmedBody}`.slice(0, 320);
  }
  return trimmedBody.slice(0, 320);
}

function syncNewSkillsToVaultAndRebuildManifest() {
  const r3VaultMap = [
    {
      src: path.join(
        DESIGN_LAB_DIR,
        "01-WEB-DESIGN-AND-UI-SKILLS",
        "persian-rtl-and-bidi-rules",
        "SKILL.md"
      ),
      id: "06-persian-writing-and-rtl/persian-rtl-and-bidi-rules",
      categoryFolder: "06-persian-writing-and-rtl",
      slug: "persian-rtl-and-bidi-rules",
    },
    {
      src: path.join(
        DESIGN_LAB_DIR,
        "01-WEB-DESIGN-AND-UI-SKILLS",
        "wcag-apg-accessibility-rules",
        "SKILL.md"
      ),
      id: "04-ui-systems-and-shadcn/wcag-apg-accessibility-rules",
      categoryFolder: "04-ui-systems-and-shadcn",
      slug: "wcag-apg-accessibility-rules",
    },
    {
      src: path.join(
        DESIGN_LAB_DIR,
        "01-WEB-DESIGN-AND-UI-SKILLS",
        "ui-craft-and-interface-design",
        "SKILL.md"
      ),
      id: "03-art-direction-and-taste/ui-craft-and-interface-design",
      categoryFolder: "03-art-direction-and-taste",
      slug: "ui-craft-and-interface-design",
    },
  ];

  fs.mkdirSync(VAULT_SKILLS_DIR, { recursive: true });
  for (const item of r3VaultMap) {
    if (fs.existsSync(item.src)) {
      const destName = `${item.id.replace(/\//g, "__")}.md`;
      fs.copyFileSync(item.src, path.join(VAULT_SKILLS_DIR, destName));
    }
  }

  const skillMdFiles = fs
    .readdirSync(VAULT_SKILLS_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort(byCodeUnit);

  const skills = skillMdFiles.map((fileName) => {
    const full = path.join(VAULT_SKILLS_DIR, fileName);
    const raw = fs.readFileSync(full, "utf8");
    const id = fileName.replace(/\.md$/, "").replace(/__/g, "/");
    const parts = id.split("/");
    const categoryFolder = parts[0] || "general";
    const slug = parts.slice(1).join("/") || parts[0];

    const { fm, body } = parseFrontmatter(raw);
    const heading =
      body
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => l.startsWith("# "))
        ?.replace(/^#+\s*/, "") || "";

    const rawTitle = fm.title || heading || humanizeSlug(slug);
    const title = cleanTitleText(rawTitle, 85);
    const summary = cleanMarkdownSummary(raw);
    const excerpt = cleanMarkdownExcerpt(raw);

    return {
      id,
      slug,
      categoryFolder,
      title,
      summary,
      path: `design-lab/vault/skills/${fileName}`,
      excerpt,
    };
  });

  // Read existing brands directly from public/vault/brands/*.md to preserve cleanly
  const brandFiles = fs.existsSync(VAULT_BRANDS_DIR)
    ? fs
        .readdirSync(VAULT_BRANDS_DIR)
        .filter((f) => f.endsWith(".md"))
        .sort(byCodeUnit)
    : [];

  const brands = brandFiles.map((fileName) => {
    const full = path.join(VAULT_BRANDS_DIR, fileName);
    const raw = fs.readFileSync(full, "utf8");
    const brandSlug = fileName.replace(/\.md$/i, "");
    const hexMatches = Array.from(new Set(raw.match(/#[0-9A-Fa-f]{6}\b/g) || [])).slice(0, 6);
    const { fm, body } = parseFrontmatter(raw);
    const bodyHeading =
      body
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => l.startsWith("# ") && !/examples\s*\(illustrative\)|^#\s*[─-]{3,}/i.test(l))
        ?.replace(/^#+\s*/, "") || "";
    const fmName = (fm.name || "")
      .replace(/-(?:Inspired-)?design-analysis$/i, " Design System")
      .replace(/\s+Analysis$/i, " Design System")
      .replace(/\s+Inspired$/i, " Design System")
      .replace(/-/g, " ")
      .trim();
    const rawTitle = fm.title || bodyHeading || fmName || humanizeSlug(brandSlug);
    const excerpt = cleanMarkdownExcerpt(raw) || cleanMarkdownSummary(raw);
    return {
      id: brandSlug,
      name: brandSlug,
      title: cleanTitleText(rawTitle, 80),
      colors: hexMatches.length ? hexMatches : ["#09090B", "#6366F1", "#06B6D4", "#FAFAFA"],
      path: `public/vault/brands/${fileName}`,
      excerpt,
    };
  });

  const skillsTs = `/**
 * AUTO-GENERATED by scripts/index-design-lab.mjs — do not edit by hand.
 * ${skills.length} SKILL.md + ${brands.length} brand DESIGN.md
 */
export interface SkillManifestItem {
  id: string;
  slug: string;
  categoryFolder: string;
  title: string;
  summary: string;
  path: string;
  excerpt: string;
}

export interface BrandDesignManifestItem {
  id: string;
  name: string;
  title: string;
  colors: string[];
  path: string;
  excerpt: string;
}

export const ALL_SKILLS_MANIFEST: SkillManifestItem[] = ${JSON.stringify(skills, null, 2)};

export const ALL_BRAND_DESIGNS_MANIFEST: BrandDesignManifestItem[] = ${JSON.stringify(brands, null, 2)};
`;

  const skillsOutPath = path.join(ROOT, "src", "data", "skillsManifest.ts");
  fs.writeFileSync(skillsOutPath, skillsTs, "utf8");
  return { skillsCount: skills.length, brandsCount: brands.length, skillsOutPath, skillsTs };
}

function verifyPublicUrls(pillars) {
  if (!fs.existsSync(PUBLIC_DESIGN_LAB_DIR)) {
    throw new Error(
      `public/design-lab missing (${PUBLIC_DESIGN_LAB_DIR}) — run scripts/sync-design-lab.mjs first.`
    );
  }
  const broken = [];
  let checked = 0;
  for (const p of pillars) {
    for (const sc of p.subcategories) {
      for (const [relPath] of sc.files) {
        checked++;
        const segs = [
          p.id,
          ...(sc.id === "root" ? [] : [sc.id]),
          ...relPath.split("/").filter(Boolean),
        ];
        const diskPath = path.join(PUBLIC_DESIGN_LAB_DIR, ...segs);
        if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) {
          broken.push({ url: `/design-lab/${segs.map(encodeURIComponent).join("/")}`, diskPath });
        }
      }
    }
  }
  return { checked, broken };
}

const SEARCH_INDEX_STOP = new Set([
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
  "const",
  "return",
  "export",
  "import",
  "function",
  "true",
  "false",
  "null",
  "undefined",
  "class",
  "interface",
  "type",
  "string",
  "number",
  "boolean",
]);

function extractSemanticEntry(fullPath, relPath, title) {
  const fallbackSub = humanizeSlug(path.dirname(relPath) === "." ? relPath : path.dirname(relPath));
  let raw = "";
  try {
    const fd = fs.openSync(fullPath, "r");
    const buf = Buffer.alloc(14000);
    const bytesRead = fs.readSync(fd, buf, 0, 14000, 0);
    fs.closeSync(fd);
    raw = buf.toString("utf8", 0, bytesRead);
  } catch {
    return { kw: cleanTitleText(`${title} ${relPath}`, 200), desc: fallbackSub };
  }

  const { fm, body } = parseFrontmatter(raw);
  const headings = [];
  let desc = "";

  for (const line of body.split(/\r?\n/).slice(0, 80)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^#{1,3}\s+/.test(trimmed)) {
      headings.push(trimmed.replace(/^#+\s*/, ""));
    } else if (
      !desc &&
      trimmed.length > 18 &&
      !/^[-*`>|]|^(import|export|const|let|var|\/\/|\/\*)/.test(trimmed)
    ) {
      desc = cleanTitleText(trimmed, 88);
    }
  }

  if (!desc && fm.description) {
    desc = cleanTitleText(fm.description, 88);
  }

  const combined = `${title} ${fm.title || ""} ${fm.description || ""} ${fm.tags || ""} ${headings.join(" ")} ${body.slice(0, 4500)}`;
  const freq = new Map();
  for (const tok of combined.toLowerCase().split(/[^\p{L}\p{N}_-]+/u)) {
    if (tok.length < 3 || tok.length > 28 || SEARCH_INDEX_STOP.has(tok) || /^\d+$/.test(tok))
      continue;
    freq.set(tok, (freq.get(tok) || 0) + 1);
  }
  const topTokens = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 28)
    .map(([t]) => t);

  return {
    kw: topTokens.join(" "),
    ...(desc ? { desc } : {}),
  };
}

function writeSemanticSearchIndex(pillars) {
  const index = {};
  for (const p of pillars) {
    for (const sc of p.subcategories) {
      for (const [relPath, , providedTitle] of sc.files) {
        const segs = [
          p.id,
          ...(sc.id === "root" ? [] : [sc.id]),
          ...relPath.split("/").filter(Boolean),
        ];
        const url = `/design-lab/${segs.map(encodeURIComponent).join("/")}`;
        const diskPath = path.join(DESIGN_LAB_DIR, ...segs);
        index[url] = extractSemanticEntry(diskPath, relPath, providedTitle || relPath);
      }
    }
  }
  const outFile = path.join(ROOT, "public", "vault", "semantic-index.json");
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(index), "utf8");
  return { count: Object.keys(index).length, outFile };
}

const { pillars, grandTotalFiles, outPath, outTs } = buildDesignLabManifest();
const semantic = writeSemanticSearchIndex(pillars);
const { skillsCount, brandsCount, skillsOutPath, skillsTs } =
  syncNewSkillsToVaultAndRebuildManifest();
const { checked, broken } = verifyPublicUrls(pillars);

const dlBrotli = zlib.brotliCompressSync(Buffer.from(outTs, "utf8")).length;
const skBrotli = zlib.brotliCompressSync(Buffer.from(skillsTs, "utf8")).length;

console.log(`[semantic-index] ${semantic.count} files -> ${path.relative(ROOT, semantic.outFile)}`);
console.log(
  `[index-design-lab] ${grandTotalFiles} files indexed across ${pillars.length} pillars -> ${path.relative(ROOT, outPath)}`
);
console.log(
  `[index-skills] ${skillsCount} skills + ${brandsCount} brands -> ${path.relative(ROOT, skillsOutPath)}`
);
console.log(`[verify-urls] checked=${checked} broken=${broken.length}`);
console.log(
  `[brotli] designLabManifest.ts=${(dlBrotli / 1024).toFixed(2)} kB (cap 260 kB) | skillsManifest.ts=${(skBrotli / 1024).toFixed(2)} kB (cap 210 kB)`
);

if (broken.length > 0) {
  console.error("Broken URLs detected:", broken.slice(0, 10));
  process.exit(1);
}
