---
name: ui-craft-and-interface-design
title: UI Craft, Interface Design & Motion Performance
license: MIT Reference Synthesis
description: Clean-room engineering standards for dark-OLED surface hierarchy, <=200ms compositor-only motion, React 19 clean primitives, AI-chat/Base-UI composition, and anti-slop UI craft.
---

# UI Craft, Interface Design & Motion Performance

Clean-room synthesis backed by verified MIT-licensed repositories and official specifications:
- **UI Skills (`ibelick/ui-skills` — MIT):** https://github.com/ibelick/ui-skills
- **Interface Design (`dammyjay93/interface-design` — MIT):** https://github.com/Dammyjay93/interface-design
- **Vercel Web Design Guidelines (`vercel-labs/agent-skills` — MIT):** https://github.com/vercel-labs/agent-skills
- **Motion UI Skill (`Rkj0123/motion-ui-skill` — MIT):** https://github.com/Rkj0123/motion-ui-skill
- **Prompt Kit (`ibelick/prompt-kit` — MIT):** https://github.com/ibelick/prompt-kit
- **Assistant UI (`assistant-ui/assistant-ui` — MIT core):** https://github.com/assistant-ui/assistant-ui
- **Coss UI (`cosscom/coss` — MIT):** https://github.com/cosscom/coss
- **Motion Spring Docs:** https://motion.dev/docs/spring
- **MDN CSS Logical Properties:** https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values

---

## 1. Surface Hierarchy, Dark-OLED & Spacing Rhythm
1. **Avoid pure `#000000` on OLED:** Pure black causes diode turn-on smearing during scrolling and harsh retinal halation against `#FFFFFF` text. Anchor base canvases at `#05060A` (`oklch(0.14 0.01 240)`), elevated cards at `#090B12` / `#0D111B`, and soft off-white primary text (`#F4F4F5` / `oklch(0.92 0.01 240)`).
2. **4px / 8px Grid & Locked Control Heights:** Keep primary interactive buttons, inputs, and segmented controls on deterministic heights (`32px`, `36px`, `40px`) and consistent spacing tokens across every studio workbench.
3. **Subtle Hairline Borders:** Prefer `1px` `rgba(255, 255, 255, 0.08–0.12)` borders over heavy glowing drop-shadows or high-contrast neon frames that compete with stage content.
4. **Persistent Design Token Contract:** Keep a single source of truth for palette, radius, and surface elevation (inspired by `.interface-design/system.md`) rather than ad-hoc one-off hex values.

## 2. Motion Performance & Interaction Budget
1. **Compositor-Only Animation:** Animate exclusively GPU-composited properties (`transform`, `opacity`, `clip-path` sparingly). **Never** animate `top`, `left`, `width`, `height`, `margin`, or `padding` in loops, and **never** use `transition: all`.
2. **Duration Discipline:** Keep micro-interactions (button press, tab switch, tooltip, popover) crisp at `<= 200ms` with exponential ease-out (`cubic-bezier(0.22, 1, 0.36, 1)`) or critically/lightly underdamped springs.
3. **Zero React Render Loops on Pointer Move:** Update continuous 60–120fps pointer coordinates, tilt, and scrubbers via `useMotionValue` + `useTransform` or direct CSS custom properties (`--mx`, `--my`) — **never** `useState` inside `onPointerMove`.
4. **Spring Physics Sanity:** Guard spring integrators with `mass >= 0.05`, `stiffness >= 1`, `damping >= 0`, and compute damping ratio $\zeta = c / (2\sqrt{km})$ so UI springs report accurate settle times and never oscillate infinitely.

## 3. React 19 & Bundle Discipline
1. **No Barrel Re-Exports:** Import components and utilities directly from their module file so Vite/Rollup tree-shaking preserves strict brotli bundle budgets.
2. **No `React.forwardRef` in React 19+:** Pass `ref` directly as a standard prop where React 19 is targeted, keeping component wrappers minimal and strongly typed.
3. **Async State & Non-Blocking UI:** Use `useTransition` for heavy client-side filtering across large manifests (`4,000+` items) and virtualize long vertical lists (`ROW_H` fixed) or paginate horizontal 3D carousels.
4. **Headings & Balance:** Apply `text-wrap: balance` (`text-balance`) on display headings and `tabular-nums` on all numeric telemetry.

## 4. Modern AI & Primitive Composition Patterns
1. **Streaming AI Panels (`prompt-kit` / `assistant-ui`):** Batch `ReadableStream` SSE updates on `requestAnimationFrame`, pause auto-scroll immediately if the user scrolls upward manually, and isolate mixed code blocks with `<bdi dir="ltr">`.
2. **Base UI / Accessible Primitives (`cosscom/coss`):** Compose `Dialog`, `Drawer`, `Tabs`, `Combobox`, and `OTP` primitives with full WAI-ARIA keyboard handling and safe-area mobile padding (`pb-safe`).
3. **Clean-Room & License Hygiene:** Never redistribute `Commons Clause` (`react-bits`) or proprietary service-bound skills (`anthropics/skills`) as standalone competing libraries; always preserve attribution and license metadata.
