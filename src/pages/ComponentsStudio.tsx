import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Code2,
  FileCode2,
  Loader2,
  Package,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { CHUNK_SIZE, REGISTRY_FILES } from "../data/registryFiles";
import {
  ARCHETYPE_META,
  CATEGORY_LABEL_MAP,
  COMPONENT_CATEGORIES,
  COMPONENT_CATALOG,
  DEFAULT_ARCHETYPE_CONTROLS,
  classifyComponentCategory,
  deriveControlOverridesForFile,
  extractComponentDependencies,
  extractComponentProps,
  extractExportedSymbols,
  formatComponentDisplayName,
  getRegistryLicenseNotice,
  resolvePreviewArchetype,
  type ArchetypeControlValues,
  type ComponentCategoryId,
  type PreviewArchetypeId,
} from "../data/componentCatalog";
import { loadAsset, useDebounced, usePersisted } from "../lib/store";
import { saveKit, saveText } from "../lib/download";
import {
  Badge,
  CodeBlock,
  CopyButton,
  Panel,
  SearchField,
  Segmented,
  Slider,
  Toggle,
  cn,
} from "../ui/kit";
import { DownloadButton } from "../ui/DownloadButton";
import { faNum } from "../lib/format";
import { soundEngine } from "../engines/soundEngine";

const RegistryLivePreviews = lazy(() => import("../components/RegistryLivePreviews"));

interface ChunkFile {
  p: string;
  s: number;
  c: string;
}

interface ComponentRow {
  reg: string;
  regLabel: string;
  path: string;
  bytes: number;
  index: number;
  category: ComponentCategoryId;
  display: { title: string; parent: string; fileName: string };
}

interface StudioPersisted {
  regFilter: string;
  catFilter: ComponentCategoryId | "all";
  fontSize: number;
}

const DEFAULT_PERSISTED: StudioPersisted = {
  regFilter: "all",
  catFilter: "all",
  fontSize: 12,
};

const ALL_ROWS: ComponentRow[] = REGISTRY_FILES.flatMap((r) =>
  r.files.map(([path, bytes], idx) => ({
    reg: r.id,
    regLabel: r.label,
    path,
    bytes,
    index: idx,
    category: classifyComponentCategory(path, r.id),
    display: formatComponentDisplayName(path),
  }))
);

const CATEGORY_COUNTS: Record<ComponentCategoryId | "all", number> = (() => {
  const counts: Record<string, number> = { all: ALL_ROWS.length };
  for (const c of COMPONENT_CATEGORIES) counts[c.id] = 0;
  for (const row of ALL_ROWS) counts[row.category] += 1;
  return counts as Record<ComponentCategoryId | "all", number>;
})();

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

/** Bespoke animated SVG emblem for Components Studio header. */
const ComponentStudioLogo: React.FC<{ active?: boolean }> = ({ active = false }) => {
  const reduced = useReducedMotion();
  return (
    <span
      aria-hidden="true"
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-gradient-to-b from-emerald-400/15 via-emerald-500/5 to-transparent shadow-[0_0_24px_-8px_rgba(52,211,153,0.85)]"
    >
      <svg viewBox="0 0 36 36" fill="none" className="h-6 w-6 overflow-visible">
        <motion.rect
          x="6"
          y="6"
          width="11"
          height="11"
          rx="3"
          stroke="#34D399"
          strokeWidth="1.7"
          animate={reduced ? undefined : active ? { x: -1.5, y: -1.5 } : { x: 0, y: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 22 }}
        />
        <motion.rect
          x="19"
          y="6"
          width="11"
          height="11"
          rx="3"
          stroke="#22D3EE"
          strokeWidth="1.7"
          animate={reduced ? undefined : active ? { x: 1.5, y: -1.5 } : { x: 0, y: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 22 }}
        />
        <motion.rect
          x="6"
          y="19"
          width="24"
          height="11"
          rx="3.5"
          stroke="rgba(255,255,255,0.85)"
          strokeWidth="1.7"
          animate={reduced ? undefined : active ? { y: 1.5 } : { y: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 22 }}
        />
      </svg>
    </span>
  );
};

export const ComponentsStudio: React.FC = () => {
  const [raw, set, reset] = usePersisted<StudioPersisted>(
    "studio-components-v2",
    DEFAULT_PERSISTED
  );
  const s = { ...DEFAULT_PERSISTED, ...raw };

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ComponentRow | null>(ALL_ROWS[0] ?? null);
  const [code, setCode] = useState<ChunkFile | null>(null);
  const [loadingCode, setLoadingCode] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [headerHover, setHeaderHover] = useState(false);
  const [mobileTab, setMobileTab] = useState<"stage" | "settings" | "list">("stage");
  const [archetypeOverride, setArchetypeOverride] = useState<PreviewArchetypeId | "auto">("auto");
  const [controls, setControls] = useState<ArchetypeControlValues>(DEFAULT_ARCHETYPE_CONTROLS);
  const [visibleLimit, setVisibleLimit] = useState(120);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const backgroundRef = useRef<HTMLDivElement | null>(null);
  const codeDialogRef = useRef<HTMLElement | null>(null);
  const cache = useRef(new Map<string, ChunkFile[]>());
  const reqId = useRef(0);
  const attemptedKeyRef = useRef<string | null>(null);
  const reduced = useReducedMotion();

  const closeCodeModal = useCallback(() => setCodeOpen(false), []);
  useDialogFocus(codeOpen, codeDialogRef, closeCodeModal);

  useEffect(() => {
    const bg = backgroundRef.current;
    if (!bg || !("inert" in bg)) return;
    bg.inert = codeOpen;
    return () => {
      bg.inert = false;
    };
  }, [codeOpen]);

  const debounced = useDebounced(query, 120);

  const filtered = useMemo(() => {
    const term = debounced.trim().toLowerCase();
    return ALL_ROWS.filter((r) => {
      if (s.regFilter !== "all" && r.reg !== s.regFilter) return false;
      if (s.catFilter !== "all" && r.category !== s.catFilter) return false;
      if (!term) return true;
      return (
        r.path.toLowerCase().includes(term) ||
        r.display.title.toLowerCase().includes(term) ||
        r.regLabel.toLowerCase().includes(term) ||
        CATEGORY_LABEL_MAP[r.category].toLowerCase().includes(term)
      );
    });
  }, [s.regFilter, s.catFilter, debounced]);

  useEffect(() => {
    setVisibleLimit(120);
  }, [s.regFilter, s.catFilter, debounced]);

  const visibleRows = useMemo(() => filtered.slice(0, visibleLimit), [filtered, visibleLimit]);

  const fetchChunk = useCallback(async (reg: string, chunk: number) => {
    const key = `${reg}#${chunk}`;
    const hit = cache.current.get(key);
    if (hit) return hit;
    const data = await loadAsset<ChunkFile[]>(`/regcode/chunks/${reg}/${chunk}.json`);
    cache.current.set(key, data);
    return data;
  }, []);

  const open = useCallback(
    async (row: ComponentRow, openModal: boolean) => {
      attemptedKeyRef.current = `${row.reg}:${row.path}`;
      setSelected(row);
      setArchetypeOverride("auto");
      if (openModal) {
        soundEngine.playTick(1.1);
        setCodeOpen(true);
      }
      const my = ++reqId.current;
      const chunk = Math.floor(row.index / CHUNK_SIZE);
      setLoadingCode(true);
      try {
        const files = await fetchChunk(row.reg, chunk);
        if (my !== reqId.current) return;
        const found = files.find((f) => f.p === row.path) ?? null;
        setCode(found);
        const autoType = resolvePreviewArchetype(row.path, found?.c ?? "", row.reg);
        const overrides = deriveControlOverridesForFile(row.path, autoType);
        setControls((prev) => ({ ...prev, ...overrides }));
      } catch {
        if (my === reqId.current) setCode(null);
      } finally {
        if (my === reqId.current) setLoadingCode(false);
      }
    },
    [fetchChunk]
  );

  // Silent initial load for active file (once per selection key to prevent error retry loops)
  useEffect(() => {
    if (!selected || code || loadingCode) return;
    const key = `${selected.reg}:${selected.path}`;
    if (attemptedKeyRef.current === key) return;
    void open(selected, false);
  }, [selected, code, loadingCode, open]);

  // Keep selected file aligned when filter results change
  useEffect(() => {
    if (filtered.length === 0) return;
    const exists =
      selected && filtered.some((r) => r.reg === selected.reg && r.path === selected.path);
    if (!exists) {
      void open(filtered[0], false);
    }
  }, [filtered, selected, open]);

  const ensureCode = useCallback(
    async (row: ComponentRow | null): Promise<ChunkFile | null> => {
      if (!row) return null;
      if (code && code.p === row.path) return code;
      const files = await fetchChunk(row.reg, Math.floor(row.index / CHUNK_SIZE));
      return files.find((f) => f.p === row.path) ?? null;
    },
    [code, fetchChunk]
  );

  const activeSource = code && selected && code.p === selected.path ? code.c : "";

  const autoArchetype = useMemo<PreviewArchetypeId>(() => {
    if (!selected) return "card-bento";
    return resolvePreviewArchetype(selected.path, activeSource, selected.reg);
  }, [selected, activeSource]);

  const effectiveArchetype = archetypeOverride === "auto" ? autoArchetype : archetypeOverride;

  const deps = useMemo(() => extractComponentDependencies(activeSource), [activeSource]);
  const extractedProps = useMemo(() => extractComponentProps(activeSource), [activeSource]);
  const exportedSymbols = useMemo(() => extractExportedSymbols(activeSource), [activeSource]);

  const catalogHighlight = useMemo(() => {
    if (!selected) return null;
    const stem = selected.display.fileName.replace(/\.[^.]+$/, "").toLowerCase();
    return (
      COMPONENT_CATALOG.find((c) => c.id.includes(stem) || c.archetype === effectiveArchetype) ??
      null
    );
  }, [selected, effectiveArchetype]);

  const licenseNotice = selected ? getRegistryLicenseNotice(selected.reg) : null;

  const downloadFile = useCallback(async () => {
    const file = await ensureCode(selected);
    if (!file) return false;
    const name = file.p.split("/").pop() ?? "component.tsx";
    saveText(file.c, name, file.p.endsWith(".tsx") ? "text/typescript" : "text/plain");
    return true;
  }, [ensureCode, selected]);

  const downloadKit = useCallback(async () => {
    const file = await ensureCode(selected);
    if (!file || !selected) return false;
    const name = file.p.split("/").pop() ?? "component.tsx";
    const base = name.replace(/\.\w+$/, "");
    return saveKit(`rtl-motion-${base}`, [
      { name, content: file.c },
      {
        name: "README.md",
        content: `# ${selected.display.title}\n\n- رجیستری: ${selected.regLabel} (\`${selected.reg}\`)\n- مسیر: \`${file.p}\`\n${deps.installCommand ? `- نصب وابستگی‌ها: \`${deps.installCommand}\`\n` : ""}`,
      },
    ]);
  }, [ensureCode, selected, deps.installCommand]);

  const downloadRegistry = useCallback(async () => {
    const targetReg = s.regFilter === "all" ? REGISTRY_FILES[0]?.id : s.regFilter;
    const reg = REGISTRY_FILES.find((r) => r.id === targetReg);
    if (!reg) return false;
    const files: { name: string; content: string }[] = [];
    for (let i = 0; i < reg.chunks; i++) {
      const chunk = await fetchChunk(reg.id, i);
      for (const f of chunk) files.push({ name: `${reg.id}/${f.p}`, content: f.c });
    }
    if (files.length === 0) return false;
    return saveKit(`rtl-motion-registry-${reg.id}`, [
      ...files,
      {
        name: "README.md",
        content: `# ${reg.label} (${reg.id})\n\n${faNum(files.length)} فایل کامپوننت تصفیه‌شده.\n`,
      },
    ]);
  }, [s.regFilter, fetchChunk]);

  /* 3D Coverflow Depth on Horizontal Carousel */
  const syncHorizontalDepth = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>("[data-carousel-card]");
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
      if (r.right < containerRect.left - 90 || r.left > containerRect.right + 90) {
        card.style.transform = "";
        card.style.opacity = "";
        continue;
      }
      const cardCenter = r.left + r.width / 2;
      const dist = Math.min(1, Math.abs(cardCenter - center) / halfW);
      const scale = (1 - dist * 0.12).toFixed(3);
      const opacity = (1 - dist * 0.38).toFixed(3);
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
  }, [visibleRows, syncHorizontalDepth]);

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (visibleRows.length === 0) return;
    let nextIdx = -1;
    // RTL inversion: ArrowLeft advances to next card, ArrowRight moves to previous card
    if (e.key === "ArrowLeft") nextIdx = Math.min(visibleRows.length - 1, idx + 1);
    else if (e.key === "ArrowRight") nextIdx = Math.max(0, idx - 1);
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = visibleRows.length - 1;
    if (nextIdx === -1) return;
    e.preventDefault();
    const target = visibleRows[nextIdx];
    if (!target) return;
    void open(target, false);
    const btn = scrollerRef.current?.querySelector<HTMLButtonElement>(
      `[data-card-btn="${nextIdx}"]`
    );
    btn?.focus();
    btn?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  const patchControls = (patch: Partial<ArchetypeControlValues>) =>
    setControls((prev) => ({ ...prev, ...patch }));

  /* ------------------------------------------------------------------ rails */

  const archetypeMeta = ARCHETYPE_META[effectiveArchetype];

  const stage = (
    <Panel
      padded={false}
      className="flex flex-col overflow-hidden rounded-[24px] border-white/[0.11] bg-gradient-to-b from-[#0E131B]/95 to-[#05060A]/98 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,255,255,0.06)] desk:h-full"
    >
      {/* Contextual Header & Archetype Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.07] px-4 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate font-mono text-[13.5px] font-bold text-white" dir="ltr">
              <bdi dir="ltr">{selected ? selected.display.title : "component.tsx"}</bdi>
            </h2>
            {selected && <Badge tone="accent">{selected.regLabel}</Badge>}
            {selected && <Badge tone="neutral">{CATEGORY_LABEL_MAP[selected.category]}</Badge>}
            <Badge tone="success">{archetypeMeta.labelFa}</Badge>
          </div>
          <p className="mt-1 truncate text-[11px] text-zinc-400">
            {catalogHighlight ? catalogHighlight.descriptionFa : archetypeMeta.descFa}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <select
            value={archetypeOverride}
            onChange={(e) => {
              soundEngine.playTick(1);
              setArchetypeOverride(e.target.value as PreviewArchetypeId | "auto");
            }}
            aria-label="انتخاب الگوی پیش‌نمایش زنده"
            className="rounded-xl border border-white/12 bg-[#070A11] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 outline-none focus:border-emerald-400"
          >
            <option value="auto" className="bg-[#0B0D14]">
              تشخیص خودکار ({ARCHETYPE_META[autoArchetype].labelFa})
            </option>
            {(Object.keys(ARCHETYPE_META) as PreviewArchetypeId[]).map((id) => (
              <option key={id} value={id} className="bg-[#0B0D14]">
                {ARCHETYPE_META[id].labelFa}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Non-intrusive React Bits Commons Clause notice */}
      {licenseNotice && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/20 bg-amber-400/[0.06] px-4 py-1.5 text-[10.5px] text-amber-200">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>{licenseNotice.badge}</span>
          </span>
          <span className="text-amber-200/80">{licenseNotice.note}</span>
        </div>
      )}

      {/* Adaptive Interactive Preview Canvas */}
      <div className="relative flex min-h-[275px] flex-1 items-center justify-center bg-[#05060A] bg-engineering-dots p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(52,211,153,0.08),transparent_62%)]"
        />
        <Suspense
          fallback={
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
              <span>در حال بارگذاری پیش‌نمایش تعاملی…</span>
            </div>
          }
        >
          <div className="relative z-10 flex w-full justify-center">
            <RegistryLivePreviews
              archetype={effectiveArchetype}
              filePath={selected?.path ?? ""}
              displayTitle={selected?.display.title ?? "Component"}
              registryLabel={selected?.regLabel ?? "Registry"}
              controls={controls}
              deps={deps}
              extractedProps={extractedProps}
              exportedSymbols={exportedSymbols}
              rawCode={activeSource}
            />
          </div>
        </Suspense>
      </div>
    </Panel>
  );

  const settings = (
    <div className="space-y-3">
      {/* Dynamic Category-Specific Props Panel */}
      <Panel
        title={`پراپس تعاملی: ${archetypeMeta.labelFa}`}
        subtitle="کنترل‌های متناسب با الگوی همین کامپوننت"
        padded={false}
      >
        <div className="space-y-3 p-3.5">
          {effectiveArchetype === "kinetic-text" && (
            <>
              <label className="block">
                <span className="mb-1 block text-[11px] text-zinc-400">متن نمایشی فارسی</span>
                <input
                  value={controls.textSample}
                  onChange={(e) => patchControls({ textSample: e.target.value })}
                  className="w-full rounded-xl border border-white/12 bg-[#070910] px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-emerald-400"
                />
              </label>
              <Segmented
                size="sm"
                value={controls.textVariant}
                onChange={(textVariant) => patchControls({ textVariant })}
                options={[
                  { value: "typing", label: "تایپ" },
                  { value: "morphing", label: "مورف" },
                  { value: "shimmer", label: "درخشش" },
                  { value: "counter", label: "شمارنده" },
                ]}
              />
              <Slider
                label="سرعت انیمیشن"
                value={controls.textSpeed}
                min={0.4}
                max={2}
                step={0.1}
                unit="x"
                onChange={(textSpeed) => patchControls({ textSpeed })}
              />
            </>
          )}

          {effectiveArchetype === "button-interactive" && (
            <>
              <label className="block">
                <span className="mb-1 block text-[11px] text-zinc-400">متن دکمه</span>
                <input
                  value={controls.buttonLabel}
                  onChange={(e) => patchControls({ buttonLabel: e.target.value })}
                  className="w-full rounded-xl border border-white/12 bg-[#070910] px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-emerald-400"
                />
              </label>
              <Segmented
                size="sm"
                value={controls.buttonVariant}
                onChange={(buttonVariant) => patchControls({ buttonVariant })}
                options={[
                  { value: "solid", label: "پر" },
                  { value: "glass", label: "شیشه‌ای" },
                  { value: "glow", label: "لبه نورانی" },
                ]}
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Toggle
                  label="جذب مغناطیسی"
                  checked={controls.magneticEnabled}
                  onChange={(magneticEnabled) => patchControls({ magneticEnabled })}
                />
                <Toggle
                  label="موج کلیک (Ripple)"
                  checked={controls.rippleEnabled}
                  onChange={(rippleEnabled) => patchControls({ rippleEnabled })}
                />
              </div>
            </>
          )}

          {effectiveArchetype === "card-bento" && (
            <>
              <Slider
                label="زاویه چرخش سه‌بعدی"
                value={controls.tiltAngle}
                min={0}
                max={20}
                step={1}
                unit="°"
                onChange={(tiltAngle) => patchControls({ tiltAngle })}
              />
              <Segmented
                size="sm"
                value={String(controls.bentoCols)}
                onChange={(v) => patchControls({ bentoCols: Number(v) as 1 | 2 | 3 })}
                options={[
                  { value: "1", label: "۱ کارت" },
                  { value: "2", label: "۲ کارت" },
                  { value: "3", label: "۳ کارت" },
                ]}
              />
              <Toggle
                label="پرتو نوری رهگیر موس"
                checked={controls.spotlightEnabled}
                onChange={(spotlightEnabled) => patchControls({ spotlightEnabled })}
              />
            </>
          )}

          {effectiveArchetype === "bank-card-3d" && (
            <>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: "بلوبانک", pan: "6219861940285519" },
                  { label: "بانک ملت", pan: "6104337812345678" },
                  { label: "پاسارگاد", pan: "5022291098765432" },
                ].map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => patchControls({ cardPan: b.pan })}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition-colors",
                      controls.cardPan === b.pan
                        ? "border-emerald-400/55 bg-emerald-400/15 text-white"
                        : "border-white/10 bg-white/[0.02] text-zinc-400 hover:text-white"
                    )}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              <Slider
                label="زاویه چرخش کارت"
                value={controls.tiltAngle}
                min={0}
                max={20}
                step={1}
                unit="°"
                onChange={(tiltAngle) => patchControls({ tiltAngle })}
              />
              <Toggle
                label="نمایش وضعیت Luhn و شتاب"
                checked={controls.showLuhnBadge}
                onChange={(showLuhnBadge) => patchControls({ showLuhnBadge })}
              />
            </>
          )}

          {effectiveArchetype === "nav-dock" && (
            <>
              <Segmented
                size="sm"
                value={controls.navVariant}
                onChange={(navVariant) => patchControls({ navVariant })}
                options={[
                  { value: "dock", label: "داک مغناطیسی" },
                  { value: "tabs", label: "تب‌های فنری" },
                  { value: "pinned", label: "فهرست پین" },
                ]}
              />
              <Slider
                label="تعداد آیتم‌ها"
                value={controls.navItemsCount}
                min={3}
                max={6}
                step={1}
                onChange={(navItemsCount) => patchControls({ navItemsCount })}
              />
              <Slider
                label="بزرگ‌نمایی هاور"
                value={controls.navMagnify}
                min={1.1}
                max={1.7}
                step={0.05}
                unit="x"
                onChange={(navMagnify) => patchControls({ navMagnify })}
              />
            </>
          )}

          {effectiveArchetype === "modal-drawer" && (
            <>
              <Segmented
                size="sm"
                value={controls.overlayVariant}
                onChange={(overlayVariant) => patchControls({ overlayVariant })}
                options={[
                  { value: "modal", label: "مدال" },
                  { value: "drawer", label: "کشو (Drawer)" },
                  { value: "popover", label: "پاپ‌اور" },
                ]}
              />
              <Toggle
                label="تاری پس‌زمینه (Backdrop Blur)"
                checked={controls.overlayBlur}
                onChange={(overlayBlur) => patchControls({ overlayBlur })}
              />
            </>
          )}

          {effectiveArchetype === "form-otp-input" && (
            <>
              <Segmented
                size="sm"
                value={controls.formVariant}
                onChange={(formVariant) => patchControls({ formVariant })}
                options={[
                  { value: "otp", label: "کد OTP" },
                  { value: "slider", label: "اسلایدر" },
                  { value: "switch", label: "سوییچ" },
                  { value: "color", label: "انتخاب رنگ" },
                ]}
              />
              {controls.formVariant === "otp" && (
                <>
                  <Segmented
                    size="sm"
                    value={String(controls.otpLength)}
                    onChange={(v) => patchControls({ otpLength: Number(v) as 4 | 5 | 6 })}
                    options={[
                      { value: "4", label: "۴ رقم" },
                      { value: "5", label: "۵ رقم" },
                      { value: "6", label: "۶ رقم" },
                    ]}
                  />
                  <Toggle
                    label="نمایش ارقام فارسی (با ایزوله LTR)"
                    checked={controls.persianDigits}
                    onChange={(persianDigits) => patchControls({ persianDigits })}
                  />
                </>
              )}
            </>
          )}

          {effectiveArchetype === "calendar-date" && (
            <div className="space-y-2">
              <Toggle
                label="انتخاب بازه زمانی (Range)"
                checked={controls.calendarRangeMode}
                onChange={(calendarRangeMode) => patchControls({ calendarRangeMode })}
              />
              <Toggle
                label="تفکیک تعطیلات و جمعه‌ها"
                checked={controls.showHolidays}
                onChange={(showHolidays) => patchControls({ showHolidays })}
              />
            </div>
          )}

          {effectiveArchetype === "dashboard-table-chart" && (
            <>
              <Segmented
                size="sm"
                value={controls.chartMode}
                onChange={(chartMode) => patchControls({ chartMode })}
                options={[
                  { value: "table", label: "جدول مرتب‌شونده" },
                  { value: "bars", label: "نمودار میله‌ای" },
                  { value: "spark", label: "اسپارک‌لاین" },
                ]}
              />
              <Toggle
                label="نمایش نمودار روند بالای جدول"
                checked={controls.showSparkline}
                onChange={(showSparkline) => patchControls({ showSparkline })}
              />
            </>
          )}

          {effectiveArchetype === "ai-chat-ui" && (
            <>
              <Segmented
                size="sm"
                value={controls.aiVariant}
                onChange={(aiVariant) => patchControls({ aiVariant })}
                options={[
                  { value: "reasoning", label: "زنجیره استدلال" },
                  { value: "composer", label: "پرامپت کامپوزر" },
                  { value: "tool-approval", label: "تایید ابزار" },
                ]}
              />
              <Toggle
                label="نمایش شمارشگر توکن"
                checked={controls.showTokenMeter}
                onChange={(showTokenMeter) => patchControls({ showTokenMeter })}
              />
            </>
          )}

          {effectiveArchetype === "device-mockup" && (
            <>
              <Segmented
                size="sm"
                value={controls.deviceVariant}
                onChange={(deviceVariant) => patchControls({ deviceVariant })}
                options={[
                  { value: "keyboard", label: "کیبورد" },
                  { value: "iphone-island", label: "آیفون و جزیره" },
                  { value: "macbook", label: "مک‌بوک" },
                ]}
              />
              <Toggle
                label="صدای فیدبک کلیدها"
                checked={controls.soundFeedback}
                onChange={(soundFeedback) => patchControls({ soundFeedback })}
              />
            </>
          )}

          {effectiveArchetype === "background-canvas" && (
            <>
              <Segmented
                size="sm"
                value={controls.bgVariant}
                onChange={(bgVariant) => patchControls({ bgVariant })}
                options={[
                  { value: "particles", label: "ذرات" },
                  { value: "aurora", label: "شفق" },
                  { value: "dot-grid", label: "گرید نقطه‌ای" },
                  { value: "waves", label: "امواج" },
                ]}
              />
              <div className="grid grid-cols-2 gap-3">
                <Slider
                  label="تراکم"
                  value={controls.bgDensity}
                  min={15}
                  max={60}
                  step={5}
                  onChange={(bgDensity) => patchControls({ bgDensity })}
                />
                <Slider
                  label="سرعت"
                  value={controls.bgSpeed}
                  min={0.4}
                  max={2}
                  step={0.1}
                  unit="x"
                  onChange={(bgSpeed) => patchControls({ bgSpeed })}
                />
              </div>
              <Toggle
                label="تعامل نشانگر موس"
                checked={controls.bgInteractive}
                onChange={(bgInteractive) => patchControls({ bgInteractive })}
              />
            </>
          )}

          {effectiveArchetype === "billing-cta-block" && (
            <>
              <Segmented
                size="sm"
                value={controls.blockVariant}
                onChange={(blockVariant) => patchControls({ blockVariant })}
                options={[
                  { value: "pricing", label: "جدول تعرفه" },
                  { value: "cta", label: "فراخوان CTA" },
                  { value: "invoice", label: "صورتحساب" },
                ]}
              />
              <Segmented
                size="sm"
                value={controls.billingCycle}
                onChange={(billingCycle) => patchControls({ billingCycle })}
                options={[
                  { value: "monthly", label: "ماهانه" },
                  { value: "yearly", label: "سالانه (۲۰٪ تخفیف)" },
                ]}
              />
              <Toggle
                label="نشان طرح محبوب"
                checked={controls.highlightPopular}
                onChange={(highlightPopular) => patchControls({ highlightPopular })}
              />
            </>
          )}

          {effectiveArchetype === "code-anatomy-live" && (
            <p className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 text-[11px] leading-relaxed text-zinc-400">
              این فایل یک هوک یا ماژول منطقی است؛ آناتومی Props، نمادهای خروجی و وابستگی‌های آن در
              صحنه سمت راست قابل بررسی است.
            </p>
          )}

          <div className="border-t border-white/[0.07] pt-2.5">
            <Segmented
              size="sm"
              className="w-full"
              value={controls.dirMode}
              onChange={(dirMode) => patchControls({ dirMode })}
              options={[
                { value: "rtl", label: "چیدمان RTL (فارسی)" },
                { value: "ltr", label: "چیدمان LTR (تست)" },
              ]}
            />
          </div>
        </div>
      </Panel>

      {/* Extracted Real Props & npm i Dependencies Card */}
      <Panel
        title="آناتومی Props و نصب پکیج‌ها"
        subtitle="استخراج خودکار از سورس واقعی TSX"
        padded={false}
      >
        <div className="space-y-3 p-3.5">
          {deps.installCommand ? (
            <div className="rounded-xl border border-emerald-400/25 bg-[#06090F] p-2.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                  <Package className="h-3.5 w-3.5" />
                  <span>دستور نصب پکیج‌های واقعی</span>
                </span>
                <CopyButton text={deps.installCommand} label="کپی npm i" compact />
              </div>
              <pre
                dir="ltr"
                className="overflow-x-auto rounded-lg bg-black/50 px-2.5 py-1.5 font-mono text-[10.5px] text-zinc-200"
              >
                {deps.installCommand}
              </pre>
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[11px] text-zinc-400">
              بدون پکیج npm خارجی اضافه (صرفاً React / Tailwind)
            </div>
          )}

          {extractedProps.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-zinc-300">
                پراپس‌های استخراج‌شده ({faNum(extractedProps.length)})
              </div>
              <div className="max-h-[120px] space-y-1 overflow-y-auto pe-1 studio-scroll" dir="ltr">
                {extractedProps.map((prop) => (
                  <div
                    key={prop.name}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1 font-mono text-[10.5px]"
                  >
                    <span className="font-semibold text-emerald-300">
                      {prop.name}
                      {!prop.required && "?"}
                    </span>
                    <span className="truncate text-zinc-400">{prop.type}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selected && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <DownloadButton
                label="دانلود فایل"
                filename={selected.display.fileName}
                onDownload={downloadFile}
                className="w-full justify-center"
              />
              <DownloadButton
                label="دانلود کیت ZIP"
                filename={`rtl-motion-${selected.display.fileName.replace(/\.\w+$/, "")}.zip`}
                onDownload={downloadKit}
                variant="solid"
                className="w-full justify-center"
              />
            </div>
          )}
        </div>
      </Panel>
    </div>
  );

  /* Bottom Horizontal 3D Card Carousel */
  const list = (
    <Panel
      title="مرورگر کامپوننت‌های رجیستری"
      padded={false}
      actions={
        <Badge tone="accent" className="font-numeric">
          {filtered.length === ALL_ROWS.length
            ? `${faNum(ALL_ROWS.length)} کامپوننت`
            : `${faNum(filtered.length)} از ${faNum(ALL_ROWS.length)}`}
        </Badge>
      }
      className="overflow-hidden rounded-[22px]"
    >
      <div className="space-y-2.5 p-3">
        {/* Search + 9 Category Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="w-full sm:w-64">
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="جستجو (keyboard, dock, pricing…)"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => set({ catFilter: "all" })}
              aria-pressed={s.catFilter === "all"}
              className={cn(
                "rounded-xl border px-2.5 py-1 text-[10.5px] font-semibold transition-colors",
                s.catFilter === "all"
                  ? "border-emerald-400/55 bg-emerald-400/18 text-white"
                  : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
              )}
            >
              همه دسته‌ها{" "}
              <span className="font-numeric ms-1 opacity-65">{faNum(CATEGORY_COUNTS.all)}</span>
            </button>
            {COMPONENT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => set({ catFilter: cat.id })}
                aria-pressed={s.catFilter === cat.id}
                className={cn(
                  "rounded-xl border px-2.5 py-1 text-[10.5px] font-medium transition-colors",
                  s.catFilter === cat.id
                    ? "border-emerald-400/55 bg-emerald-400/18 text-white"
                    : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                )}
              >
                {cat.labelFa}{" "}
                <span className="font-numeric ms-1 opacity-60">
                  {faNum(CATEGORY_COUNTS[cat.id])}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 12 Registry Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 studio-scroll">
          <button
            type="button"
            onClick={() => set({ regFilter: "all" })}
            aria-pressed={s.regFilter === "all"}
            className={cn(
              "shrink-0 rounded-lg border px-2.5 py-1 text-[10.5px] font-semibold transition-colors",
              s.regFilter === "all"
                ? "border-cyan-400/55 bg-cyan-400/15 text-cyan-200"
                : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
            )}
          >
            همه ۱۲ رجیستری
          </button>
          {REGISTRY_FILES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => set({ regFilter: r.id })}
              aria-pressed={s.regFilter === r.id}
              className={cn(
                "shrink-0 rounded-lg border px-2.5 py-1 text-[10.5px] font-medium transition-colors",
                s.regFilter === r.id
                  ? "border-cyan-400/55 bg-cyan-400/15 text-cyan-200"
                  : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
              )}
            >
              <span>{r.label}</span>
              <span className="font-numeric ms-1.5 opacity-60">{faNum(r.totalFiles)}</span>
            </button>
          ))}
        </div>

        {/* Horizontal 3D Card Carousel */}
        <div role="region" aria-roledescription="carousel" aria-label="کاروسل کامپوننت‌های رجیستری">
          <p className="sr-only" aria-live="polite">
            {selected
              ? `کامپوننت انتخاب‌شده: ${selected.display.title} از ${selected.regLabel}، دسته ${CATEGORY_LABEL_MAP[selected.category]}`
              : "هیچ کامپوننتی انتخاب نشده است"}
          </p>

          {visibleRows.length > 0 ? (
            <div
              ref={scrollerRef}
              dir="rtl"
              aria-label="فهرست افقی کامپوننت‌ها؛ با کلیدهای جهت‌نما پیمایش کنید"
              className="flex snap-x snap-mandatory items-center gap-2.5 overflow-x-auto px-6 py-2 studio-scroll"
              style={{
                scrollbarGutter: "stable",
                maskImage:
                  "linear-gradient(to right, transparent, #000 28px, #000 calc(100% - 28px), transparent)",
              }}
            >
              {visibleRows.map((row, idx) => {
                const active = selected?.reg === row.reg && selected?.path === row.path;
                return (
                  <div
                    key={`${row.reg}/${row.path}`}
                    data-carousel-card
                    className={cn(
                      "group relative flex h-[84px] w-[214px] min-w-[214px] shrink-0 snap-center flex-col justify-between rounded-2xl border p-2.5 transition-colors duration-200 will-change-transform",
                      active
                        ? "border-emerald-400/70 bg-gradient-to-b from-emerald-400/[0.16] to-[#0A0C12] shadow-[0_14px_34px_-14px_rgba(52,211,153,0.75)]"
                        : "border-white/[0.08] bg-[#0B0E16]/85 hover:border-white/25 hover:bg-white/[0.05]"
                    )}
                  >
                    <button
                      type="button"
                      data-card-btn={idx}
                      onKeyDown={(e) => handleCardKeyDown(e, idx)}
                      onClick={() => {
                        soundEngine.playTick(1);
                        void open(row, false);
                      }}
                      className="flex min-w-0 flex-1 flex-col items-start justify-between text-start focus:outline-none"
                    >
                      <span
                        dir="ltr"
                        className="line-clamp-1 w-full pe-7 font-mono text-[11.5px] font-bold text-zinc-100 group-hover:text-white"
                      >
                        <bdi dir="ltr">{row.display.title}</bdi>
                      </span>
                      <span className="line-clamp-1 w-full text-[10px] text-zinc-400">
                        {row.regLabel} · {CATEGORY_LABEL_MAP[row.category]}
                      </span>
                      <span className="font-numeric text-[9.5px] text-emerald-300/85">
                        {faNum((row.bytes / 1024).toFixed(1))} KB
                      </span>
                    </button>

                    <button
                      type="button"
                      data-file-row
                      onClick={() => void open(row, true)}
                      aria-label={`سورس TSX ${row.display.title}`}
                      title="مشاهده سورس TSX"
                      className="absolute end-2 top-2 flex h-6 w-6 items-center justify-center rounded-lg border border-white/12 bg-black/50 text-zinc-300 transition-colors hover:border-emerald-400/60 hover:text-emerald-300"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                    </button>

                    {active && (
                      <span className="pointer-events-none absolute inset-x-4 bottom-0 h-[2px] rounded-full bg-emerald-400" />
                    )}
                  </div>
                );
              })}

              {filtered.length > visibleLimit && (
                <button
                  type="button"
                  onClick={() => setVisibleLimit((v) => v + 120)}
                  className="flex h-[84px] shrink-0 snap-center flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-emerald-400/40 bg-emerald-400/[0.06] px-5 text-xs font-bold text-emerald-300 hover:bg-emerald-400/15"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    نمایش {faNum(Math.min(120, filtered.length - visibleLimit))} مورد دیگر
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-[11px] text-zinc-500">
              <Search className="h-5 w-5" />
              <span>کامپوننتی با این فیلتر پیدا نشد</span>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );

  return (
    <div className="flex min-h-0 flex-col gap-3 desk:h-full">
      <div ref={backgroundRef} className="flex min-h-0 flex-1 flex-col gap-3">
        {/* Clean Header with Bespoke SVG Logo & Top TSX Source Modal Button */}
        <header
          onMouseEnter={() => setHeaderHover(true)}
          onMouseLeave={() => setHeaderHover(false)}
          className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-gradient-to-l from-[#0B1412]/92 via-[#090B13]/92 to-[#0A0C14]/92 px-4 py-2.5 shadow-[0_12px_36px_-22px_rgba(52,211,153,0.45)] backdrop-blur-xl"
        >
          <div className="flex min-w-0 items-center gap-3">
            <ComponentStudioLogo active={headerHover} />
            <h1 className="font-hasti truncate text-[20px] font-extrabold leading-snug text-white sm:text-[24px]">
              کارگاه کامپوننت‌های تصفیه‌شده
            </h1>
          </div>

          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileHover={reduced ? undefined : { y: -2 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={() => {
                soundEngine.playTick(1);
                setCodeOpen(true);
              }}
              className="group flex h-9 items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-400/14 px-3.5 text-[11.5px] font-bold text-emerald-300 transition-colors hover:border-emerald-300 hover:bg-emerald-400/22 hover:text-white"
            >
              <Code2 className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-12" />
              <span>سورس کامل (TSX)</span>
            </motion.button>

            <DownloadButton
              label="دانلود کل رجیستری"
              onDownload={downloadRegistry}
              variant="outline"
            />

            <motion.button
              type="button"
              whileHover={reduced ? undefined : { rotate: -180 }}
              whileTap={reduced ? undefined : { scale: 0.9 }}
              transition={{ type: "spring", stiffness: 320, damping: 20 }}
              onClick={() => {
                reset();
                setQuery("");
                setArchetypeOverride("auto");
                setControls(DEFAULT_ARCHETYPE_CONTROLS);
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

        {/* Mobile Tab Sheet Bar */}
        <nav
          aria-label="پنل‌های استودیو"
          className="sticky top-14 z-20 flex shrink-0 items-center gap-1 rounded-2xl border border-white/[0.09] bg-[#090B12]/95 p-1 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.95)] backdrop-blur-xl lg:top-2 desk:hidden"
        >
          {[
            { id: "stage", label: "پیش‌نمایش" },
            { id: "settings", label: "پراپس و نصب" },
            { id: "list", label: "کامپوننت‌ها" },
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

        {/* Middle Stage + Settings + Bottom Horizontal 3D Carousel */}
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto studio-scroll">
          <div className="grid grid-cols-1 gap-3 desk:grid-cols-12">
            <section
              data-rail="stage"
              className={cn(
                "min-w-0 desk:col-span-7",
                mobileTab !== "stage" && "hidden desk:block"
              )}
            >
              {stage}
            </section>

            <aside
              data-rail="settings"
              className={cn(
                "min-w-0 desk:col-span-5",
                mobileTab !== "settings" && "hidden desk:block"
              )}
            >
              {settings}
            </aside>
          </div>

          <section
            data-rail="list"
            className={cn("min-w-0", mobileTab !== "list" && "hidden desk:block")}
          >
            {list}
          </section>
        </div>
      </div>

      {/* W3C APG Top Source Code Viewer Modal */}
      <AnimatePresence>
        {codeOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/72 p-3 backdrop-blur-md sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setCodeOpen(false);
            }}
          >
            <motion.section
              ref={codeDialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="cmp-code-title"
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="flex max-h-[min(88dvh,780px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-emerald-400/30 bg-[#090B12] shadow-[0_32px_100px_-24px_rgba(0,0,0,0.96)] focus:outline-none"
            >
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[radial-gradient(100%_150%_at_100%_0%,rgba(52,211,153,0.14),transparent_70%)] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-400/10 text-emerald-400">
                    <FileCode2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="cmp-code-title"
                      className="truncate font-mono text-[13px] font-bold text-zinc-100"
                      dir="ltr"
                    >
                      {selected ? selected.path : "انتخاب فایل از کاروسل"}
                    </h2>
                    <p className="mt-0.5 text-[10.5px] text-zinc-400">
                      {selected
                        ? `رجیستری: ${selected.regLabel} · حجم: ${faNum(selected.bytes)} بایت`
                        : "ابتدا فایلی را از کاروسل پایین انتخاب کنید"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCodeOpen(false)}
                  aria-label="بستن پنجره کد"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              {selected && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    {code && <CopyButton text={code.c} label="کپی سورس" />}
                    <DownloadButton
                      compact
                      label="دانلود فایل"
                      filename={selected.display.fileName}
                      onDownload={downloadFile}
                    />
                  </div>
                  <DownloadButton
                    compact
                    variant="solid"
                    label="دانلود کیت ZIP"
                    filename={`rtl-motion-${selected.display.fileName.replace(/\.\w+$/, "")}.zip`}
                    onDownload={downloadKit}
                  />
                </div>
              )}

              <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 studio-scroll">
                {selected && loadingCode && (
                  <div className="flex flex-col items-center gap-2 py-16 text-zinc-400">
                    <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
                    <span className="text-[11px]">در حال بارگذاری سورس کامپوننت…</span>
                  </div>
                )}

                {selected && !loadingCode && code && (
                  <div data-testid="code-panel">
                    <CodeBlock
                      code={code.c}
                      filename={selected.display.fileName}
                      language={selected.path.endsWith(".tsx") ? "tsx" : "ts"}
                      maxLines={420}
                      showCopy={false}
                      fontSize={s.fontSize}
                    />
                  </div>
                )}

                {selected && !loadingCode && !code && (
                  <div className="flex flex-col items-center gap-3 py-14 text-center">
                    <p className="text-xs text-zinc-400">بارگذاری سورس فایل با خطا مواجه شد.</p>
                    <button
                      type="button"
                      onClick={() => void open(selected, true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-400/12 px-3.5 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-400/20"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>تلاش مجدد</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

/** @alias */
export default ComponentsStudio;
