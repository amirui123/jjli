# Complete Persian, Arabic & English Font Encyclopedia (93 Bundled Families)

## 1. Overview
Every font family listed in `src/data/persianFontsCatalog.ts` (`93` families total) is backed by a real, downloadable `.woff2`/`.woff`/`.ttf` binary inside `/public/fonts/` and verified by `scripts/generate-font-files.mjs`.

## 2. Category Breakdown (`93` Real Bundled Families)
1. **Persian & Arabic Nastaliq, Calligraphic & Editorial Serifs (`16` families):**
   - `IranNastaliq`, `GulzarNastaliq`, `Noto Nastaliq Urdu`, `Darvish VF`, `Hafez`, `Tahrir`, `Katibeh`, `Behdad`, `Parastoo FD`, `Tanha FD`, `Amiri`, `Scheherazade New`, `Aref Ruqaa`, `Mirza`, `Lateef`, `Harmattan`, `Markazi Text`.
2. **Persian & Arabic Special Display, Brutalist, Kufic & Poster Fonts (`22` families):**
   - `Hasti Heavy`, `Peyda`, `Morabba VF`, `Doran VF`, `Kahroba VF FD`, `Pinar FD`, `Kalameh`, `Rokh VF`, `Shoor VF`, `Liana VF`, `Aviny`, `Lalezar`, `Potk`, `Gofteh Heavy`, `Onvan`, `Ekraan`, `Edameh ExtraBlack`, `Baloo Bhaijaan 2`, `Reem Kufi`, `Rakkas`, `Changa`, `El Messiri`, `Kufam`, `Qahiri`.
3. **Modern Persian & Arabic UI & Variable Fonts (`31` families):**
   - `Vazirmatn`, `Vazirmatn FD`, `YekanBakh`, `IRANSansX VF`, `IRANYekanX VF`, `Dana VF`, `AnjomanMax VF`, `Abar VF`, `Modam VF`, `Farhang VF`, `Borna VF`, `Arad VF`, `Estedad Variable`, `Sahel Variable`, `Sahel FD`, `Shabnam FD`, `Ravi VF`, `Gandom FD`, `Samim FD`, `Nahid FD`, `Cairo`, `Tajawal`, `Almarai`, `Readex Pro`, `Alexandria`, `Fustat`, `Zain`, `IBM Plex Sans Arabic`, `Rubik`.
4. **Persian & English Hacker / Coding Monospace Fonts (`10` families):**
   - `Vazir Code`, `JetBrains Mono` (142 ligatures), `Fira Code` (200+ ligatures), `Geist Mono`, `Cascadia Code`, `Space Mono`, `IBM Plex Mono`, `Share Tech Mono`, `VT323` (CRT phosphor pixel), `Silkscreen` (8-bit arcade pixel).
5. **English Display, Cyberpunk, Geometric & Editorial Serif Fonts (`13` families):**
   - `Space Grotesk`, `Syne`, `Orbitron`, `Chakra Petch`, `Rajdhani`, `Unbounded`, `Bricolage Grotesque`, `Plus Jakarta Sans`, `Outfit`, `Sora`, `Fraunces`, `Instrument Serif`, `Cinzel`.

## 3. Persian RTL, Bidi & Zero-CLS Engineering Rules
1. **Cursive Joining Protection:** Persian/Arabic scripts are connected cursive scripts. Never apply positive `letter-spacing` (`tracking > 0`) to Persian text—it fractures ligatures and medial/initial forms (`letter-spacing: normal` mandatory).
2. **Tabular Numerals (`Vazirmatn`):** Enforce `font-variant-numeric: tabular-nums lining-nums` and `font-feature-settings: "tnum" 1, "ss01" 1` for counters, timers, financial amounts, and data grids.
3. **Bidi Isolation & Base Direction:** Declare `<html dir="rtl" lang="fa">` structurally and wrap embedded LTR tokens (URLs, code, card numbers, OTPs) in `<bdi dir="ltr">` (`unicode-bidi: isolate`).
4. **Zero-CLS Fallback Metrics (`@font-face`):** Pair `font-display: swap` with fallback face overrides (`size-adjust`, `ascent-override`, `descent-override`, `line-gap-override`) to eliminate layout shift during webfont hydration.

## 4. Authoritative Citations
- **W3C i18n — Structural markup and right-to-left text in HTML:** https://www.w3.org/International/articles/html-dir/
- **W3C i18n — Inline markup and bidirectional text in HTML:** https://www.w3.org/International/articles/inline-bidi-markup/
- **W3C i18n — Inline bidi markup examples:** https://www.w3.org/International/articles/inline-bidi-markup/inline-bidi-examples
- **Vazirmatn Official Repository (`rastikerdar/vazirmatn`, SIL OFL-1.1):** https://github.com/rastikerdar/vazirmatn
- **web.dev — `@font-face` `size-adjust` & metric overrides:** https://web.dev/articles/css-size-adjust
- **MDN — CSS Logical Properties and Values:** https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values
