import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Layers,
  Maximize2,
  Minimize2,
  Palette,
  RotateCcw,
  Search,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import {
  ALL_BRAND_DESIGNS_MANIFEST,
  ALL_SKILLS_MANIFEST,
  type BrandDesignManifestItem,
  type SkillManifestItem,
} from "../data/skillsManifest";
import { DESIGN_LAB_PILLARS, DESIGN_LAB_TOTAL_FILES } from "../data/designLabManifest";
import { publicUrl } from "../lib/base";
import { designLabFileUrl, normalizeDesignLabUrl } from "../lib/designLabPath";
import { saveKit, saveText } from "../lib/download";
import { faCount, faNum } from "../lib/format";
import { ACCENTS, useAppSettings, useDebounced, usePersisted } from "../lib/store";
import {
  buildExpandedQuery,
  scoreSemanticCandidate,
  type SemanticIndexMap,
} from "../lib/smartSearch";
import { soundEngine } from "../engines/soundEngine";
import { DownloadButton } from "../ui/DownloadButton";
import { Markdown } from "../ui/Markdown";
import { Badge, CodeBlock, CopyButton, Panel, SearchField, Spinner, cn } from "../ui/kit";

/* -------------------------------------------------------------------- fetch */

const textFetchCache = new Map<string, Promise<string>>();

function loadText(input: string): Promise<string> {
  const url = publicUrl(input);
  const hit = textFetchCache.get(url);
  if (hit) return hit;
  const p = fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return r.text();
    })
    .catch((err) => {
      textFetchCache.delete(url);
      throw err;
    });
  textFetchCache.set(url, p);
  return p;
}

function skillDocUrl(id: string) {
  return `/vault/skills/${id.replace(/\//g, "__")}.md`;
}

/* -------------------------------------------------------------------- types */

type VaultMode = "vault4000" | "skills179" | "brands84";
type TaskMode = "new-component" | "refactor-fix" | "design-audit" | "rtl-120hz";
type TargetStack = "react-tailwind" | "nextjs" | "vanilla" | "ae-jsx";
type ReaderTheme = "dark" | "lapis" | "paper";

interface SkillBuilderSettings {
  taskMode: TaskMode;
  targetStack: TargetStack;
  projectContext: string;
  injectRtlA11y: boolean;
  injectOklchOled: boolean;
  injectSpring: boolean;
  injectPersianNumJalali: boolean;
  readerSize: number;
  readerTheme: ReaderTheme;
}

const DEFAULT_SETTINGS: SkillBuilderSettings = {
  taskMode: "new-component",
  targetStack: "react-tailwind",
  projectContext: "",
  injectRtlA11y: true,
  injectOklchOled: true,
  injectSpring: true,
  injectPersianNumJalali: true,
  readerSize: 14,
  readerTheme: "dark",
};

interface VaultFileRow {
  pillarId: string;
  pillarCode: string;
  pillarTitleFa: string;
  pillarAccent: string;
  subcatId: string;
  subcatTitleFa: string;
  relPath: string;
  fileName: string;
  parentAndFile: string;
  title: string;
  ext: string;
  bytes: number;
  fullUrl: string;
}

const TASK_MODES: { id: TaskMode; label: string; directive: string }[] = [
  {
    id: "new-component",
    label: "ساخت کامپوننت/صفحه جدید",
    directive:
      "معماری و پیاده‌سازی یک کامپوننت یا صفحهٔ کاملاً جدید، ماژولار، تایپ‌شده و آمادهٔ پروداکشن را با الهام مستقیم از قوانین این سند انجام بده.",
  },
  {
    id: "refactor-fix",
    label: "بازبینی و رفع باگ کد موجود",
    directive:
      "کد فعلی را خط‌به‌خط ممیزی کن، باگ‌های رندر، نشت حافظه، شکستگی RTL و گلوگاه‌های پرفورمنس را شناسایی کن و نسخهٔ اصلاح‌شده را تحویل بده.",
  },
  {
    id: "design-audit",
    label: "ممیزی طراحی و رنگ",
    directive:
      "سلسله‌مراتب بصری، کنتراست WCAG 2.2، توازن ۶۰-۳۰-۱۰، سطوح OLED و کیفیت تایپوگرافی را بر اساس اصول این سند بررسی و اصلاح کن.",
  },
  {
    id: "rtl-120hz",
    label: "تبدیل به استاندارد RTL-120Hz",
    directive:
      "تمامی کلاس‌های فیزیکی را به Logical Properties تبدیل کن، رشته‌های LTR را با <bdi> ایزوله کن و انیمیشن‌ها را به GPU Transform بدون افت فریم ۱۲۰Hz ارتقا بده.",
  },
];

const TARGET_STACKS: { id: TargetStack; label: string; spec: string }[] = [
  {
    id: "react-tailwind",
    label: "React 19 + Tailwind v4 + Motion",
    spec: "React 19 Functional Components + TypeScript Strict + Tailwind CSS v4 (Logical Classes) + Framer Motion (Spring & useReducedMotion)",
  },
  {
    id: "nextjs",
    label: "Next.js App Router",
    spec: "Next.js App Router (RSC / 'use client' boundaries) + TypeScript Strict + Tailwind CSS v4 + next/font/local",
  },
  {
    id: "vanilla",
    label: "HTML / CSS بومی",
    spec: "Semantic HTML5 (dir='rtl') + Modern CSS (OKLCH, Logical Properties, Scroll-Snap, @layer) + Zero-Dependency Vanilla TypeScript",
  },
  {
    id: "ae-jsx",
    label: "After Effects JSX",
    spec: "Adobe After Effects ExtendScript (ES3/JSX) + JavaScript Expressions (60/120fps Spring & Overshoot Math) + RTL Text Layer Safety",
  },
];

const SKILL_CATEGORY_LABELS: Record<string, string> = {
  "01-motion-and-awwwards": "موشن و Awwwards",
  "02-3d-webgl-and-shaders": "سه‌بعدی و شیدر",
  "03-art-direction-and-taste": "کارگردانی هنری",
  "04-ui-systems-and-shadcn": "سیستم UI و APG",
  "06-persian-writing-and-rtl": "فارسی و RTL",
};

const CAROUSEL_WINDOW = 72;

/* -------------------------------------------------- smart section extractor */

interface ExtractedContext {
  text: string;
  sectionsIncluded: number;
  totalSections: number;
  codeBlocksIncluded: number;
  truncated: boolean;
  frontmatterLines: string[];
}

interface MdSection {
  index: number;
  level: number;
  heading: string;
  priority: number;
  blocks: { kind: "prose" | "fence"; text: string; fenceMarker?: string }[];
}

const HIGH_PRIORITY_RE =
  /rule|principle|core|constraint|invariant|guideline|standard|architecture|pattern|contract|checklist|anti-pattern|best practice|rtl|bidi|persian|accessibility|a11y|wcag|palette|color|token|typography|font|spring|physics|shader|uniform|audio|usage|quick start|example|قانون|قوانین|اصول|الزام|معماری|الگو|پالت|رنگ|تایپوگرافی|فونت|موشن|فیزیک|دسترس/i;
const LOW_PRIORITY_RE =
  /appendix|changelog|history|license|credits|acknowledg|contribut|faq|further reading|references|citations|bibliography|منابع|پیوست|تغییرات|مجوز/i;
const OVERVIEW_RE = /overview|summary|intro|what is|when to use|هدف|خلاصه|معرفی/i;

function scoreHeading(heading: string, level: number, idx: number): number {
  if (LOW_PRIORITY_RE.test(heading)) return 20;
  if (HIGH_PRIORITY_RE.test(heading)) return 96 - Math.min(level, 4);
  if (level === 1 || idx === 0 || OVERVIEW_RE.test(heading)) return 86;
  return 62 - Math.min(level, 4);
}

function trimWordsCleanly(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  if (maxLen <= 16) return "";
  const slice = text.slice(0, maxLen);
  const paraBreak = slice.lastIndexOf("\n\n");
  if (paraBreak > maxLen * 0.45) return `${slice.slice(0, paraBreak).trimEnd()} …`;
  const lineBreak = slice.lastIndexOf("\n");
  if (lineBreak > maxLen * 0.5) return `${slice.slice(0, lineBreak).trimEnd()} …`;
  const spaceBreak = slice.lastIndexOf(" ");
  if (spaceBreak > maxLen * 0.45) return `${slice.slice(0, spaceBreak).trimEnd()} …`;
  return slice.trimEnd();
}

function trimFenceCleanly(fenceBlock: string, maxLen: number, marker = "```"): string {
  if (fenceBlock.length <= maxLen) return fenceBlock;
  const lines = fenceBlock.split("\n");
  if (lines.length < 3) return "";
  const openLine = lines[0];
  const closeSuffix = `\n// ... (خلاصه‌شده در مرز خط)\n${marker}`;
  const budget = maxLen - openLine.length - closeSuffix.length - 1;
  if (budget < 80) return "";
  const kept: string[] = [openLine];
  let used = 0;
  for (let i = 1; i < lines.length - 1; i++) {
    const line = lines[i];
    if (used + line.length + 1 > budget) break;
    kept.push(line);
    used += line.length + 1;
  }
  if (kept.length <= 1) return "";
  return `${kept.join("\n")}${closeSuffix}`;
}

function parseFrontmatter(raw: string): { summaryLines: string[]; body: string } {
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  if (!fmMatch) return { summaryLines: [], body: raw };
  const fmText = fmMatch[1];
  const body = raw.slice(fmMatch[0].length);
  const wantedKeys = new Set([
    "name",
    "title",
    "description",
    "category",
    "globs",
    "tags",
    "license",
  ]);
  const summaryLines: string[] = [];
  for (const line of fmText.split(/\r?\n/)) {
    const m = /^([a-zA-Z0-9_-]+)\s*:\s*(.+)$/.exec(line.trim());
    if (!m) continue;
    const key = m[1].toLowerCase();
    if (!wantedKeys.has(key)) continue;
    const val = m[2].replace(/^['"]|['"]$/g, "").trim();
    if (val && val !== "|" && val !== ">") {
      summaryLines.push(`${key}: ${val}`);
    }
  }
  return { summaryLines, body };
}

function parseMarkdownSections(body: string): MdSection[] {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const sections: MdSection[] = [];
  let current: MdSection = { index: 0, level: 0, heading: "", priority: 86, blocks: [] };
  let proseBuf: string[] = [];
  let inFence: { marker: string; char: string; lines: string[] } | null = null;

  const flushProse = () => {
    const txt = proseBuf.join("\n").trim();
    if (txt) current.blocks.push({ kind: "prose", text: txt });
    proseBuf = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (inFence) {
      inFence.lines.push(line);
      const closeRx = new RegExp(`^${inFence.char}{${inFence.marker.length},}\\s*$`);
      if (closeRx.test(trimmed)) {
        current.blocks.push({
          kind: "fence",
          text: inFence.lines.join("\n"),
          fenceMarker: inFence.marker,
        });
        inFence = null;
      }
      continue;
    }

    const fenceOpen = /^(`{3,}|~{3,})(.*)$/.exec(trimmed);
    if (fenceOpen) {
      flushProse();
      inFence = {
        marker: fenceOpen[1],
        char: fenceOpen[1][0],
        lines: [line],
      };
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushProse();
      if (current.heading || current.blocks.length > 0) {
        sections.push(current);
      }
      const nextIndex = sections.length;
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].trim();
      current = {
        index: nextIndex,
        level,
        heading: `${"#".repeat(level)} ${headingText}`,
        priority: scoreHeading(headingText, level, nextIndex),
        blocks: [],
      };
      continue;
    }

    if (!trimmed) {
      flushProse();
    } else {
      proseBuf.push(line);
    }
  }

  if (inFence) {
    inFence.lines.push(inFence.marker);
    current.blocks.push({
      kind: "fence",
      text: inFence.lines.join("\n"),
      fenceMarker: inFence.marker,
    });
  }
  flushProse();
  if (current.heading || current.blocks.length > 0) {
    sections.push(current);
  }
  return sections;
}

function extractSmartSkillContext(
  raw: string,
  options: { isMarkdown: boolean; ext: string; maxBudgetChars?: number }
): ExtractedContext {
  const maxBudget = options.maxBudgetChars ?? 4200;
  if (!raw.trim()) {
    return {
      text: "",
      sectionsIncluded: 0,
      totalSections: 0,
      codeBlocksIncluded: 0,
      truncated: false,
      frontmatterLines: [],
    };
  }

  const { summaryLines, body } = parseFrontmatter(raw);
  const trimmedBody = body.trim();
  const hasMdHeadings = options.isMarkdown || /^#{1,4}\s+/m.test(trimmedBody);

  if (!hasMdHeadings) {
    const lang = options.ext || "tsx";
    const lines = raw.replace(/\r\n/g, "\n").split("\n");
    const keptLines: string[] = [];
    let used = 0;
    let truncated = false;
    for (const line of lines) {
      if (used + line.length + 1 > maxBudget - 80) {
        truncated = true;
        break;
      }
      keptLines.push(line);
      used += line.length + 1;
    }
    const bodyOut = keptLines.join("\n").trimEnd();
    const fence = bodyOut.includes("```") ? "````" : "```";
    const text = `${fence}${lang}\n${bodyOut}${truncated ? "\n// ... (خلاصه‌شده در مرز خط)" : ""}\n${fence}`;
    return {
      text,
      sectionsIncluded: 1,
      totalSections: 1,
      codeBlocksIncluded: 1,
      truncated,
      frontmatterLines: summaryLines,
    };
  }

  const sections = parseMarkdownSections(trimmedBody);
  if (sections.length === 0) {
    const clean = trimWordsCleanly(trimmedBody, maxBudget);
    return {
      text: clean,
      sectionsIncluded: 1,
      totalSections: 1,
      codeBlocksIncluded: 0,
      truncated: trimmedBody.length > maxBudget,
      frontmatterLines: summaryLines,
    };
  }

  const renderedSections = sections.map((sec) => {
    const parts = [sec.heading, ...sec.blocks.map((b) => b.text)].filter(Boolean);
    return { sec, fullText: parts.join("\n\n") };
  });

  const ranked = [...renderedSections].sort(
    (a, b) => b.sec.priority - a.sec.priority || a.sec.index - b.sec.index
  );

  const selectedIndices = new Set<number>();
  let usedChars = summaryLines.length ? summaryLines.join("\n").length + 32 : 0;

  for (const item of ranked) {
    if (selectedIndices.size === 0) {
      selectedIndices.add(item.sec.index);
      usedChars += item.fullText.length + 2;
      continue;
    }
    if (usedChars + item.fullText.length + 2 <= maxBudget) {
      selectedIndices.add(item.sec.index);
      usedChars += item.fullText.length + 2;
    }
  }

  const orderedSelected = renderedSections.filter((r) => selectedIndices.has(r.sec.index));
  const outParts: string[] = [];
  let remaining = maxBudget - (summaryLines.length ? summaryLines.join("\n").length + 32 : 0);
  let codeBlocksIncluded = 0;
  let sectionsIncluded = 0;
  let truncated = orderedSelected.length < sections.length;

  for (const { sec } of orderedSelected) {
    const secParts: string[] = [];
    if (sec.heading) {
      if (remaining < sec.heading.length + 40 && outParts.length > 0) {
        truncated = true;
        break;
      }
      secParts.push(sec.heading);
      remaining -= sec.heading.length + 2;
    }

    let secTruncated = false;
    let addedBlocks = 0;
    for (const block of sec.blocks) {
      if (block.text.length + 2 <= remaining) {
        secParts.push(block.text);
        remaining -= block.text.length + 2;
        addedBlocks++;
        if (block.kind === "fence") codeBlocksIncluded++;
      } else if (block.kind === "fence") {
        const closed = trimFenceCleanly(block.text, remaining, block.fenceMarker);
        if (closed) {
          secParts.push(closed);
          remaining -= closed.length + 2;
          addedBlocks++;
          codeBlocksIncluded++;
        }
        secTruncated = true;
        truncated = true;
        break;
      } else {
        const cleanProse = trimWordsCleanly(block.text, remaining);
        if (cleanProse) {
          secParts.push(cleanProse);
          remaining -= cleanProse.length + 2;
          addedBlocks++;
        }
        secTruncated = true;
        truncated = true;
        break;
      }
    }

    if (sec.blocks.length === 0 || addedBlocks > 0) {
      outParts.push(secParts.join("\n\n"));
      sectionsIncluded++;
    }
    if (secTruncated || remaining <= 80) break;
  }

  let finalText = outParts.join("\n\n");
  if (truncated) {
    finalText +=
      "\n\n> [بخش‌های فرعی/ضمیمه بر اساس مرز پاراگراف و بلوک کد خلاصه شدند؛ متن کامل در مودال مطالعه در دسترس است.]";
  }

  return {
    text: finalText,
    sectionsIncluded,
    totalSections: sections.length,
    codeBlocksIncluded,
    truncated,
    frontmatterLines: summaryLines,
  };
}

/* ------------------------------------------------------------- helper utils */

function cleanVaultTitle(relPath: string, providedTitle?: string): string {
  if (providedTitle && providedTitle.trim()) return providedTitle.trim();
  const parts = relPath.split("/").filter(Boolean);
  const file = parts[parts.length - 1] ?? relPath;
  const parent = parts.length > 1 ? parts[parts.length - 2] : "";
  if (/^(skill|readme|index)\.(md|mdx|tsx|ts|js|jsx)$/i.test(file) && parent) {
    return `${parent.replace(/[-_]/g, " ")} · ${file}`;
  }
  return file.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ");
}

function cleanBrandTitle(b: BrandDesignManifestItem): string {
  const raw = b.title?.trim() ?? "";
  if (raw && !/───|TOFILL|illustrative|auto-derived/i.test(raw)) {
    return raw;
  }
  const base = (b.name || b.id).trim();
  return base.toUpperCase();
}

function cleanBrandExcerpt(raw: string): string {
  const normalized = raw.replace(/\r\n/g, "\n").trim();
  if (!normalized.startsWith("---")) return normalized;
  const descMatch = /^description\s*:\s*(.+)$/im.exec(normalized);
  if (descMatch && descMatch[1].trim()) {
    return descMatch[1].replace(/^['"]|['"]$/g, "").trim();
  }
  const stripped = normalized
    .replace(/^---\n[\s\S]*?(?:\n---\n?|$)/, "")
    .replace(/^#+\s*/gm, "")
    .trim();
  return (
    stripped ||
    normalized
      .replace(/^---\n/, "")
      .replace(/\n/g, " ")
      .trim()
  );
}

function compactParentAndFile(relPath: string): string {
  const parts = relPath.split("/").filter(Boolean);
  if (parts.length <= 2) return relPath;
  return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
}

/* ----------------------------------------------------------- dialog a11y */

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useDialogFocus(
  open: boolean,
  dialogRef: React.RefObject<HTMLElement | null>,
  onClose: () => void,
  fallbackTriggerRef?: React.RefObject<HTMLElement | null>
) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      wasOpenRef.current = true;
      triggerRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : (fallbackTriggerRef?.current ?? null);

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
      const target = triggerRef.current ?? fallbackTriggerRef?.current ?? null;
      triggerRef.current = null;
      if (target && target.isConnected) {
        requestAnimationFrame(() => target.focus());
      }
    }
    return undefined;
  }, [open, dialogRef, onClose, fallbackTriggerRef]);
}

/* ----------------------------------------------------------- bespoke SVG */

/** Animated 40×40 Knowledge Prism & Skill Vault emblem. */
const SkillVaultLogo: React.FC<{ active?: boolean }> = ({ active = false }) => {
  const reduced = useReducedMotion();
  return (
    <span
      aria-hidden="true"
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/35 bg-gradient-to-b from-violet-400/18 via-indigo-500/8 to-transparent shadow-[0_0_24px_-8px_rgba(157,139,191,0.85)]"
    >
      <svg viewBox="0 0 36 36" fill="none" className="h-6 w-6 overflow-visible">
        <motion.path
          d="M18 4L30 12.5L26 28.5H10L6 12.5L18 4Z"
          stroke="#9D8BBF"
          strokeWidth="1.65"
          strokeLinejoin="round"
          animate={
            reduced ? undefined : active ? { scale: 1.07, rotate: 4 } : { scale: 1, rotate: 0 }
          }
          style={{ originX: "18px", originY: "17px" }}
          transition={{ type: "spring", stiffness: 320, damping: 22 }}
        />
        <motion.path
          d="M18 4V28.5M6 12.5L18 17.5L30 12.5"
          stroke="#C9A45C"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={reduced ? undefined : active ? { opacity: 1 } : { opacity: 0.78 }}
        />
        <motion.circle
          cx="18"
          cy="17.5"
          r="2.2"
          fill="#D4AF63"
          animate={reduced ? undefined : active ? { scale: [1, 1.35, 1] } : { scale: 1 }}
          transition={{ duration: 0.55 }}
        />
      </svg>
    </span>
  );
};

/* ------------------------------------------------------------------- studio */

export const SkillsStudio: React.FC = () => {
  const [tab, setTab] = useState<VaultMode>("vault4000");
  const [pick, setPick] = usePersisted<{
    pillarId?: string;
    vaultUrl: string;
    skill: string;
    brand: string;
  }>("studio-skills-pick-v2", {
    pillarId: "all",
    vaultUrl: designLabFileUrl("00-INDEX-AND-BLUEPRINTS", "root", "01-MASTER-VAULT-INDEX.md"),
    skill: ALL_SKILLS_MANIFEST[0]?.id ?? "",
    brand: ALL_BRAND_DESIGNS_MANIFEST[0]?.id ?? "",
  });

  const selectedPillarId = pick.pillarId ?? "all";
  const setSelectedPillarId = useCallback(
    (pillarId: string) => setPick((prev) => ({ ...prev, pillarId })),
    [setPick]
  );

  const [selectedSubcatId, setSelectedSubcatId] = useState<string>("all");
  const [selectedSkillCat, setSelectedSkillCat] = useState<string>("all");
  const [q, setQ] = useState("");
  const [batchStart, setBatchStart] = useState(0);

  const [rawSettings, setSettings, resetSettings] = usePersisted<SkillBuilderSettings>(
    "studio-skills-v3",
    DEFAULT_SETTINGS
  );
  const { update } = useAppSettings();
  const s = useMemo(() => ({ ...DEFAULT_SETTINGS, ...rawSettings }), [rawSettings]);

  const [fileContent, setFileContent] = useState<string>("");
  const [semanticIndex, setSemanticIndex] = useState<SemanticIndexMap | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [headerHover, setHeaderHover] = useState(false);

  const [readerOpen, setReaderOpen] = useState(false);
  const [modalQ, setModalQ] = useState("");
  const [modalMatchesOnly, setModalMatchesOnly] = useState(false);
  const [previewView, setPreviewView] = useState<"readable" | "raw">("readable");

  const [focusMode, setFocusMode] = useState(false);
  const [splitPct, setSplitPct] = useState(60);
  const [draggingSplit, setDraggingSplit] = useState(false);
  const [mobileTab, setMobileTab] = useState<"stage" | "settings" | "list">("stage");

  const backgroundRef = useRef<HTMLDivElement | null>(null);
  const readerDialogRef = useRef<HTMLElement | null>(null);
  const readerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const workspaceGridRef = useRef<HTMLDivElement | null>(null);

  const reduced = useReducedMotion();
  const debouncedQ = useDebounced(q, 110);

  // Lazy-load full 4,054-file semantic keyword index once for Google-grade search
  useEffect(() => {
    let alive = true;
    fetch(publicUrl("/vault/semantic-index.json"))
      .then((r) => (r.ok ? r.json() : null))
      .then((data: SemanticIndexMap | null) => {
        if (alive && data) setSemanticIndex(data);
      })
      .catch(() => {
        /* fallback gracefully to manifest fields if unavailable */
      });
    return () => {
      alive = false;
    };
  }, []);

  const closeReader = useCallback(() => setReaderOpen(false), []);
  useDialogFocus(readerOpen, readerDialogRef, closeReader, readerTriggerRef);

  useEffect(() => {
    const bg = backgroundRef.current;
    if (!bg || !("inert" in bg)) return;
    bg.inert = readerOpen;
    return () => {
      bg.inert = false;
    };
  }, [readerOpen]);

  useEffect(() => {
    if (!readerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [readerOpen]);

  // Focus mode keyboard shortcut ('f' toggles, 'Escape' restores)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (readerOpen) return;
      const el = e.target as HTMLElement | null;
      const typing =
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT" ||
          el.isContentEditable);
      if (typing) return;
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        setFocusMode((v) => !v);
      } else if (e.key === "Escape" && focusMode) {
        e.preventDefault();
        setFocusMode(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusMode, readerOpen]);

  // Interactive divider drag for desktop split between Stage and Settings
  useEffect(() => {
    if (!draggingSplit) return;
    const onMove = (e: PointerEvent) => {
      const rect = workspaceGridRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      // In RTL, stage is on the right edge -> measure from rect.right
      const fromRight = rect.right - e.clientX;
      const nextPct = Math.round(Math.min(72, Math.max(44, (fromRight / rect.width) * 100)));
      setSplitPct(nextPct);
    };
    const stop = () => setDraggingSplit(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
    };
  }, [draggingSplit]);

  // Build flat index from the 12-pillar Design Lab manifest with extracted titles
  const allVaultRows = useMemo<VaultFileRow[]>(() => {
    const out: VaultFileRow[] = [];
    for (const p of DESIGN_LAB_PILLARS) {
      for (const sc of p.subcategories) {
        for (const tuple of sc.files) {
          const [relPath, bytes, providedTitle] = tuple;
          const parts = relPath.split("/");
          const fileName = parts[parts.length - 1] ?? relPath;
          const dotIdx = fileName.lastIndexOf(".");
          const ext = dotIdx >= 0 ? fileName.slice(dotIdx + 1).toLowerCase() : "";
          out.push({
            pillarId: p.id,
            pillarCode: p.code,
            pillarTitleFa: p.titleFa,
            pillarAccent: p.accent,
            subcatId: sc.id,
            subcatTitleFa: sc.titleFa,
            relPath,
            fileName,
            parentAndFile: compactParentAndFile(relPath),
            title: cleanVaultTitle(relPath, providedTitle),
            ext,
            bytes,
            fullUrl: designLabFileUrl(p.id, sc.id, relPath),
          });
        }
      }
    }
    return out;
  }, []);

  const activePillarObj = useMemo(
    () => DESIGN_LAB_PILLARS.find((p) => p.id === selectedPillarId) ?? null,
    [selectedPillarId]
  );

  const filteredVaultRows = useMemo(() => {
    const base = allVaultRows.filter((row) => {
      if (selectedPillarId !== "all" && row.pillarId !== selectedPillarId) return false;
      if (selectedSubcatId !== "all" && row.subcatId !== selectedSubcatId) return false;
      return true;
    });

    const term = debouncedQ.trim();
    if (!term) return base;

    const eq = buildExpandedQuery(term);
    const scored: { row: VaultFileRow; score: number }[] = [];
    for (const row of base) {
      const sem = semanticIndex?.[row.fullUrl];
      const sc = scoreSemanticCandidate(eq, {
        title: row.title,
        category: `${row.pillarTitleFa} ${row.subcatTitleFa}`,
        path: row.relPath,
        keywords: `${sem?.kw ?? ""} ${sem?.desc ?? ""}`,
      });
      if (sc > 0) scored.push({ row, score: sc });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.map((sItem) => sItem.row);
  }, [allVaultRows, selectedPillarId, selectedSubcatId, debouncedQ, semanticIndex]);

  const skillCategories = useMemo(
    () => Array.from(new Set(ALL_SKILLS_MANIFEST.map((item) => item.categoryFolder))),
    []
  );

  const filteredSkills = useMemo(() => {
    const base = ALL_SKILLS_MANIFEST.filter(
      (item) => selectedSkillCat === "all" || item.categoryFolder === selectedSkillCat
    );
    const term = debouncedQ.trim();
    if (!term) return base;

    const eq = buildExpandedQuery(term);
    const scored: { item: SkillManifestItem; score: number }[] = [];
    for (const item of base) {
      const sc = scoreSemanticCandidate(eq, {
        title: item.title,
        category: SKILL_CATEGORY_LABELS[item.categoryFolder] ?? item.categoryFolder,
        path: item.slug,
        keywords: `${item.summary} ${item.excerpt}`,
      });
      if (sc > 0) scored.push({ item, score: sc });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.map((sItem) => sItem.item);
  }, [debouncedQ, selectedSkillCat]);

  const normalizedBrands = useMemo(
    () =>
      ALL_BRAND_DESIGNS_MANIFEST.map((b) => ({
        ...b,
        displayTitle: cleanBrandTitle(b),
        displayExcerpt: cleanBrandExcerpt(b.excerpt),
      })),
    []
  );

  const filteredBrands = useMemo(() => {
    const term = debouncedQ.trim();
    if (!term) return normalizedBrands;

    const eq = buildExpandedQuery(term);
    const scored: { b: (typeof normalizedBrands)[number]; score: number }[] = [];
    for (const b of normalizedBrands) {
      const sc = scoreSemanticCandidate(eq, {
        title: b.displayTitle,
        path: b.name,
        keywords: b.displayExcerpt,
      });
      if (sc > 0) scored.push({ b, score: sc });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.map((sItem) => sItem.b);
  }, [debouncedQ, normalizedBrands]);

  const selectedVaultRow = useMemo(
    () =>
      allVaultRows.find((r) => r.fullUrl === normalizeDesignLabUrl(pick.vaultUrl)) ??
      filteredVaultRows[0] ??
      allVaultRows[0],
    [allVaultRows, filteredVaultRows, pick.vaultUrl]
  );

  const selectedSkill: SkillManifestItem | null = useMemo(
    () =>
      ALL_SKILLS_MANIFEST.find((x) => x.id === pick.skill) ??
      filteredSkills[0] ??
      ALL_SKILLS_MANIFEST[0] ??
      null,
    [filteredSkills, pick.skill]
  );

  const selectedBrand = useMemo(
    () =>
      normalizedBrands.find((x) => x.id === pick.brand) ??
      filteredBrands[0] ??
      normalizedBrands[0] ??
      null,
    [filteredBrands, normalizedBrands, pick.brand]
  );

  // Active list length & index for carousel windowing & keyboard navigation
  const activeTotalCount =
    tab === "vault4000"
      ? filteredVaultRows.length
      : tab === "skills179"
        ? filteredSkills.length
        : filteredBrands.length;

  const activeIndex = useMemo(() => {
    if (tab === "vault4000") {
      return selectedVaultRow
        ? filteredVaultRows.findIndex((r) => r.fullUrl === selectedVaultRow.fullUrl)
        : -1;
    }
    if (tab === "skills179") {
      return selectedSkill ? filteredSkills.findIndex((x) => x.id === selectedSkill.id) : -1;
    }
    return selectedBrand ? filteredBrands.findIndex((b) => b.id === selectedBrand.id) : -1;
  }, [
    tab,
    filteredVaultRows,
    filteredSkills,
    filteredBrands,
    selectedVaultRow,
    selectedSkill,
    selectedBrand,
  ]);

  // Reset batch window and scroll position when filter criteria or mode changes
  useEffect(() => {
    setBatchStart(0);
    if (carouselRef.current) carouselRef.current.scrollLeft = 0;
  }, [tab, selectedPillarId, selectedSubcatId, selectedSkillCat, debouncedQ]);

  // Keep active selection inside visible carousel window when activeIndex changes
  useEffect(() => {
    if (activeIndex < 0) return;
    setBatchStart((curr) => {
      if (activeIndex >= curr && activeIndex < curr + CAROUSEL_WINDOW) return curr;
      return Math.floor(activeIndex / CAROUSEL_WINDOW) * CAROUSEL_WINDOW;
    });
  }, [activeIndex]);

  const visibleEnd = Math.min(activeTotalCount, batchStart + CAROUSEL_WINDOW);

  // Fetch real file content on selection change (preserves initial MASTER-VAULT-INDEX.md load on mount)
  useEffect(() => {
    let alive = true;
    setLoading(true);
    if (tab === "vault4000" && selectedVaultRow) {
      loadText(selectedVaultRow.fullUrl)
        .then((txt) => alive && setFileContent(txt))
        .catch(
          () =>
            alive &&
            setFileContent(
              `# ${selectedVaultRow.title}\n\nمسیر در مخزن: \`${selectedVaultRow.fullUrl}\`\nستون: ${selectedVaultRow.pillarTitleFa} / ${selectedVaultRow.subcatTitleFa}`
            )
        )
        .finally(() => alive && setLoading(false));
    } else if (tab === "skills179" && selectedSkill) {
      loadText(skillDocUrl(selectedSkill.id))
        .then((txt) => alive && setFileContent(txt))
        .catch(() => alive && setFileContent(selectedSkill.summary))
        .finally(() => alive && setLoading(false));
    } else if (tab === "brands84" && selectedBrand) {
      loadText(`/vault/brands/${selectedBrand.id}.md`)
        .then((txt) => alive && setFileContent(txt))
        .catch(() => alive && setFileContent(selectedBrand.displayExcerpt))
        .finally(() => alive && setLoading(false));
    } else {
      setLoading(false);
    }
    return () => {
      alive = false;
    };
  }, [tab, selectedVaultRow, selectedSkill, selectedBrand]);

  // 3D proximity / perspective depth coverflow on horizontal carousel
  const syncCarouselDepth = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>("[data-carousel-card]");
    if (reduced) {
      for (const card of cards) {
        card.style.transform = "";
        card.style.opacity = "";
      }
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const center = rect.left + rect.width / 2;
    const halfW = rect.width * 0.54;
    for (const card of cards) {
      const r = card.getBoundingClientRect();
      if (r.right < rect.left - 120 || r.left > rect.right + 120) {
        card.style.transform = "";
        card.style.opacity = "";
        continue;
      }
      const cardCenter = r.left + r.width / 2;
      const dist = Math.min(1, Math.abs(cardCenter - center) / halfW);
      const scale = (1 - dist * 0.12).toFixed(3);
      const opacity = (1 - dist * 0.36).toFixed(3);
      const ty = (dist * 5).toFixed(1);
      const rotY = (((cardCenter - center) / halfW) * 6).toFixed(2);
      card.style.transform = `translate3d(0, ${ty}px, 0) rotateY(${rotY}deg) scale(${scale})`;
      card.style.opacity = opacity;
    }
  }, [reduced]);

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    let raf = 0;
    const schedule = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(syncCarouselDepth);
    };
    schedule();
    el.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      el.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [
    tab,
    batchStart,
    filteredVaultRows.length,
    filteredSkills.length,
    filteredBrands.length,
    syncCarouselDepth,
  ]);

  const activeTitle =
    tab === "vault4000"
      ? (selectedVaultRow?.title ?? "سند دانش")
      : tab === "skills179"
        ? (selectedSkill?.title ?? "مهارت تخصصی")
        : `سیستم برند ${selectedBrand?.displayTitle ?? ""}`;

  const activeSubTitle =
    tab === "vault4000" && selectedVaultRow
      ? `ستون ${faNum(Number(selectedVaultRow.pillarCode))} · ${selectedVaultRow.pillarTitleFa} / ${selectedVaultRow.subcatTitleFa}`
      : tab === "skills179" && selectedSkill
        ? `${SKILL_CATEGORY_LABELS[selectedSkill.categoryFolder] ?? selectedSkill.categoryFolder} · ${selectedSkill.slug}`
        : "سیستم طراحی و پالت رسمی برند";

  const currentFileName = activeFilename(tab, selectedVaultRow, selectedSkill, selectedBrand);
  const isMarkdownFile =
    tab !== "vault4000" || ["md", "mdx", "txt", ""].includes(selectedVaultRow?.ext ?? "md");

  // Smart Section Extractor output (never cuts mid-word or mid-codeblock)
  const extracted = useMemo(
    () =>
      extractSmartSkillContext(fileContent, {
        isMarkdown: isMarkdownFile,
        ext: selectedVaultRow?.ext || "md",
        maxBudgetChars: 4200,
      }),
    [fileContent, isMarkdownFile, selectedVaultRow?.ext]
  );

  // Executable Prompt Builder
  const customizedPrompt = useMemo(() => {
    const modeSpec = TASK_MODES.find((m) => m.id === s.taskMode) ?? TASK_MODES[0];
    const stackSpec = TARGET_STACKS.find((t) => t.id === s.targetStack) ?? TARGET_STACKS[0];

    const injectedRules: string[] = [];
    if (s.injectRtlA11y) {
      injectedRules.push(
        '- **RTL/Bidi + دسترس‌پذیری W3C APG:** رعایت `<html dir="rtl">` و کلاس‌های منطقی (`ms-*`, `me-*`, `start-*`, `end-*`), ایزوله‌سازی کد/OTP با `<bdi dir="ltr">`, الگوی دیالوگ/کاروسل W3C APG (تلهٔ فوکوس، `Escape`, بازگشت فوکوس و قرینه‌سازی کلیدهای جهت در کاروسل RTL).'
      );
    }
    if (s.injectOklchOled) {
      injectedRules.push(
        "- **استاندارد رنگ OKLCH + OLED `#05060A`:** توازن ۶۰-۳۰-۱۰ در فضای OKLCH، استفاده از `#05060A` و `#0B0D14` به‌جای `#000000` خالص برای جلوگیری از کشیدگی OLED، و رعایت کنتراست WCAG 2.2 (`4.5:1` متن / `3.0:1` مرزها و فوکوس)."
      );
    }
    if (s.injectSpring) {
      injectedRules.push(
        "- **فیزیک فنر کالیبره‌شده (`k=260 / d=24`):** اجرای ترنزیشن‌ها با معادلهٔ فنر مرتبهٔ دوم (`stiffness: 260, damping: 24, mass: 0.9`) روی پراپرتی‌های GPU (`transform`, `opacity`) همراه با پشتیبانی `prefers-reduced-motion` و قرینه‌سازی جهت در RTL."
      );
    }
    if (s.injectPersianNumJalali) {
      injectedRules.push(
        '- **اعداد فارسی و تقویم شمسی:** نمایش ارقام با `.font-numeric` (`tabular-nums lining-nums`, `"ss01" 1`)، حفظ نیم‌فاصله (ZWNJ)، ایزوله‌سازی کدها/OTP با `<bdi dir="ltr">` و تبدیل تاریخ با `Intl.DateTimeFormat(\'fa-IR-u-ca-persian\')` بدون وابستگی سنگین.'
      );
    }
    if (tab === "brands84" && selectedBrand?.colors?.length) {
      injectedRules.push(
        `- **توکن‌های رنگ برند (${selectedBrand.displayTitle}):** ${selectedBrand.colors.slice(0, 6).join(" · ")}`
      );
    }

    const userGoal = s.projectContext.trim()
      ? s.projectContext.trim()
      : "ساخت و پیاده‌سازی ماژول تمیز، دسترس‌پذیر و بومی RTL-First بر پایهٔ الگوی مرجع انتخاب‌شده.";

    const sourcePath =
      tab === "vault4000"
        ? (selectedVaultRow?.fullUrl ?? currentFileName)
        : tab === "skills179"
          ? skillDocUrl(selectedSkill?.id ?? "")
          : `/vault/brands/${selectedBrand?.id ?? "brand"}.md`;

    const fmBlock =
      extracted.frontmatterLines.length > 0
        ? `### متادیتای استخراج‌شده\n${extracted.frontmatterLines.map((l) => `- ${l}`).join("\n")}\n\n`
        : "";

    return `# پرامپت اجرایی مهندسی — ${activeTitle}

## ۱. مأموریت و هدف اجرا (${modeSpec.label})
${modeSpec.directive}

- **نیاز اختصاصی پروژه:** ${userGoal}
- **پشتهٔ فناوری هدف:** ${stackSpec.spec}
- **مرجع فعال مخزن:** \`${sourcePath}\` (${activeSubTitle})

## ۲. پارامترهای فنی و قیدهای تزریقی
- **تایپوگرافی و قیدهای زبانی:** فونت \`Vazirmatn\` برای متن و پرهیز کامل از \`letter-spacing\` مثبت روی حروف پیوستهٔ فارسی؛ استفادهٔ انحصاری از \`Hasti\` برای تیترهای نمایشی.
${injectedRules.length > 0 ? injectedRules.join("\n") : "- رعایت کد تمیز، تایپ‌اسکریپت دقیق و دسترس‌پذیری کیبورد W3C APG."}

## ۳. قوانین و الگوهای استخراج‌شده از سند (${faNum(extracted.sectionsIncluded)} بخش از ${faNum(extracted.totalSections)})
${fmBlock}${extracted.text || "(در حال بارگذاری محتوای سند از مخزن...)"}
`;
  }, [
    s,
    tab,
    selectedBrand,
    selectedVaultRow,
    selectedSkill,
    currentFileName,
    activeTitle,
    activeSubTitle,
    extracted,
  ]);

  // Modal search filtering across lines/paragraphs
  const modalFilteredDoc = useMemo(() => {
    const term = modalQ.trim().toLowerCase();
    if (!term || !fileContent) {
      return { content: fileContent, matches: 0 };
    }
    const paragraphs = fileContent.split(/\n{2,}/);
    const matchedParagraphs: string[] = [];
    let matches = 0;
    for (const p of paragraphs) {
      const lower = p.toLowerCase();
      let idx = lower.indexOf(term);
      if (idx !== -1) {
        matchedParagraphs.push(p);
        while (idx !== -1) {
          matches++;
          idx = lower.indexOf(term, idx + term.length);
        }
      }
    }
    if (!modalMatchesOnly) {
      return { content: fileContent, matches };
    }
    const sep = isMarkdownFile
      ? "\n\n---\n\n"
      : "\n\n// ────────────────────────────────────────\n\n";
    return {
      content:
        matchedParagraphs.length > 0
          ? matchedParagraphs.join(sep)
          : `عبارت «${modalQ.trim()}» در این سند پیدا نشد.`,
      matches,
    };
  }, [fileContent, isMarkdownFile, modalQ, modalMatchesOnly]);

  const downloadCurrentFile = useCallback(() => {
    if (!fileContent) return false;
    saveText(fileContent, currentFileName, "text/markdown;charset=utf-8");
    return true;
  }, [currentFileName, fileContent]);

  const downloadPromptMd = useCallback(() => {
    saveText(
      customizedPrompt,
      `prompt-${currentFileName.replace(/\.\w+$/, "")}.md`,
      "text/markdown;charset=utf-8"
    );
    return true;
  }, [currentFileName, customizedPrompt]);

  const downloadCustomizedKit = useCallback(async () => {
    return saveKit(`skill-kit-${currentFileName.replace(/\.\w+$/, "")}`, [
      { name: currentFileName, content: fileContent || customizedPrompt },
      { name: "CUSTOMIZED-AI-PROMPT.md", content: customizedPrompt },
      { name: "settings.json", content: JSON.stringify(s, null, 2) },
    ]);
  }, [currentFileName, customizedPrompt, fileContent, s]);

  const selectItemByIndex = useCallback(
    (idx: number, switchMobile = true) => {
      if (idx < 0 || idx >= activeTotalCount) return;
      soundEngine.playTick(0.95);
      if (tab === "vault4000") {
        const row = filteredVaultRows[idx];
        if (row) setPick((prev) => ({ ...prev, vaultUrl: row.fullUrl }));
      } else if (tab === "skills179") {
        const sk = filteredSkills[idx];
        if (sk) setPick((prev) => ({ ...prev, skill: sk.id }));
      } else {
        const br = filteredBrands[idx];
        if (br) setPick((prev) => ({ ...prev, brand: br.id }));
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const btn = carouselRef.current?.querySelector<HTMLButtonElement>(
            `[data-carousel-idx="${idx}"]`
          );
          btn?.scrollIntoView({
            behavior: reduced ? "auto" : "smooth",
            inline: "center",
            block: "nearest",
          });
        });
      });
      if (
        switchMobile &&
        typeof window !== "undefined" &&
        window.matchMedia("(max-width: 1199px)").matches
      ) {
        setMobileTab("stage");
      }
    },
    [activeTotalCount, tab, filteredVaultRows, filteredSkills, filteredBrands, setPick, reduced]
  );

  // Keyboard navigation in RTL carousel: ArrowLeft = next, ArrowRight = previous, Home/End
  const handleCarouselKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, globalIdx: number) => {
    if (activeTotalCount === 0) return;
    let nextIdx = -1;
    if (e.key === "ArrowLeft") nextIdx = Math.min(activeTotalCount - 1, globalIdx + 1);
    else if (e.key === "ArrowRight") nextIdx = Math.max(0, globalIdx - 1);
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = activeTotalCount - 1;
    if (nextIdx === -1 || nextIdx === globalIdx) return;

    e.preventDefault();
    selectItemByIndex(nextIdx, false);

    // Ensure target is inside visible batch window, then focus and scroll smoothly
    const targetBatchStart = Math.floor(nextIdx / CAROUSEL_WINDOW) * CAROUSEL_WINDOW;
    if (targetBatchStart !== batchStart) {
      setBatchStart(targetBatchStart);
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const targetBtn = carouselRef.current?.querySelector<HTMLButtonElement>(
          `[data-carousel-idx="${nextIdx}"]`
        );
        targetBtn?.scrollIntoView({
          behavior: reduced ? "auto" : "smooth",
          inline: "center",
          block: "nearest",
        });
        targetBtn?.focus();
      });
    });
  };

  /* ------------------------------------------------------------- subviews */

  const cleanCardDesc = (raw: string | undefined, fallback: string) => {
    const t = (raw ?? "").replace(/\s+/g, " ").trim();
    if (!t) return fallback;
    const looksLikeCode =
      /(\bfunction\b|\bconst\b|\bvar\b|\blet\b|\binclude\b|\bexport\b|\bimport\b|\breturn\b|=>|\{|\}|\/\*|\/\/|\$\(|manifest\.xml|\.jsx|\.tsx|__|"[^"]+-[0-9]{3,}")/i.test(
        t
      );
    if (looksLikeCode) return fallback;
    const persianChars = (t.match(/[\u0600-\u06FF]/g) ?? []).length;
    const latinChars = (t.match(/[A-Za-z]/g) ?? []).length;
    if (latinChars > 18 && persianChars < latinChars * 0.45) return fallback;
    return t;
  };

  const cleanCardTitle = (raw: string) => {
    const cleaned = raw
      .replace(/\s*[—–-]\s*RTL\s+MOTION\s+LAB\s*[—–-]?\s*…?/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    return cleaned || raw;
  };

  const friendlyModeLabel =
    s.taskMode === "new-component"
      ? "ساخت جدید"
      : s.taskMode === "refactor-fix"
        ? "اصلاح و بازطراحی"
        : s.taskMode === "design-audit"
          ? "بررسی کیفیت و رنگ"
          : "بهینه‌سازی فارسی";

  const activeRulePills: string[] = [
    ...(s.injectRtlA11y ? ["چیدمان راست‌به‌چپ"] : []),
    ...(s.injectOklchOled ? ["رنگ و کنتراست خوانا"] : []),
    ...(s.injectSpring ? ["انیمیشن نرم"] : []),
    ...(s.injectPersianNumJalali ? ["اعداد و تاریخ شمسی"] : []),
  ];

  const readableSummarySnippet = useMemo(() => {
    if (!fileContent) return "";
    if (!isMarkdownFile) {
      return `این مورد یک فایل مرجع اجرایی (${(selectedVaultRow?.ext || "code").toUpperCase()}) است. قوانین و ساختار فنی آن هنگام زدن «کپی پرامپت» به‌صورت خودکار ضمیمه می‌شود؛ برای مشاهدهٔ کامل آن می‌توانید دکمهٔ «مطالعه متن کامل سند» را بزنید.`;
    }
    const lines = extracted.text
      .replace(/^```[\s\S]*?```/gm, "")
      .replace(/\\u[0-9a-fA-F]{4}/g, "")
      .replace(/\s*\(`[^`]*design-lab[^`]*`\)/gi, "")
      .replace(/`([^`]*)`/g, "$1")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("---"))
      .slice(0, 12)
      .join("\n");
    return lines.trim();
  }, [fileContent, isMarkdownFile, extracted.text, selectedVaultRow?.ext]);

  const stageSection = (
    <Panel
      padded={false}
      className="flex h-full flex-col overflow-hidden rounded-[22px] border-white/[0.1] bg-gradient-to-b from-[#0D101B]/96 via-[#080A12]/96 to-[#05060A]/98 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_24px_70px_-30px_rgba(0,0,0,0.96)]"
    >
      {/* Stage Top Bar: Active Reference + Clean Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.07] bg-white/[0.015] px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-violet-400/40 bg-violet-500/16 text-violet-200 shadow-[0_0_14px_-4px_rgba(157,139,191,0.65)]">
              <Wand2 className="h-3.5 w-3.5" />
            </span>
            <h2 dir="auto" className="min-w-0 truncate text-[14.5px] font-bold text-white">
              {cleanCardTitle(activeTitle)}
            </h2>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
            <span className="truncate">{activeSubTitle}</span>
            <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-zinc-300">
              {friendlyModeLabel}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {tab === "brands84" && selectedBrand && (
            <button
              type="button"
              onClick={() => {
                const hex = selectedBrand.colors[0]?.toLowerCase() ?? "";
                const match = ACCENTS.find((a) => a.hex.toLowerCase() === hex) ?? ACCENTS[0];
                update({ accent: match.id, customAccent: hex || match.hex });
                soundEngine.playSuccess();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-400/14 px-2.5 py-1 text-[10.5px] font-bold text-amber-200 transition-colors hover:bg-amber-400/24 hover:text-white"
            >
              <Palette className="h-3 w-3" />
              <span>اعمال رنگ برند</span>
            </button>
          )}
          <CopyButton text={customizedPrompt} label="کپی پرامپت" compact />
          <DownloadButton
            compact
            label="دانلود .md"
            filename={`prompt-${currentFileName.replace(/\.\w+$/, "")}.md`}
            onDownload={downloadPromptMd}
          />
        </div>
      </div>

      {/* Live Preview Switch + Readable RTL Prompt View */}
      <div className="relative flex flex-1 flex-col bg-[#05060A] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-[11px] text-zinc-300">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-300" />
            <span>آماده برای کپی و ارسال به ابزار هوش مصنوعی دلخواه شما</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div
              role="group"
              aria-label="حالت نمایش پرامپت"
              className="inline-flex items-center rounded-lg border border-white/[0.09] bg-black/45 p-0.5"
            >
              <button
                type="button"
                aria-pressed={previewView === "readable"}
                onClick={() => setPreviewView("readable")}
                className={cn(
                  "rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors",
                  previewView === "readable"
                    ? "bg-violet-500/25 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                نمای ساده
              </button>
              <button
                type="button"
                aria-pressed={previewView === "raw"}
                onClick={() => setPreviewView("raw")}
                className={cn(
                  "rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors",
                  previewView === "raw"
                    ? "bg-violet-500/25 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                متن خام
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playTick(1);
                setReaderOpen(true);
              }}
              className="rounded-lg border border-violet-400/40 bg-violet-500/20 px-2.5 py-0.5 text-[10.5px] font-bold text-white transition-colors hover:bg-violet-500/35"
            >
              مشاهده سند کامل
            </button>
          </div>
        </div>

        {loading && !fileContent ? (
          <div className="flex items-center justify-center py-20">
            <Spinner label="در حال بارگذاری و آماده‌سازی سند…" />
          </div>
        ) : (
          <div
            dir="rtl"
            data-testid="skills-prompt-preview"
            style={{ fontFamily: '"Vazirmatn", sans-serif' }}
            className="max-h-[380px] flex-1 overflow-y-auto rounded-2xl border border-white/[0.09] bg-[#080A12] p-4 text-start text-[13px] leading-[1.85] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] studio-scroll desk:max-h-[410px]"
          >
            {previewView === "raw" ? (
              <div className="whitespace-pre-wrap break-words text-[12px] leading-[1.8] text-zinc-200">
                {customizedPrompt}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-violet-400/20 bg-violet-500/[0.06] p-3.5">
                  <div className="mb-1 text-[11px] font-bold text-violet-200">
                    خواسته‌ای که به هوش مصنوعی ارسال می‌شود
                  </div>
                  <p className="text-[12.5px] leading-[1.85] text-zinc-100">
                    {s.projectContext.trim() ||
                      "ساخت یک رابط کاربری تمیز، خوانا و راست‌به‌چپ بر پایهٔ الگوی انتخاب‌شده از مخزن."}
                  </p>
                </div>

                <div>
                  <div className="mb-2 text-[11px] font-bold text-zinc-300">
                    اصول و استانداردهای فعال در این پرامپت
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeRulePills.length > 0 ? (
                      activeRulePills.map((rule) => (
                        <span
                          key={rule}
                          className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-200"
                        >
                          {rule}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-zinc-400">
                        استاندارد پایهٔ کدنویسی و خوانایی فارسی فعال است.
                      </span>
                    )}
                    {tab === "brands84" &&
                      selectedBrand?.colors?.slice(0, 5).map((hex) => (
                        <span
                          key={hex}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2 py-1 text-[10.5px] text-zinc-200"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-white/25"
                            style={{ backgroundColor: hex }}
                          />
                          <bdi dir="ltr">{hex}</bdi>
                        </span>
                      ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-zinc-200">
                      خلاصهٔ سند مرجع انتخاب‌شده
                    </span>
                    <span className="font-numeric text-[10px] text-zinc-500">
                      {faCount(customizedPrompt.length)} کاراکتر در نسخهٔ کپی
                    </span>
                  </div>
                  {isMarkdownFile && readableSummarySnippet ? (
                    <div
                      dir="auto"
                      className="text-start text-[12px] leading-[1.85] text-zinc-300 [&_h1]:text-[13px] [&_h2]:text-[12.5px] [&_h3]:text-[12px] [&_li]:my-0.5 [&_p]:my-1.5"
                    >
                      <Markdown source={readableSummarySnippet} />
                    </div>
                  ) : (
                    <p className="text-[12px] leading-[1.85] text-zinc-300">
                      {readableSummarySnippet || "در حال آماده‌سازی خلاصهٔ این مرجع از مخزن دانش…"}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Panel>
  );

  const settingsSection = (
    <Panel
      title="تنظیم سادهٔ پرامپت"
      subtitle="فقط نوع کار و توضیح خودتان را بنویسید؛ بقیه را آماده کرده‌ایم"
      className="flex h-full flex-col rounded-[22px] border-white/[0.1] bg-gradient-to-b from-[#0C0F19]/96 to-[#070910]/98 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
    >
      <div className="space-y-4">
        {/* Step 1: Plain-Persian goal choice */}
        <div>
          <span className="mb-2 block text-[11px] font-bold text-zinc-200">
            ۱. چه کاری می‌خواهید انجام دهید؟
          </span>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="نوع کار">
            {(
              [
                { id: "new-component", label: "ساخت جدید" },
                { id: "refactor-fix", label: "اصلاح طراحی" },
                { id: "design-audit", label: "بررسی کیفیت" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={s.taskMode === opt.id}
                onClick={() => {
                  soundEngine.playTick(1);
                  setSettings({ taskMode: opt.id });
                }}
                className={cn(
                  "rounded-xl border px-2 py-2 text-[11px] font-semibold transition-all",
                  s.taskMode === opt.id
                    ? "border-violet-400/65 bg-violet-500/20 text-white shadow-[0_8px_20px_-12px_rgba(157,139,191,0.85)]"
                    : "border-white/[0.08] bg-white/[0.025] text-zinc-300 hover:border-white/20 hover:text-white"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Quick-start topics */}
        <div>
          <span className="mb-1.5 block text-[11px] font-bold text-zinc-200">
            ۲. شروع سریع با یک موضوع آماده
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[
              {
                label: "صفحه داشبورد",
                text: "یک داشبورد مدرن فارسی با کارت‌های شفاف، نمودار زنده و چیدمان راست‌به‌چپ تمیز بساز.",
              },
              {
                label: "لندینگ معرفی",
                text: "یک صفحه معرفی محصول چشم‌نواز با تیتر خوشنویسی، دکمه اقدام شفاف و حرکت نرم هنگام اسکرول بساز.",
              },
              {
                label: "فرم و ورود",
                text: "یک فرم ورود و ثبت‌نام ساده با اعتبارسنجی لحظه‌ای، پشتیبانی اعداد فارسی و پیام خطای روشن بساز.",
              },
              {
                label: "اصلاح طراحی",
                text: "رابط کاربری فعلی من را از نظر خوانایی فارسی، فاصله‌گذاری، کنتراست و نرمی انیمیشن‌ها بازطراحی کن.",
              },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  soundEngine.playTick(1);
                  setSettings({ projectContext: chip.text });
                }}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-[10.5px] font-medium transition-colors",
                  s.projectContext === chip.text
                    ? "border-violet-400/60 bg-violet-500/20 text-white"
                    : "border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-violet-400/40 hover:text-white"
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Project Context Input */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="skills-project-context" className="text-[11px] font-bold text-zinc-200">
              ۳. توضیح دلخواه شما
            </label>
            {s.projectContext && (
              <button
                type="button"
                onClick={() => setSettings({ projectContext: "" })}
                className="text-[10.5px] font-medium text-zinc-400 transition-colors hover:text-white"
              >
                پاک کردن
              </button>
            )}
          </div>
          <textarea
            id="skills-project-context"
            rows={4}
            dir="rtl"
            value={s.projectContext}
            onChange={(e) => setSettings({ projectContext: e.target.value })}
            placeholder="مثلاً: یک صفحه فروش دوره با رنگ سرمه‌ای و طلایی، کارت‌های معرفی تمیز و سازگار با موبایل بساز…"
            style={{ fontFamily: '"Vazirmatn", sans-serif' }}
            className="w-full resize-none rounded-xl border border-white/[0.12] bg-[#05060A]/80 p-3 text-[12px] leading-[1.8] text-zinc-100 outline-none transition-colors placeholder:text-zinc-500 focus:border-violet-400/70"
          />
        </div>

        {/* Step 4: Simple human-readable quality toggles */}
        <div>
          <span className="mb-1.5 block text-[11px] font-bold text-zinc-200">
            ۴. استانداردهای خودکار
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { key: "injectRtlA11y", label: "راست‌به‌چپ استاندارد" },
                { key: "injectOklchOled", label: "رنگ و خوانایی" },
                { key: "injectSpring", label: "انیمیشن نرم" },
                { key: "injectPersianNumJalali", label: "اعداد و تاریخ شمسی" },
              ] as const
            ).map((opt) => {
              const on = s[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    soundEngine.playTick(on ? 0.92 : 1.05);
                    setSettings({ [opt.key]: !on });
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-start text-[10.5px] font-medium transition-colors",
                    on
                      ? "border-violet-400/50 bg-violet-500/15 text-zinc-100"
                      : "border-white/[0.08] bg-white/[0.02] text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      on ? "bg-violet-300 shadow-[0_0_8px_#9D8BBF]" : "bg-zinc-600"
                    )}
                  />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[10.5px] leading-relaxed text-zinc-400">
          پس از تنظیم، دکمهٔ <strong className="text-zinc-200">«کپی پرامپت»</strong> را بزنید و آن
          را مستقیماً در هوش مصنوعی دلخواه خود بچسبانید.
        </p>
      </div>
    </Panel>
  );

  const listSection = (
    <Panel
      padded={false}
      className="overflow-hidden rounded-[22px] border-white/[0.09] bg-[#090B12]/95"
    >
      <div className="space-y-2.5 p-3">
        {/* Layer 1: Quick Mode Switch + Search + Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="حالت مخزن">
            {(
              [
                {
                  id: "vault4000",
                  label: `مخزن کل (${faCount(DESIGN_LAB_TOTAL_FILES)}+)`,
                  icon: Layers,
                },
                {
                  id: "skills179",
                  label: `اسکیل‌های تخصصی (${faNum(ALL_SKILLS_MANIFEST.length)})`,
                  icon: Sparkles,
                },
                {
                  id: "brands84",
                  label: `سیستم‌های برند (${faNum(ALL_BRAND_DESIGNS_MANIFEST.length)})`,
                  icon: Palette,
                },
              ] as const
            ).map((m) => {
              const active = tab === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    soundEngine.playSnap();
                    setTab(m.id);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition-all",
                    active
                      ? "border-violet-400/60 bg-violet-500/20 text-white shadow-sm"
                      : "border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                  )}
                >
                  <m.icon className="h-3.5 w-3.5 text-violet-300" />
                  <span className="font-numeric">{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:max-w-md">
            <div className="min-w-0 flex-1">
              <SearchField
                value={q}
                onChange={setQ}
                placeholder="جستجو در عنوان، مهارت، برند یا ستون..."
              />
            </div>
            <Badge tone="accent" className="font-numeric shrink-0">
              {faCount(activeTotalCount)} مورد
            </Badge>
          </div>
        </div>

        {/* Layer 2: Clean Drill-Down Category Strip (No Stacked Format Duplication) */}
        {tab === "vault4000" && (
          <div className="border-t border-white/[0.06] pt-2">
            {selectedPillarId === "all" ? (
              <div
                role="group"
                aria-label="انتخاب ستون دانشی"
                className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-1 studio-scroll"
              >
                <span className="flex shrink-0 items-center gap-1 text-[10.5px] font-bold text-violet-300">
                  <Compass className="h-3.5 w-3.5" />
                  <span>دسته‌ها:</span>
                </span>
                {DESIGN_LAB_PILLARS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playSnap();
                      setSelectedPillarId(p.id);
                      setSelectedSubcatId("all");
                    }}
                    className="shrink-0 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-1 text-[10.5px] text-zinc-300 whitespace-nowrap transition-colors hover:border-violet-400/45 hover:bg-violet-500/12 hover:text-white"
                  >
                    {p.titleFa}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 studio-scroll">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTick(0.95);
                    setSelectedPillarId("all");
                    setSelectedSubcatId("all");
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-violet-400/40 bg-violet-500/15 px-2.5 py-1 text-[10.5px] font-bold text-violet-100 whitespace-nowrap hover:bg-violet-500/25"
                >
                  <ChevronRight className="h-3 w-3" />
                  <span>همهٔ دسته‌ها</span>
                </button>
                {activePillarObj && (
                  <span className="shrink-0 px-1 text-[10.5px] font-bold text-white whitespace-nowrap">
                    {activePillarObj.titleFa}
                  </span>
                )}
                {activePillarObj &&
                  activePillarObj.subcategories.length > 1 &&
                  activePillarObj.subcategories.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      aria-pressed={selectedSubcatId === sc.id}
                      onClick={() => {
                        soundEngine.playTick(1);
                        setSelectedSubcatId((prev) => (prev === sc.id ? "all" : sc.id));
                      }}
                      className={cn(
                        "shrink-0 rounded-lg border px-2.5 py-1 text-[10px] whitespace-nowrap transition-colors",
                        selectedSubcatId === sc.id
                          ? "border-violet-400/55 bg-violet-500/20 font-bold text-white"
                          : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                      )}
                    >
                      {sc.titleFa}
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}

        {tab === "skills179" && (
          <div className="flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.06] pt-2 pb-0.5 studio-scroll">
            <button
              type="button"
              aria-pressed={selectedSkillCat === "all"}
              onClick={() => setSelectedSkillCat("all")}
              className={cn(
                "font-numeric shrink-0 rounded-xl border px-2.5 py-1 text-[10.5px] whitespace-nowrap transition-colors",
                selectedSkillCat === "all"
                  ? "border-violet-400/60 bg-violet-500/20 font-bold text-white"
                  : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-white"
              )}
            >
              همه اسکیل‌ها ({faNum(ALL_SKILLS_MANIFEST.length)})
            </button>
            {skillCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={selectedSkillCat === cat}
                onClick={() => setSelectedSkillCat(cat)}
                className={cn(
                  "shrink-0 rounded-xl border px-2.5 py-1 text-[10.5px] whitespace-nowrap transition-colors",
                  selectedSkillCat === cat
                    ? "border-violet-400/60 bg-violet-500/20 font-bold text-white"
                    : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-white"
                )}
              >
                {SKILL_CATEGORY_LABELS[cat] ?? cat}
              </button>
            ))}
          </div>
        )}

        {/* 3D Horizontal Card Carousel */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="کاروسل مهارت‌ها، اسناد و سیستم‌های برند"
        >
          <p className="sr-only" aria-live="polite">
            {`مورد انتخاب‌شده: ${activeTitle}، ${activeSubTitle}`}
          </p>

          {activeTotalCount > CAROUSEL_WINDOW && (
            <div className="mb-1.5 flex items-center justify-between gap-2 text-[10.5px] text-zinc-400">
              <span className="font-numeric">
                نمایش {faCount(batchStart + 1)} تا {faCount(visibleEnd)} از{" "}
                {faCount(activeTotalCount)}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={batchStart === 0}
                  onClick={() => {
                    soundEngine.playTick(0.9);
                    setBatchStart((b) => Math.max(0, b - CAROUSEL_WINDOW));
                    if (carouselRef.current) carouselRef.current.scrollLeft = 0;
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-zinc-200 transition-colors disabled:opacity-35 hover:border-white/30 hover:text-white"
                >
                  <ChevronRight className="h-3 w-3" />
                  <span>بستهٔ قبلی</span>
                </button>
                <button
                  type="button"
                  disabled={visibleEnd >= activeTotalCount}
                  onClick={() => {
                    soundEngine.playTick(0.95);
                    setBatchStart((b) =>
                      b + CAROUSEL_WINDOW < activeTotalCount ? b + CAROUSEL_WINDOW : b
                    );
                    if (carouselRef.current) carouselRef.current.scrollLeft = 0;
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-zinc-200 transition-colors disabled:opacity-35 hover:border-white/30 hover:text-white"
                >
                  <span>بستهٔ بعدی</span>
                  <ChevronLeft className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}

          {activeTotalCount > 0 ? (
            <div
              ref={carouselRef}
              dir="rtl"
              aria-label="کاروسل افقی مخزن دانش؛ با کلیدهای چپ و راست یا اسکرول افقی پیمایش کنید"
              className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 py-2.5 studio-scroll"
              style={{
                scrollbarGutter: "stable",
                perspective: "960px",
                maskImage:
                  "linear-gradient(to right, transparent, #000 30px, #000 calc(100% - 30px), transparent)",
              }}
            >
              {tab === "vault4000" &&
                filteredVaultRows.slice(batchStart, visibleEnd).map((row, localIdx) => {
                  const globalIdx = batchStart + localIdx;
                  const active = row.fullUrl === selectedVaultRow?.fullUrl;
                  const subLine = cleanCardDesc(
                    semanticIndex?.[row.fullUrl]?.desc,
                    row.subcatTitleFa
                  );
                  return (
                    <button
                      key={row.fullUrl}
                      type="button"
                      data-carousel-card=""
                      data-carousel-idx={globalIdx}
                      aria-pressed={active}
                      onKeyDown={(e) => handleCarouselKeyDown(e, globalIdx)}
                      onClick={() => selectItemByIndex(globalIdx, true)}
                      className={cn(
                        "group relative flex h-[84px] w-[224px] min-w-[224px] shrink-0 snap-center flex-col justify-center gap-1 rounded-2xl border px-3.5 py-2.5 text-start transition-all duration-300 will-change-transform",
                        active
                          ? "border-violet-400/75 bg-gradient-to-b from-violet-500/[0.22] via-[#0E101B] to-[#080A11] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_16px_34px_-14px_rgba(157,139,191,0.75)]"
                          : "border-white/[0.09] bg-[#0A0D15]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] hover:border-white/25 hover:bg-[#101422]"
                      )}
                    >
                      <div className="line-clamp-2 text-[12px] font-bold leading-snug text-zinc-100 group-hover:text-white">
                        {cleanCardTitle(row.title)}
                      </div>

                      <div className="truncate text-[10px] text-zinc-400">{subLine}</div>

                      {active && (
                        <span className="absolute inset-x-5 bottom-0 h-[2px] rounded-full bg-violet-400 shadow-[0_0_10px_rgba(157,139,191,0.9)]" />
                      )}
                    </button>
                  );
                })}

              {tab === "skills179" &&
                filteredSkills.slice(batchStart, visibleEnd).map((item, localIdx) => {
                  const globalIdx = batchStart + localIdx;
                  const active = item.id === selectedSkill?.id;
                  const subLine = cleanCardDesc(
                    item.summary,
                    SKILL_CATEGORY_LABELS[item.categoryFolder] ?? "مهارت تخصصی"
                  );
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-carousel-card=""
                      data-carousel-idx={globalIdx}
                      aria-pressed={active}
                      onKeyDown={(e) => handleCarouselKeyDown(e, globalIdx)}
                      onClick={() => selectItemByIndex(globalIdx, true)}
                      className={cn(
                        "group relative flex h-[84px] w-[224px] min-w-[224px] shrink-0 snap-center flex-col justify-center gap-1 rounded-2xl border px-3.5 py-2.5 text-start transition-all duration-300 will-change-transform",
                        active
                          ? "border-violet-400/75 bg-gradient-to-b from-violet-500/[0.22] via-[#0E101B] to-[#080A11] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_16px_34px_-14px_rgba(157,139,191,0.75)]"
                          : "border-white/[0.09] bg-[#0A0D15]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] hover:border-white/25 hover:bg-[#101422]"
                      )}
                    >
                      <div className="line-clamp-2 text-[12px] font-bold leading-snug text-zinc-100 group-hover:text-white">
                        {cleanCardTitle(item.title)}
                      </div>

                      <div className="truncate text-[10px] text-zinc-400">{subLine}</div>

                      {active && (
                        <span className="absolute inset-x-5 bottom-0 h-[2px] rounded-full bg-violet-400 shadow-[0_0_10px_rgba(157,139,191,0.9)]" />
                      )}
                    </button>
                  );
                })}

              {tab === "brands84" &&
                filteredBrands.slice(batchStart, visibleEnd).map((bItem, localIdx) => {
                  const globalIdx = batchStart + localIdx;
                  const active = bItem.id === selectedBrand?.id;
                  const subLine = cleanCardDesc(bItem.displayExcerpt, "پالت و سیستم طراحی برند");
                  return (
                    <button
                      key={bItem.id}
                      type="button"
                      data-carousel-card=""
                      data-carousel-idx={globalIdx}
                      aria-pressed={active}
                      onKeyDown={(e) => handleCarouselKeyDown(e, globalIdx)}
                      onClick={() => selectItemByIndex(globalIdx, true)}
                      className={cn(
                        "group relative flex h-[84px] w-[224px] min-w-[224px] shrink-0 snap-center flex-col justify-center gap-1 rounded-2xl border px-3.5 py-2.5 text-start transition-all duration-300 will-change-transform",
                        active
                          ? "border-amber-400/75 bg-gradient-to-b from-amber-400/[0.2] via-[#13100A] to-[#080A11] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_16px_34px_-14px_rgba(212,175,99,0.65)]"
                          : "border-white/[0.09] bg-[#0A0D15]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] hover:border-white/25 hover:bg-[#101422]"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] font-bold text-zinc-100 group-hover:text-white">
                          {bItem.displayTitle}
                        </span>
                        {bItem.colors.length > 0 && (
                          <span className="flex shrink-0 items-center gap-0.5" aria-hidden>
                            {bItem.colors.slice(0, 3).map((hex) => (
                              <span
                                key={hex}
                                className="h-2 w-2 rounded-full border border-white/20"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        )}
                      </div>

                      <div className="truncate text-[10px] text-zinc-400">{subLine}</div>

                      {active && (
                        <span className="absolute inset-x-5 bottom-0 h-[2px] rounded-full bg-amber-400 shadow-[0_0_10px_rgba(212,175,99,0.85)]" />
                      )}
                    </button>
                  );
                })}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-[11px] text-zinc-400">
              <Search className="h-5 w-5" />
              <span>موردی با این فیلتر یا جستجو پیدا نشد</span>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );

  /* ------------------------------------------------------------------ render */

  return (
    <div className="flex min-h-0 flex-col gap-3 desk:h-full">
      <div ref={backgroundRef} className="flex min-h-0 flex-1 flex-col gap-3">
        {/* Clean Bespoke Header with Animated 40x40 Prism SVG Logo */}
        <header
          onMouseEnter={() => setHeaderHover(true)}
          onMouseLeave={() => setHeaderHover(false)}
          className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-gradient-to-l from-[#141024]/95 via-[#090B13]/95 to-[#07080E]/95 px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_36px_-22px_rgba(157,139,191,0.45)] backdrop-blur-xl"
        >
          <div className="flex min-w-0 items-center gap-3">
            <SkillVaultLogo active={headerHover} />
            <h1 className="font-hasti truncate text-[20px] font-extrabold leading-snug text-white sm:text-[24px]">
              خزانهٔ مهارت‌ها، برندها و قوانین طراحی
            </h1>
          </div>

          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
            <motion.button
              ref={readerTriggerRef}
              type="button"
              whileHover={reduced ? undefined : { y: -2 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={() => {
                soundEngine.playTick(1);
                setReaderOpen(true);
              }}
              aria-expanded={readerOpen}
              aria-haspopup="dialog"
              className="group inline-flex h-9 items-center gap-2 rounded-xl border border-violet-400/50 bg-violet-500/16 px-3.5 text-[11.5px] font-bold text-violet-100 transition-colors hover:border-violet-300 hover:bg-violet-500/26 hover:text-white"
            >
              <BookOpen className="h-3.5 w-3.5 text-violet-300" />
              <span>مطالعه متن کامل سند</span>
            </motion.button>

            <CopyButton
              text={customizedPrompt}
              label="کپی سریع پرامپت"
              className="h-9 rounded-xl px-3 text-[11.5px] font-semibold"
            />

            <DownloadButton
              label="دانلود Markdown / Skill Kit"
              filename={`skill-kit-${currentFileName.replace(/\.\w+$/, "")}.zip`}
              onDownload={downloadCustomizedKit}
              variant="outline"
              className="h-9 rounded-xl px-3 text-[11.5px] font-semibold"
            />

            <motion.button
              type="button"
              whileHover={reduced ? undefined : { y: -1 }}
              whileTap={reduced ? undefined : { scale: 0.94 }}
              onClick={() => {
                soundEngine.playTick(1);
                setFocusMode((v) => !v);
              }}
              aria-pressed={focusMode}
              aria-label={focusMode ? "خروج از حالت تمرکز" : "حالت تمرکز روی پیش‌نمایش"}
              title={focusMode ? "خروج از حالت تمرکز (Esc)" : "حالت تمرکز (F)"}
              className={cn(
                "hidden h-9 items-center gap-1.5 rounded-xl border px-3 text-[11.5px] font-semibold transition-colors desk:inline-flex",
                focusMode
                  ? "border-violet-400/65 bg-violet-500/24 text-white"
                  : "border-white/12 bg-white/[0.04] text-zinc-200 hover:border-white/25 hover:text-white"
              )}
            >
              {focusMode ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              <span>{focusMode ? "خروج از تمرکز" : "تمرکز"}</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={reduced ? undefined : { rotate: -180 }}
              whileTap={reduced ? undefined : { scale: 0.9 }}
              transition={{ type: "spring", stiffness: 320, damping: 20 }}
              onClick={() => {
                resetSettings();
                setSelectedPillarId("all");
                setSelectedSubcatId("all");
                setSelectedSkillCat("all");
                setQ("");
                soundEngine.playSnap();
              }}
              aria-label="بازنشانی تنظیمات"
              title="بازنشانی"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-200 transition-colors hover:border-white/30 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </header>

        {/* Mobile 3-Tab Switcher */}
        <nav
          aria-label="پنل‌های استودیو"
          className="sticky top-14 z-20 flex shrink-0 items-center gap-1 rounded-2xl border border-white/[0.09] bg-[#090B12]/95 p-1 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.95)] backdrop-blur-xl lg:top-2 desk:hidden"
        >
          {(
            [
              { id: "stage", label: "پیش‌نمایش پرامپت" },
              { id: "settings", label: "شخصی‌سازی اسکیل" },
              { id: "list", label: "کاروسل خزانه" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMobileTab(item.id)}
              aria-pressed={mobileTab === item.id}
              className={cn(
                "tap-target relative flex flex-1 items-center justify-center rounded-xl px-2.5 py-2 text-[11.5px] font-bold transition-all",
                mobileTab === item.id
                  ? "bg-violet-500/20 text-white ring-1 ring-inset ring-violet-400/45"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Main Studio Grid: Right Stage + Resizable Separator + Left Skill Builder + Bottom 3D Carousel */}
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto studio-scroll">
          <div
            ref={workspaceGridRef}
            className="grid grid-cols-1 gap-3 desk:gap-2.5 desk:[grid-template-columns:var(--skills-cols)]"
            style={{
              ["--skills-cols" as string]: focusMode
                ? "minmax(0,1fr)"
                : `minmax(0,${splitPct}fr) 8px minmax(340px,${100 - splitPct}fr)`,
            }}
          >
            <section
              data-rail="stage"
              className={cn("min-w-0", mobileTab !== "stage" && "hidden desk:block")}
            >
              {stageSection}
            </section>

            {/* Desktop Resizable Divider (hides cleanly on 'f' focus mode, restores on 'Escape') */}
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="تغییر عرض پیش‌نمایش و تنظیمات"
              aria-valuenow={splitPct}
              aria-valuemin={44}
              aria-valuemax={72}
              tabIndex={0}
              onPointerDown={(e) => {
                e.preventDefault();
                setDraggingSplit(true);
              }}
              onDoubleClick={() => setSplitPct(60)}
              onKeyDown={(e) => {
                const step = e.shiftKey ? 5 : 2;
                if (e.key === "ArrowLeft") setSplitPct((p) => Math.min(72, p + step));
                else if (e.key === "ArrowRight") setSplitPct((p) => Math.max(44, p - step));
              }}
              title="برای تغییر عرض بکشید · دوبار کلیک = بازنشانی · کلید F = تمرکز"
              className={cn(
                "group hidden cursor-col-resize touch-none items-center justify-center rounded-full transition-colors",
                !focusMode && "desk:flex",
                draggingSplit && "bg-violet-400/12"
              )}
            >
              <span
                className={cn(
                  "h-12 w-[2px] rounded-full bg-white/12 transition-colors",
                  "group-hover:bg-violet-400/70",
                  draggingSplit && "bg-violet-400"
                )}
              />
            </div>

            <aside
              data-rail="settings"
              className={cn(
                "min-w-0",
                focusMode && "desk:hidden",
                mobileTab !== "settings" && "hidden desk:block"
              )}
            >
              {settingsSection}
            </aside>
          </div>

          <section
            data-rail="list"
            className={cn(
              "min-w-0",
              focusMode && "desk:hidden",
              mobileTab !== "list" && "hidden desk:block"
            )}
          >
            {listSection}
          </section>
        </div>
      </div>

      {/* W3C APG Markdown Reader & Kit Download Modal */}
      <AnimatePresence>
        {readerOpen && (
          <div
            className="fixed inset-0 z-[105] flex items-center justify-center bg-black/74 p-3 backdrop-blur-md sm:p-6"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setReaderOpen(false);
            }}
          >
            <motion.section
              ref={readerDialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="skills-reader-title"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="flex max-h-[min(90dvh,800px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-violet-400/30 bg-[#090B12] shadow-[0_32px_100px_-24px_rgba(0,0,0,0.96)] focus:outline-none"
            >
              {/* Modal Header */}
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[radial-gradient(100%_150%_at_100%_0%,rgba(157,139,191,0.16),transparent_70%)] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-400/30 bg-violet-500/12 text-violet-300">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="skills-reader-title"
                      className="truncate text-[13.5px] font-bold text-zinc-100"
                    >
                      {activeTitle}
                    </h2>
                    <p className="mt-0.5 truncate text-[10.5px] text-zinc-400">{activeSubTitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReaderOpen(false)}
                  aria-label="بستن پنجره مطالعه سند"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              {/* Modal Toolbar: In-Doc Search + Reader Font Size + Theme + Downloads */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-2.5">
                <div className="flex min-w-[200px] flex-1 items-center gap-2">
                  <div className="max-w-xs flex-1">
                    <SearchField
                      value={modalQ}
                      onChange={setModalQ}
                      placeholder="جستجو درون متن سند..."
                    />
                  </div>
                  {modalQ.trim() && (
                    <>
                      <Badge
                        tone={modalFilteredDoc.matches > 0 ? "accent" : "warn"}
                        className="font-numeric"
                      >
                        {faNum(modalFilteredDoc.matches)} تطبیق
                      </Badge>
                      <button
                        type="button"
                        aria-pressed={modalMatchesOnly}
                        onClick={() => setModalMatchesOnly((v) => !v)}
                        className={cn(
                          "rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors",
                          modalMatchesOnly
                            ? "border-violet-400/50 bg-violet-500/20 text-white"
                            : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
                        )}
                      >
                        {modalMatchesOnly ? "نمایش کامل" : "فقط بخش‌های منطبق"}
                      </button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {/* Reader Font Size inside modal */}
                  <div
                    role="group"
                    aria-label="اندازه فونت مطالعه"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 px-1.5 py-0.5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({ readerSize: Math.max(12, (s.readerSize ?? 14) - 1) })
                      }
                      aria-label="کاهش اندازه قلم"
                      className="rounded px-1.5 py-0.5 text-[11px] font-bold text-zinc-300 hover:bg-white/10 hover:text-white"
                    >
                      A-
                    </button>
                    <span className="font-numeric px-1 text-[10px] text-zinc-400">
                      {faNum(s.readerSize ?? 14)}px
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({ readerSize: Math.min(20, (s.readerSize ?? 14) + 1) })
                      }
                      aria-label="افزایش اندازه قلم"
                      className="rounded px-1.5 py-0.5 text-[11px] font-bold text-zinc-300 hover:bg-white/10 hover:text-white"
                    >
                      A+
                    </button>
                  </div>

                  {/* Reader Surface Theme inside modal */}
                  <div
                    role="group"
                    aria-label="تم صفحه مطالعه"
                    className="inline-flex items-center gap-0.5 rounded-lg border border-white/10 bg-black/40 p-0.5"
                  >
                    {(
                      [
                        { id: "dark", label: "OLED" },
                        { id: "lapis", label: "لاجوردی" },
                        { id: "paper", label: "کاغذی" },
                      ] as const
                    ).map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        aria-pressed={s.readerTheme === th.id}
                        onClick={() => setSettings({ readerTheme: th.id })}
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors",
                          s.readerTheme === th.id
                            ? "bg-violet-500/25 text-white"
                            : "text-zinc-400 hover:text-zinc-200"
                        )}
                      >
                        {th.label}
                      </button>
                    ))}
                  </div>

                  <CopyButton text={fileContent} label="کپی سند" compact />
                  <DownloadButton
                    compact
                    label="دانلود سند"
                    filename={currentFileName}
                    onDownload={downloadCurrentFile}
                  />
                  <DownloadButton
                    compact
                    variant="solid"
                    label="دانلود کیت"
                    filename={`skill-kit-${currentFileName.replace(/\.\w+$/, "")}.zip`}
                    onDownload={downloadCustomizedKit}
                  />
                </div>
              </div>

              {/* Modal Body */}
              <div className="min-h-0 flex-1 overflow-y-auto p-4 studio-scroll">
                {loading ? (
                  <div className="flex items-center justify-center py-20">
                    <Spinner />
                  </div>
                ) : isMarkdownFile ? (
                  <div
                    className={cn(
                      "rounded-2xl border p-5 transition-colors",
                      s.readerTheme === "paper"
                        ? "border-[#D8CEBE] bg-[#F5F0E6] text-[#1A1612] [&_code]:bg-black/10 [&_code]:text-violet-900 [&_h2]:text-[#111] [&_h3]:text-[#222] [&_h4]:text-[#333] [&_p]:text-[#2B251E] [&_strong]:text-black"
                        : s.readerTheme === "lapis"
                          ? "border-sky-400/20 bg-[#081020] text-zinc-100"
                          : "border-white/[0.06] bg-[#07090F] text-zinc-100"
                    )}
                    style={{
                      fontFamily: '"Vazirmatn", sans-serif',
                      fontSize: `${s.readerSize ?? 14}px`,
                      lineHeight: 1.9,
                    }}
                  >
                    <Markdown source={modalFilteredDoc.content || "# سند آماده است"} />
                  </div>
                ) : (
                  <CodeBlock
                    code={modalFilteredDoc.content || fileContent}
                    filename={selectedVaultRow?.fileName}
                    language={selectedVaultRow?.ext || "tsx"}
                    maxLines={480}
                    fontSize={Math.max(11, (s.readerSize ?? 14) - 2)}
                  />
                )}
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

function activeFilename(
  tab: VaultMode,
  vaultRow: VaultFileRow | undefined,
  skill: SkillManifestItem | null,
  brand: BrandDesignManifestItem | null
) {
  if (tab === "vault4000") return vaultRow?.fileName ?? "skill.md";
  if (tab === "skills179") return `${skill?.slug.replace(/\//g, "-") ?? "skill"}.md`;
  return `${brand?.id ?? "brand"}-DESIGN.md`;
}

/** @alias */
export default SkillsStudio;
