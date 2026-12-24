import { publicUrl } from "./base";

type DevicePerfTier = "ultra" | "balanced" | "lite";

export interface PreloaderState {
  tier: DevicePerfTier;
  tierLabelFa: string;
  stageFa: string;
  loaded: number;
  total: number;
  percent: number;
  ready: boolean;
}

interface NetworkInformationLike {
  effectiveType?: string;
  saveData?: boolean;
}

interface NavigatorPerfLike extends Navigator {
  deviceMemory?: number;
  connection?: NetworkInformationLike;
}

const TIER_LABELS: Record<DevicePerfTier, string> = {
  ultra: "پروفایل روان دسکتاپ",
  balanced: "پروفایل متعادل",
  lite: "پروفایل سبک دستگاه",
};

/** Inspects real RAM, CPU core count, network speed, and viewport to pick the lightest safe preload profile. */
function detectDevicePerfTier(): DevicePerfTier {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return "balanced";
  }

  const nav = navigator as NavigatorPerfLike;
  const memory = typeof nav.deviceMemory === "number" ? nav.deviceMemory : undefined;
  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : undefined;
  const effectiveType = nav.connection?.effectiveType ?? "";
  const saveData = Boolean(nav.connection?.saveData);
  const reduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmallMobile =
    typeof window.matchMedia === "function" && window.matchMedia("(max-width: 639px)").matches;

  if (
    saveData ||
    effectiveType === "slow-2g" ||
    effectiveType === "2g" ||
    effectiveType === "3g" ||
    (memory !== undefined && memory <= 3) ||
    (cores !== undefined && cores <= 2)
  ) {
    return "lite";
  }

  if (
    !reduced &&
    !isSmallMobile &&
    (memory === undefined || memory >= 8) &&
    (cores === undefined || cores >= 6)
  ) {
    return "ultra";
  }

  return "balanced";
}

/** Stamps the detected hardware tier onto <html> so CSS can gently tune blur/paint cost without losing visuals. */
export function applyDevicePerfTier(): DevicePerfTier {
  const tier = detectDevicePerfTier();
  if (typeof document !== "undefined") {
    document.documentElement.dataset.perfTier = tier;
  }
  return tier;
}

interface PreloadTask {
  stageFa: string;
  run: () => Promise<void>;
}

async function warmImage(relPath: string): Promise<void> {
  if (typeof Image === "undefined") return;
  const url = publicUrl(relPath);
  await new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    const done = () => resolve();
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().then(done, done);
      } else {
        done();
      }
    };
    img.onerror = done;
    img.src = url;
    window.setTimeout(done, 4500);
  });
}

async function warmFont(family: string, weight = "400"): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await Promise.race([
      document.fonts.load(`${weight} 16px "${family}"`).then(() => undefined),
      new Promise<void>((resolve) => window.setTimeout(resolve, 3500)),
    ]);
  } catch {
    /* ignore unsupported font load failures */
  }
}

async function warmChunk(loader: () => Promise<unknown>): Promise<void> {
  try {
    await loader();
  } catch {
    /* chunk retries naturally on navigation */
  }
}

function buildCriticalTasks(tier: DevicePerfTier): PreloadTask[] {
  const tasks: PreloadTask[] = [
    {
      stageFa: "آماده‌سازی تصویر کیهانی ورود",
      run: () => warmImage("/backgrounds/nebula-lapis-gold.jpg"),
    },
    {
      stageFa: "بارگذاری فونت‌های اصلی فارسی",
      run: async () => {
        await Promise.all([
          warmFont("Vazirmatn", "400"),
          warmFont("Hasti", "900"),
          warmFont("IranNastaliq", "400"),
        ]);
      },
    },
    {
      stageFa: "آماده‌سازی صفحه اصلی",
      run: () => warmChunk(() => import("../pages/Landing")),
    },
  ];

  if (tier !== "lite") {
    tasks.push({
      stageFa: "آماده‌سازی داشبورد و فونت‌های نمایشی",
      run: async () => {
        await Promise.all([
          warmFont("Peyda", "700"),
          warmChunk(() => import("../pages/Dashboard")),
        ]);
      },
    });
  }

  return tasks;
}

/** Warms secondary studio chunks only when the intro film is closed so animation stays silky smooth. */
function scheduleIdleStudioWarmup(tier: DevicePerfTier): void {
  if (tier === "lite" || typeof window === "undefined") return;

  let started = false;
  const runWarmup = () => {
    if (started || document.documentElement.dataset.introOpen) return;
    started = true;
    window.removeEventListener("rtmlab:intro-visibility", onVisibility);

    const loaders: Array<() => Promise<unknown>> = [
      () => import("../pages/FontStudio"),
      () => import("../pages/MotionStudio"),
      () => import("../pages/EnginesStudio"),
    ];
    if (tier === "ultra") {
      loaders.push(
        () => import("../pages/SoundStudio"),
        () => import("../pages/SkillsStudio"),
        () => import("../pages/AiStudio")
      );
    }

    const queueNext = (idx: number) => {
      if (idx >= loaders.length) return;
      const exec = () => {
        void warmChunk(loaders[idx]).finally(() => queueNext(idx + 1));
      };
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => number })
        .requestIdleCallback;
      if (typeof ric === "function") {
        ric(exec);
      } else {
        window.setTimeout(exec, 250);
      }
    };
    queueNext(0);
  };

  const onVisibility = () => runWarmup();
  if (!document.documentElement.dataset.introOpen) {
    runWarmup();
  } else {
    window.addEventListener("rtmlab:intro-visibility", onVisibility);
  }
}

let cachedState: PreloaderState | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<(state: PreloaderState) => void>();

function emit(next: PreloaderState) {
  cachedState = next;
  listeners.forEach((cb) => cb(next));
}

export function getPreloaderSnapshot(): PreloaderState {
  if (cachedState) return cachedState;
  const tier = applyDevicePerfTier();
  return {
    tier,
    tierLabelFa: TIER_LABELS[tier],
    stageFa: "در حال سنجش منابع دستگاه...",
    loaded: 0,
    total: 1,
    percent: 0,
    ready: false,
  };
}

/** Runs adaptive preloading once per session with zero duplicate requests. */
export function startAdaptivePreload(): void {
  if (inflight || cachedState?.ready) return;
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent || "")) {
    const tier = applyDevicePerfTier();
    emit({
      tier,
      tierLabelFa: TIER_LABELS[tier],
      stageFa: "همه منابع آماده است",
      loaded: 1,
      total: 1,
      percent: 100,
      ready: true,
    });
    return;
  }

  const tier = applyDevicePerfTier();
  const tasks = buildCriticalTasks(tier);
  const total = Math.max(1, tasks.length);

  emit({
    tier,
    tierLabelFa: TIER_LABELS[tier],
    stageFa: tasks[0]?.stageFa ?? "آماده‌سازی...",
    loaded: 0,
    total,
    percent: 0,
    ready: false,
  });

  inflight = (async () => {
    let completed = 0;
    for (const task of tasks) {
      emit({
        tier,
        tierLabelFa: TIER_LABELS[tier],
        stageFa: task.stageFa,
        loaded: completed,
        total,
        percent: Math.round((completed / total) * 100),
        ready: false,
      });
      await task.run();
      completed += 1;
      emit({
        tier,
        tierLabelFa: TIER_LABELS[tier],
        stageFa: completed >= total ? "همه منابع آماده است" : task.stageFa,
        loaded: completed,
        total,
        percent: Math.round((completed / total) * 100),
        ready: completed >= total,
      });
    }
    scheduleIdleStudioWarmup(tier);
  })().finally(() => {
    inflight = null;
  });
}

export function subscribePreloader(cb: (state: PreloaderState) => void): () => void {
  listeners.add(cb);
  cb(getPreloaderSnapshot());
  return () => {
    listeners.delete(cb);
  };
}
