---
name: wcag-apg-accessibility-rules
title: WCAG 2.2 & WAI-ARIA APG Accessibility Rules
license: W3C Software and Document License / MIT Reference Synthesis
description: Clean-room accessibility rules implementing W3C WAI-ARIA Authoring Practices Guide (APG) Dialog, Carousel, Disclosure, Tabs, Slider, and WCAG 2.2 AA contrast & focus contracts.
---

# WCAG 2.2 & WAI-ARIA APG Accessibility Rules

Clean-room engineering rules grounded in authoritative standards and permissive-licensed skill repositories:
- **W3C WAI-ARIA Authoring Practices Guide (`w3c/aria-practices` — W3C License):** https://github.com/w3c/aria-practices
- **W3C APG Dialog (Modal) Pattern:** https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- **W3C APG Carousel Pattern:** https://www.w3.org/WAI/ARIA/apg/patterns/carousel/
- **W3C APG Disclosure (Show/Hide) Pattern:** https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
- **Addy Osmani Web Quality Skills (`addyosmani/web-quality-skills` — MIT):** https://github.com/addyosmani/web-quality-skills
- **WCAG Compliance Agent Patterns (`wshobson/agents` — MIT):** https://github.com/wshobson/agents

---

## 1. Modal Dialog Lifecycle (W3C APG Dialog Pattern)
Every modal dialog (`<div role="dialog" aria-modal="true" aria-labelledby="...">`) must satisfy all 6 invariants:
1. **Semantics:** Present `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` pointing to the visible dialog heading (or `aria-label`).
2. **Initial Focus:** On open, synchronously move focus to the first meaningful interactive control inside the dialog (e.g., primary input or close button).
3. **Focus Trap:** Intercept `Tab` and `Shift+Tab` so focus cycles strictly within focusable descendants of the dialog without escaping to the background.
4. **Background Inertness:** Apply `inert` (or `aria-hidden="true"` + scroll lock) to the background application shell while the modal is open.
5. **Keyboard Dismissal:** Close on `Escape` and optional backdrop click.
6. **Focus Restoration:** Capture `document.activeElement` before opening and restore focus to that exact trigger element when the dialog closes.

## 2. RTL-Aware Carousel Pattern (W3C APG Carousel Pattern)
1. **Container Landmarks:** Wrap the carousel in `role="region"` + `aria-roledescription="carousel"` + descriptive Persian `aria-label`.
2. **RTL Arrow-Key Inversion:** In `dir="rtl"` horizontal carousels:
   - `ArrowLeft` advances to the **next** (visually leftward) card.
   - `ArrowRight` moves to the **previous** (visually rightward) card.
   - `Home` jumps to the first card; `End` jumps to the last card.
3. **Live Announcements & Motion Safety:** Announce manual slide changes via an `aria-live="polite"` status region (not during auto-play), pause any auto-rotation on hover or keyboard focus, and disable 3D scale/tilt transforms under `prefers-reduced-motion: reduce`.
4. **Zero CLS Dimensions:** Give every carousel card explicit fixed width and height (`w-[...] h-[...]`) and `scrollbar-gutter: stable` on the scroll track so wrapping text or scrollbars never shift layout.

## 3. Disclosure & Native Popover Pattern
1. **Disclosure Button:** Trigger must be a native `<button type="button">` with `aria-expanded={open}` and `aria-controls={panelId}`.
2. **Top-Layer Popover:** Prefer native HTML Popover API (`popover="auto"`, `popovertarget`) or clean controlled disclosures for non-blocking preset pickers instead of fighting arbitrary `z-index` stacks.

## 4. Controls, Tabs, Sliders & Accessible Names
1. **Buttons & Links:** Every `<button>` must have `type="button"` (unless submitting a form) and a non-empty visible label or `aria-label`. Never attach `onClick` to a bare `<div>` or `<span>` for primary actions.
2. **Tabs (`role="tablist"` / `role="tab"` / `role="tabpanel"`):** Implement roving `tabIndex` (`0` on active tab, `-1` on inactive), `aria-selected`, and arrow-key navigation respecting RTL (`ArrowLeft` = next, `ArrowRight` = previous).
3. **Sliders / Rotary Knobs (`role="slider"`):** Expose `tabIndex={0}`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext` (with units like `"120 ms"` or `"420 Hz"`), and `Arrow`/`Home`/`End`/`PageUp`/`PageDown` keyboard stepping.
4. **Hit Targets:** Ensure interactive targets are at least `24×24px` (WCAG 2.2 `2.5.8`) and `44×44px` on primary mobile touch controls.

## 5. Contrast, Dark-OLED & Reduced Motion (WCAG 2.2 AA)
1. **Text & UI Contrast:** Enforce `>= 4.5:1` for normal body text (`< 18pt`) and `>= 3.0:1` for large text, active icons, input borders, and `:focus-visible` outlines.
2. **Focus Visibility:** Provide high-contrast `:focus-visible` rings (`2px` outline + offset) that are never clipped by `overflow: hidden`.
3. **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` and user reduced-motion preferences by collapsing spring translations/3D parallax/WebGL time animations to calm opacity fades or static states.
