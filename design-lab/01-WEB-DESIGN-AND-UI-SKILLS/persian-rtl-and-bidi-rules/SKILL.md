---
name: persian-rtl-and-bidi-rules
title: Persian RTL & Bidi Engineering Rules
license: MIT / OFL-1.1 / W3C Reference Synthesis
description: Clean-room production rules for Persian (Farsi) RTL layouts, W3C bidirectional isolation, Vazirmatn typography, Jalali calendar math, and logical CSS in React & Tailwind v4.
---

# Persian RTL & Bidi Engineering Rules

Clean-room synthesis backed by verified permissive-licensed specifications and repositories:
- **FarsiUI (`farsi-ui/ui` — MIT):** https://github.com/farsi-ui/ui
- **MiladJoodi FarsiUI (`MiladJoodi/FarsiUI` — MIT):** https://github.com/MiladJoodi/FarsiUI
- **Vazirmatn (`rastikerdar/vazirmatn` — SIL OFL-1.1):** https://github.com/rastikerdar/vazirmatn
- **Jalaali (`jalaali/jalaali-js` — MIT):** https://github.com/jalaali/jalaali-js
- **W3C i18n Structural RTL Markup:** https://www.w3.org/International/articles/html-dir/
- **W3C i18n Inline Bidi Markup & Examples:** https://www.w3.org/International/articles/inline-bidi-markup/ · https://www.w3.org/International/articles/inline-bidi-markup/inline-bidi-examples
- **MDN CSS Logical Properties:** https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values

---

## 1. Document Direction & Bidi Isolation (W3C i18n)
1. **Set base direction in HTML, never via CSS `direction` alone:** Use `<html dir="rtl" lang="fa">` so browser form controls, scrollbars, and Unicode Bidi Algorithm (UBA) paragraph base direction resolve natively even if CSS fails to load.
2. **Isolate mixed-direction inline tokens:** Wrap phone numbers (`0912-345-6789`), card BINs/PANs, IBANs (`IR...`), URLs, CLI commands, and code snippets inside `<bdi dir="ltr">` (`unicode-bidi: isolate`) so surrounding Persian punctuation and parentheses never reorder visually.
3. **Strict LTR for OTP & numeric sequence boxes:** Keep 4–6 digit OTP slots inside a `dir="ltr"` container (`flex-row`, `inputmode="numeric"`, `autocomplete="one-time-code"`, `pattern="[0-9]*"`) while keeping surrounding labels RTL. Normalize pasted Persian/Arabic digits (`۰-۹` / `٠-٩`) to ASCII `0-9` before validation.

## 2. CSS Logical Properties (No Physical Left/Right)
1. **Always use logical properties & Tailwind v4 logical utilities:**
   - Replace `margin-left` / `margin-right` (`ml-*` / `mr-*`) with `margin-inline-start` / `margin-inline-end` (`ms-*` / `me-*`).
   - Replace `padding-left` / `padding-right` (`pl-*` / `pr-*`) with `padding-inline-start` / `padding-inline-end` (`ps-*` / `pe-*`).
   - Replace `left-*` / `right-*` with `start-*` / `end-*` (`inset-inline-start` / `inset-inline-end`).
   - Replace `text-left` / `text-right` with `text-start` / `text-end`.
   - Replace `rounded-l-*` / `rounded-r-*` (e.g., Jalali date-range pills) with `rounded-s-*` / `rounded-e-*`.
2. **Invert rotational/positional motion signs in RTL:** When horizontal 3D tilt (`rotateY`) or slide drawers enter from inline-start/end, ensure sign conventions mirror cleanly across RTL/LTR without double-flipping flex containers.
3. **Directional vs. Symmetric Icons:** Mirror directional navigation icons (back/next chevrons, reply/forward arrows, list bullets), **never** mirror symmetric or culturally invariant icons (clocks, play/pause media controls, checkmarks, search magnifying glass, sliders).

## 3. Persian Cursive Typography & Zero-CLS Font Loading
1. **Never apply positive `letter-spacing` to connected Persian/Arabic text:** Persian glyphs are cursive and contextual (initial, medial, final, isolated). Setting `letter-spacing > 0` breaks ligatures and tears words into disconnected glyphs. Lock `letter-spacing: normal` on Persian body and display typography.
2. **Tokenize kinetic text by words, never characters:** Use `text.split(/\s+/)` or `Intl.Segmenter("fa", { granularity: "word" })` for staggered animations. **Never** use `text.split("")` on Persian strings.
3. **Body vs. Display pairing (`Vazirmatn` + `Hasti`):**
   - Use `Vazirmatn` (`13–15px`, `line-height: 1.85–1.95`) for all body copy, forms, tables, and AI prompts.
   - Reserve calligraphic/display faces (`Hasti`, `IranNastaliq`) exclusively for large hero `<h1>` headlines.
4. **Tabular Persian numerals:** Apply `font-variant-numeric: tabular-nums lining-nums` + `font-feature-settings: "tnum" 1, "ss01" 1` on counters, prices, timers, and data tables so live updates never cause horizontal jitter.
5. **Zero-CLS fallback metrics (`@font-face`):** Provide `size-adjust`, `ascent-override`, `descent-override`, and `line-gap-override` on fallback font faces alongside `font-display: swap`.

## 4. Jalali Calendar & Iranian Fintech Validation
1. **Jalali calendar correctness:** Use exact 33-year leap-year cycle arithmetic (as in `jalaali/jalaali-js`) or `Intl.DateTimeFormat("fa-IR-u-ca-persian")`, starting week columns on Saturday (`ش ی د س چ پ ج`).
2. **Iranian Card & IBAN validation:** Validate 16-digit Shetab PANs with Luhn mod-10 + 6-digit BIN bank prefix lookup, and 26-character `IR` Sheba (IBAN) numbers with ISO-7064 Mod-97-10. Format Toman/Rial amounts with `Intl.NumberFormat("fa-IR")`.

## 5. Anti-Patterns Checklist
- Never use `split("")` on Persian strings.
- Never apply positive `letter-spacing` on connected Persian script.
- Never use `ml-*`/`mr-*`/`left-*`/`right-*` for layout alignment in RTL UIs.
- Never omit `<bdi dir="ltr">` around mixed code, URLs, PANs, or IBANs.
- Never use `type="number"` for OTP, national ID, or PAN inputs (use `type="text"` + `inputmode="numeric"`).
