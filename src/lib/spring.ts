/**
 * Real spring physics — 4th-order Runge-Kutta (RK4) integrator + analytical
 * damped harmonic oscillator telemetry + exact cubic-bezier evaluation.
 * Everything the Motion Studio visualizes or exports is derived from this.
 */

export interface SpringParams {
  stiffness: number;
  damping: number;
  mass: number;
}

export type SpringRegime = "underdamped" | "critical" | "overdamped";

export interface SpringAnalysis {
  samples: number[]; // normalized position (typically 0..1 with optional overshoot)
  duration: number; // seconds until settled (clamped >= 0.2 for CSS fallback)
  settleTime: number; // seconds
  settleTimeMs: number; // milliseconds
  overshoot: number; // % beyond target
  dampingRatio: number; // zeta (ζ)
  naturalFreq: number; // Hz
  peakVelocity: number;
  regime: SpringRegime;
  regimeLabelFa: string;
}

const DT = 1 / 240;

export const SPRING_SAMPLE_RATE = 60; // samples per second produced by simulateSpring()

export function classifySpringRegime(zeta: number): {
  regime: SpringRegime;
  regimeLabelFa: string;
} {
  if (zeta < 0.96) {
    return { regime: "underdamped", regimeLabelFa: "کشسان نوسانی" };
  }
  if (zeta <= 1.08) {
    return { regime: "critical", regimeLabelFa: "ابریشمی بحرانی" };
  }
  return { regime: "overdamped", regimeLabelFa: "تند و تیز / میرا" };
}

/**
 * Exact analytical solution of the damped harmonic oscillator starting at x(0)=0, v(0)=0
 * toward target x=1. Used for precision verification and sub-step evaluation.
 */
export function evaluateAnalyticalSpring(
  { stiffness, damping, mass }: SpringParams,
  t: number
): number {
  if (t <= 0) return 0;
  const k = Math.max(1, stiffness);
  const c = Math.max(0, damping);
  const m = Math.max(0.05, mass);
  const omega0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));

  if (zeta < 0.999) {
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * omega0 * t);
    return 1 - decay * (Math.cos(omegaD * t) + ((zeta * omega0) / omegaD) * Math.sin(omegaD * t));
  }
  if (zeta <= 1.001) {
    const decay = Math.exp(-omega0 * t);
    return 1 - decay * (1 + omega0 * t);
  }
  const sq = Math.sqrt(zeta * zeta - 1);
  const r1 = -omega0 * (zeta - sq);
  const r2 = -omega0 * (zeta + sq);
  const c1 = r2 / (r2 - r1);
  const c2 = -r1 / (r2 - r1);
  return 1 - (c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t));
}

export function simulateSpring(
  { stiffness, damping, mass }: SpringParams,
  maxSeconds = 3,
  threshold = 0.001
): SpringAnalysis {
  const k = Math.max(1, stiffness);
  const c = Math.max(0, damping);
  const m = Math.max(0.05, mass);

  const accel = (pos: number, vel: number) => (-k * (pos - 1) - c * vel) / m;

  let x = 0;
  let v = 0;
  const samples: number[] = [0];
  let settleTime = 0;
  let overshoot = 0;
  let peakVelocity = 0;
  const steps = Math.floor(maxSeconds / DT);
  const sampleEvery = 4; // 240 / 4 = 60 samples/sec

  for (let i = 1; i <= steps; i++) {
    // 4th-order Runge-Kutta (RK4) integration
    const k1x = v;
    const k1v = accel(x, v);

    const k2x = v + 0.5 * DT * k1v;
    const k2v = accel(x + 0.5 * DT * k1x, k2x);

    const k3x = v + 0.5 * DT * k2v;
    const k3v = accel(x + 0.5 * DT * k2x, k3x);

    const k4x = v + DT * k3v;
    const k4v = accel(x + DT * k3x, k4x);

    x += (DT / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (DT / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);

    if (Math.abs(v) > peakVelocity) peakVelocity = Math.abs(v);
    if (x > 1) overshoot = Math.max(overshoot, x - 1);
    if (Math.abs(x - 1) > threshold || Math.abs(v) > threshold) {
      settleTime = i * DT;
    }
    if (i % sampleEvery === 0) samples.push(x);
  }

  const omega0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  const { regime, regimeLabelFa } = classifySpringRegime(zeta);

  return {
    samples,
    duration: Math.max(0.2, settleTime),
    settleTime,
    settleTimeMs: Math.round(settleTime * 1000),
    overshoot: overshoot * 100,
    dampingRatio: zeta,
    naturalFreq: omega0 / (2 * Math.PI),
    peakVelocity,
    regime,
    regimeLabelFa,
  };
}

/** Evaluate a CSS cubic-bezier(x1, y1, x2, y2) at normalized time progress in [0, 1]. */
export function evaluateCubicBezier(
  [x1, y1, x2, y2]: [number, number, number, number],
  progress: number
): number {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;

  const sampleX = (u: number) =>
    ((1 - 3 * x2 + 3 * x1) * u + (3 * x2 - 6 * x1)) * u * u + 3 * x1 * u;
  const sampleDX = (u: number) =>
    3 * (1 - 3 * x2 + 3 * x1) * u * u + 2 * (3 * x2 - 6 * x1) * u + 3 * x1;
  const sampleY = (u: number) =>
    ((1 - 3 * y2 + 3 * y1) * u + (3 * y2 - 6 * y1)) * u * u + 3 * y1 * u;

  let u = progress;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(u) - progress;
    if (Math.abs(err) < 1e-5) break;
    const dx = sampleDX(u);
    if (Math.abs(dx) < 1e-5) break;
    u = Math.min(1, Math.max(0, u - err / dx));
  }

  // Bisection fallback for steep slopes
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 10; i++) {
    const x = sampleX(u);
    if (Math.abs(x - progress) < 1e-5) break;
    if (x < progress) lo = u;
    else hi = u;
    u = 0.5 * (lo + hi);
  }

  return sampleY(u);
}

/** Sample a cubic-bezier transition onto the same 60Hz waveform timeline as simulateSpring. */
export function simulateBezier(
  bezier: [number, number, number, number],
  durationS: number,
  maxSeconds = 3
): SpringAnalysis {
  const safeDur = Math.max(0.05, durationS);
  const totalSamples = Math.floor(maxSeconds * SPRING_SAMPLE_RATE);
  const samples: number[] = [];
  let overshoot = 0;
  let peakVelocity = 0;
  let prev = 0;

  for (let i = 0; i <= totalSamples; i++) {
    const t = i / SPRING_SAMPLE_RATE;
    const val = t >= safeDur ? 1 : evaluateCubicBezier(bezier, t / safeDur);
    samples.push(val);
    if (val > 1) overshoot = Math.max(overshoot, val - 1);
    const vel = Math.abs(val - prev) * SPRING_SAMPLE_RATE;
    if (vel > peakVelocity) peakVelocity = vel;
    prev = val;
  }

  return {
    samples,
    duration: safeDur,
    settleTime: safeDur,
    settleTimeMs: Math.round(safeDur * 1000),
    overshoot: overshoot * 100,
    dampingRatio: 1,
    naturalFreq: 1 / safeDur,
    peakVelocity,
    regime: overshoot > 0.005 ? "underdamped" : "critical",
    regimeLabelFa: "منحنی بیزی",
  };
}

/** Build a CSS `linear()` easing function from the simulated curve. */
export function springToCssLinear(analysis: SpringAnalysis, points = 24): string {
  const { samples } = analysis;
  // The curve must be sampled over the same window as the exported
  // `animation-duration` (the settle time) — otherwise the easing is time-warped.
  const lastIdx = Math.max(
    2,
    Math.min(samples.length - 1, Math.round(analysis.settleTime * SPRING_SAMPLE_RATE))
  );
  const step = Math.max(0, lastIdx / (points - 1));
  const values: string[] = [];
  for (let i = 0; i < points; i++) {
    const idx = Math.min(lastIdx, Math.round(i * step));
    values.push(samples[idx].toFixed(4));
  }
  // a CSS easing must start at 0 and finish exactly at 1, otherwise the
  // animation visibly stops short of its end state
  values[0] = "0";
  values[points - 1] = "1";
  return `linear(${values.join(", ")})`;
}

/** SVG path for the position/time graph. */
/** @public */
export function springPath(analysis: SpringAnalysis, width: number, height: number): string {
  const s = analysis.samples;
  if (s.length < 2) return "";
  const min = Math.min(...s, 0);
  const max = Math.max(...s, 1);
  const range = max - min || 1;
  return s
    .map((v, i) => {
      const x = (i / (s.length - 1)) * width;
      const y = height - ((v - min) / range) * height;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

/** @public */
export const SPRING_PRESETS: {
  id: string;
  labelFa: string;
  params: SpringParams;
}[] = [
  { id: "silk", labelFa: "ابریشم", params: { stiffness: 120, damping: 22, mass: 1 } },
  { id: "snappy", labelFa: "چابک", params: { stiffness: 420, damping: 30, mass: 0.7 } },
  { id: "bouncy", labelFa: "کشسان", params: { stiffness: 320, damping: 12, mass: 0.9 } },
  { id: "heavy", labelFa: "سنگین", params: { stiffness: 180, damping: 34, mass: 2.2 } },
  { id: "whip", labelFa: "شلاقی", params: { stiffness: 700, damping: 18, mass: 0.45 } },
  { id: "liquid", labelFa: "مایع", params: { stiffness: 90, damping: 14, mass: 1.4 } },
];

/** Curated motion recipes — each one fully describes the transition + path. */
export interface MotionPreset {
  id: string;
  labelFa: string;
  hintFa: string;
  mode: "spring" | "tween";
  params: SpringParams;
  durationS: number;
  bezier: [number, number, number, number];
  distance: number;
  rotate: number;
  blur: number;
  opacityFrom: number;
  scale: number;
  target: "card" | "type" | "orb";
}

export const MOTION_PRESETS: MotionPreset[] = [
  {
    id: "silk",
    labelFa: "ابریشم",
    hintFa: "ورود نرم و بدون پرش برای متن و کارت",
    mode: "spring",
    params: { stiffness: 120, damping: 22, mass: 1 },
    durationS: 0.6,
    bezier: [0.22, 1, 0.36, 1],
    distance: 80,
    rotate: 0,
    blur: 10,
    opacityFrom: 0,
    scale: 1.02,
    target: "type",
  },
  {
    id: "snappy",
    labelFa: "چابک",
    hintFa: "پاسخ سریع رابط، مناسب دکمه و منو",
    mode: "spring",
    params: { stiffness: 420, damping: 30, mass: 0.7 },
    durationS: 0.35,
    bezier: [0.4, 0, 0.2, 1],
    distance: 48,
    rotate: 0,
    blur: 4,
    opacityFrom: 0.2,
    scale: 1.04,
    target: "card",
  },
  {
    id: "bouncy",
    labelFa: "کشسان",
    hintFa: "فنر بازگشتی با فراجهش محسوس",
    mode: "spring",
    params: { stiffness: 320, damping: 12, mass: 0.9 },
    durationS: 0.6,
    bezier: [0.34, 1.56, 0.64, 1],
    distance: 110,
    rotate: 6,
    blur: 0,
    opacityFrom: 0.3,
    scale: 1.08,
    target: "orb",
  },
  {
    id: "heavy",
    labelFa: "سنگین",
    hintFa: "حس وزن و شکوه برای کارت‌های بزرگ",
    mode: "spring",
    params: { stiffness: 180, damping: 34, mass: 2.2 },
    durationS: 0.9,
    bezier: [0.16, 1, 0.3, 1],
    distance: 64,
    rotate: 2,
    blur: 12,
    opacityFrom: 0,
    scale: 1.01,
    target: "card",
  },
  {
    id: "whip",
    labelFa: "شلاقی",
    hintFa: "ورود سریع با کشیدگی و چرخش",
    mode: "spring",
    params: { stiffness: 700, damping: 18, mass: 0.45 },
    durationS: 0.3,
    bezier: [0.7, 0, 0.84, 0],
    distance: 160,
    rotate: 12,
    blur: 6,
    opacityFrom: 0,
    scale: 1.06,
    target: "type",
  },
  {
    id: "liquid",
    labelFa: "مایع",
    hintFa: "حرکت کشیده و آرام برای شیدر و گوی",
    mode: "spring",
    params: { stiffness: 90, damping: 14, mass: 1.4 },
    durationS: 1.1,
    bezier: [0.25, 0.1, 0.25, 1],
    distance: 120,
    rotate: 4,
    blur: 18,
    opacityFrom: 0,
    scale: 1.05,
    target: "orb",
  },
  {
    id: "editorial",
    labelFa: "سرمقاله‌ای",
    hintFa: "بیزیِ تند-آرام، محبوب سایت‌های حرفه‌ای",
    mode: "tween",
    params: { stiffness: 260, damping: 26, mass: 1 },
    durationS: 0.7,
    bezier: [0.22, 1, 0.36, 1],
    distance: 40,
    rotate: 0,
    blur: 8,
    opacityFrom: 0,
    scale: 1,
    target: "type",
  },
  {
    id: "brutal",
    labelFa: "بروتال",
    hintFa: "پرش کوتاه و ضربه‌ای بدون نرمی",
    mode: "tween",
    params: { stiffness: 500, damping: 40, mass: 1 },
    durationS: 0.22,
    bezier: [0.9, 0, 1, 0.2],
    distance: 24,
    rotate: 0,
    blur: 0,
    opacityFrom: 0.6,
    scale: 1.02,
    target: "card",
  },
];
