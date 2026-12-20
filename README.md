<div align="center">

<a href="https://amirui123.github.io/jjli/">
  <img src="docs/hero.svg" alt="RTL Motion Lab — Zero-backend browser workbench for RTL interfaces" width="100%" />
</a>

<br />

# RTL Motion Lab

Zero-backend browser workbench for Persian typography, spring physics, component registries, procedural audio, and live GLSL shaders.

<p>
  <a href="https://amirui123.github.io/jjli/"><img src="https://img.shields.io/badge/demo-github_pages-11141b?style=flat-square&logo=githubpages&logoColor=e8b33a&labelColor=090a0d" alt="Live Demo on GitHub Pages" /></a>
  <a href="https://github.com/amirui123/jjli/actions/workflows/pages.yml"><img src="https://img.shields.io/github/actions/workflow/status/amirui123/jjli/pages.yml?branch=main&style=flat-square&label=deploy&labelColor=090a0d&color=2dd4bf" alt="GitHub Pages Deploy Status" /></a>
  <a href="https://github.com/amirui123/jjli/actions/workflows/audit.yml"><img src="https://img.shields.io/github/actions/workflow/status/amirui123/jjli/audit.yml?branch=main&style=flat-square&label=audit&labelColor=090a0d&color=94a3b8" alt="Audit Workflow Status" /></a>
  <img src="https://img.shields.io/badge/version-1.0.0-11141b?style=flat-square&labelColor=090a0d" alt="Version 1.0.0" />
  <img src="https://img.shields.io/badge/node-22.x-11141b?style=flat-square&labelColor=090a0d" alt="Node 22.x" />
</p>

[Live Demo](https://amirui123.github.io/jjli/) · [Pages Workflow](https://github.com/amirui123/jjli/actions/workflows/pages.yml) · [Audit Workflow](https://github.com/amirui123/jjli/actions/workflows/audit.yml) · [Project Map (FA)](docs/PROJECT-MAP.fa.md)

<p dir="rtl"><sub>آزمایشگاه موشن فارسی — میزکار مرورگری بدون بک‌اند برای رابط‌های راست‌به‌چپ</sub></p>

</div>

---

## Overview

RTL Motion Lab consolidates the assets and tools normally scattered across fonts, motion curves, UI registries, audio synthesis, shaders, and documentation into a single static web application. It runs entirely in the browser with no backend, no database, and no API keys required.

All routes use a zero-dependency hash router (`src/lib/router.tsx`), so the same build runs cleanly on GitHub Pages under `/jjli/`, on any static host under `/`, or as a standalone offline HTML bundle from `share/`.

---

## At a Glance

Every figure below is measured automatically during `npm run generate` and written to [`src/data/toolkitStats.ts`](src/data/toolkitStats.ts).

| Category | Count | Details |
| :--- | ---: | :--- |
| **Design-Lab Vault** | `4,054` | Files indexed across `12` pillars inside `design-lab/` |
| **Component Sources** | `3,160` | Across `12` registries (`3,102` `.tsx` files) |
| **Audio Synths** | `291` | Procedural Web Audio API recipes with `.wav` export |
| **Font Families** | `93` | Persian, Arabic, and English families with live previews |
| **Skill Docs** | `182` | Engineering reference docs (`SKILL.md`) |
| **Brand Systems** | `84` | Design system analyses (`DESIGN.md`) |
| **WebGL Shaders** | `26` | Live GLSL fragment shaders with lifecycle cleanup |
| **Banking / ID Engines** | `18` | Iranian bank BIN / IBAN / validation utilities |

---

## Studios & Dashboard

Use the top bar, bottom dock, or <kbd>⌘</kbd>+<kbd>K</kbd> Quick Search to jump between routes. The landing route (`#/`) plays a skippable opening sequence (`src/components/IntroFilm.tsx`) before revealing the workspace.

| Studio | Route | What You Can Do |
| :--- | :--- | :--- |
| **Dashboard** | `#/dashboard` | Inspect measured toolkit stats, jump directly into any studio, and review active configuration. |
| **Font Studio** | `#/studio/fonts` | Test `93` Persian, Arabic, and English font families on custom copy and export CSS `@font-face` / Tailwind snippets. |
| **Motion Studio** | `#/studio/motion` | Tune spring physics (`stiffness`, `damping`, `mass`), inspect settling behavior and overshoot, and copy code snippets. |
| **Component Studio** | `#/studio/components` | Browse and inspect `3,160` component files (`3,102` `.tsx`) across `12` registries with live previews and downloads. |
| **Sound Studio** | `#/studio/sounds` | Trigger `291` synthesized UI sound effects via Web Audio API with zero MP3 network requests and export 16-bit PCM `.wav`. |
| **Skills & Vault Studio** | `#/studio/skills` | Read `182` skill blueprints, `84` brand design systems, and `4,054` categorized files across `12` `design-lab/` pillars. |
| **Shader & Engines Lab** | `#/studio/engines` | Run `26` live GLSL shaders (`ShaderSurface.tsx`) alongside Iranian validation engines (`18` banks) and RTL code auditing. |
| **AI Studio** | `#/studio/ai` | Explore dataset recipes, prompt templates, and local WebGPU inference worker scaffolding (`src/engines/webgpuInference.worker.ts`). |

<details>
<summary><strong>Component Registries Breakdown</strong> (12 registries · 3,160 files)</summary>

<br />

Exact counts from `TOOLKIT_STATS.registries` in [`src/data/toolkitStats.ts`](src/data/toolkitStats.ts):

| Registry | Files | Registry | Files | Registry | Files |
| :--- | ---: | :--- | ---: | :--- | ---: |
| Effect UI | `931` | Smooth UI | `304` | Cult UI | `141` |
| Persian Blocks (`persian-blocks-and-calendar`) | `553` | Tailark | `243` | Kokonut UI | `102` |
| Animate UI | `332` | React Bits | `218` | Eldora UI | `79` |
| | | Fancy | `145` | Magic UI | `79` |
| | | | | Motion Primitives | `33` |

</details>

---

## Tech Stack & Architecture

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **UI & Runtime** | React `18.3` · TypeScript `5.7` | Lazy-loaded studio pages with strict type checking and `ErrorBoundary` isolation |
| **Build & Styling** | Vite `6.1` · Tailwind CSS `4.0` | Chunked production builds, subpath `VITE_BASE` injection, and single-file IIFE bundling |
| **Motion** | Framer Motion `11.15` | Policy-aware transitions (`MotionConfig reducedMotion`) honoring user settings |
| **Icons** | Lucide React `0.468` | Consistent monoline iconography split into its own cacheable vendor chunk |
| **Graphics & Audio** | WebGL (GLSL) · Web Audio API | Hardware-accelerated fragment shaders and real-time procedural PCM audio synthesis |
| **Routing & State** | Zero-dep Hash Router · `localStorage` | Static-host portability with persisted studio preferences |

### Repository Layout

```text
jjli/
├── .github/workflows/
│   ├── audit.yml              # CI static analysis, build, size-limit, e2e, a11y, perf
│   └── pages.yml              # Automated build & deploy to GitHub Pages
├── design-lab/                # 12-pillar reference vault (4,054 files)
├── docs/
│   ├── hero.svg               # Editorial hero banner with verified stats
│   ├── architecture.svg       # System architecture diagram
│   └── PROJECT-MAP.fa.md      # Persian project structure map
├── e2e/                       # Playwright end-to-end test suite
├── public/                    # Static assets, fonts, JSON chunks, vault exports
├── scripts/                   # Manifest generators, smoke suite, single-file builder
├── share/
│   ├── jjli-home-single.html
│   └── rtl-motion-lab-standalone.html
├── src/
│   ├── App.tsx                # Lazy routes, ErrorBoundary, MotionPolicy
│   ├── main.tsx               # App entry point
│   ├── index.css              # Tailwind v4 entry and design tokens
│   ├── components/
│   │   ├── IntroFilm.tsx      # Skippable opening sequence
│   │   ├── MotionVisualizers.tsx
│   │   ├── RegistryLivePreviews.tsx
│   │   ├── ShaderSurface.tsx  # Lifecycle-managed WebGL canvas
│   │   └── landing/           # Landing page sections
│   ├── data/                  # Auto-generated manifests & toolkitStats.ts
│   ├── engines/               # soundEngine.ts, wavEncoder.mjs, shaderLab.ts,
│   │                          # persianEngines.ts, webgpuInference.worker.ts
│   ├── lib/                   # router.tsx, store.tsx, spring.ts, base.ts, zip.ts
│   ├── pages/                 # Landing, Dashboard, and 7 studio pages
│   ├── shell/                 # AppShell.tsx, RightSidebar.tsx, nav.ts
│   └── ui/                    # kit.tsx, ErrorBoundary.tsx, Markdown.tsx, Toast.tsx
├── tools/                     # Crawl, axe, Lighthouse, link, and PurgeCSS scripts
├── vite.config.ts             # Multi-chunk build with injectable VITE_BASE
├── vite.single.config.ts      # Single-file IIFE build config for file:// usage
└── package.json               # v1.0.0 · Node 22.x
```

---

## Quick Start & Build Modes

**Prerequisite:** Node.js `22.x`

```bash
npm ci
npm run dev
```

`npm run dev` runs `npm run generate` (manifest sync) and starts Vite on **`http://127.0.0.1:5173`**.

```bash
# Default production build (root base "/")
npm run build

# Subpath build for GitHub Pages (base "/jjli/")
VITE_BASE=/jjli/ npm run build

# Preview the production bundle locally
npm run preview

# Standalone offline single-file HTML bundle (uses vite.single.config.ts -> share/)
npm run single
```

| Script | Purpose |
| :--- | :--- |
| `npm run generate` | Syncs `design-lab/` and regenerates manifests, font maps, component chunks, and `toolkitStats.ts`. |
| `npm run preview` | Serves `dist/` locally on `127.0.0.1:5173`. |
| `npm run serve` | Runs `scripts/serve-static.mjs` for static artifact checks. |
| `npm run chunks` | Rebuilds only the component JSON chunks. |

---

## Quality & Verification Suite

All checks below are defined in [`package.json`](package.json) and enforced across [`.github/workflows/audit.yml`](.github/workflows/audit.yml).

```bash
npm run health       # typecheck + lint:eslint + build + audit:size
npm run test:unit    # Node test runner on scripts/lib/*.test.mjs
npm run smoke        # Build + scripts/smoke-test.mjs
npm run test:e2e     # Playwright end-to-end tests
```

| Gate | Command | Tooling |
| :--- | :--- | :--- |
| **Type Safety** | `npm run typecheck` | TypeScript (`tsc --noEmit`) |
| **Linting & Formatting** | `npm run lint:eslint`, `npm run lint:style`, `npm run lint:html`, `npm run lint:format` | ESLint (`react-hooks`, `jsx-a11y`), Stylelint, `html-validate`, Prettier |
| **Dead Code & Secrets** | `npm run audit:knip`, `npm run audit:secrets`, `npm run audit:npm` | Knip, Secretlint, `npm audit --omit=dev` |
| **Bundle Budgets** | `npm run audit:size` | Size Limit (per-chunk JS/CSS/data budgets configured in `package.json`) |
| **E2E & Visual** | `npm run test:e2e`, `npm run visual:test` | Playwright (desktop + mobile Chromium), BackstopJS |
| **Accessibility & Perf** | `npm run audit:axe`, `npm run a11y:pa11y`, `npm run lhci` | `axe-core`, Pa11y CI, Lighthouse CI |

> Browser-based audits require Playwright browsers (`npm run tool:setup`). `npm run audit:semgrep` expects a local `.tooling/venv/bin/semgrep` installation.

---

## Deployment & License

- **GitHub Pages (Automated):** Pushing to `main` triggers [`.github/workflows/pages.yml`](.github/workflows/pages.yml), which installs with Node `22`, builds with `VITE_BASE=/jjli/`, copies `dist/index.html` to `dist/404.html` so hash routes load cleanly on any path, and publishes to **[https://amirui123.github.io/jjli/](https://amirui123.github.io/jjli/)**.
- **Version:** `1.0.0` (matches `package.json` on `main`).
- **License:** No root `LICENSE` file is currently defined in this repository. Vendored fonts, component registries, and skill documents remain under their respective upstream licenses.
