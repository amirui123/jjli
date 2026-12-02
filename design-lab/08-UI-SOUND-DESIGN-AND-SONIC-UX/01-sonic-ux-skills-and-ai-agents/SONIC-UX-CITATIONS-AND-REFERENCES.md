# Sonic UX & Procedural Web Audio — Authoritative Citations & R3 References

## 1. Authoritative Web Audio Lifecycle Rules (MDN)
- **MDN — Web Audio API Best Practices:** https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices
  1. Reuse a single shared `AudioContext` instance across the application; never construct a new `AudioContext` per click.
  2. Schedule gain/frequency envelopes strictly against hardware `AudioContext.currentTime` (`setValueAtTime`, `exponentialRampToValueAtTime`), never JS `setTimeout`.
  3. Treat `OscillatorNode` and `AudioBufferSourceNode` as **one-shot**; instantiate fresh nodes per trigger and disconnect on `onended`.
  4. Shape harsh high-frequency transients (`2–5 kHz` Fletcher-Munson sensitivity peak) through `BiquadFilterNode` (`lowpass` / `bandpass`).
  5. Suspend `AudioContext` when `document.hidden` is true and unlock/resume safely on explicit user gesture.

## 2. R3 Permissive Procedural Audio References
1. **AudioBits (`joacod/audiobits` — MIT / 0BSD):** https://github.com/joacod/audiobits
   - State-responsive procedural Web Audio recipes driven by lightweight parameter schemas rather than external `.mp3`/`.wav` assets:
     - **Glass Notification:** Harmonic FM bell partials with crisp high-pass shimmer.
     - **Echo Probe:** Focused ping followed by delayed, low-pass attenuated harmonic echoes.
     - **Energy Charge:** Continuous pitch-sweep oscillator + bandpass-filtered noise swell for hold-to-confirm interactions.
     - **Tactile Detent:** Ultra-short (`<= 35 ms`) woody resonant click for rotary knobs and stepped scrubbers.
2. **Tonely (`Mostafashadow1/tonely` — MIT):** https://github.com/Mostafashadow1/tonely
   - Zero-asset, **SSR-safe** Web Audio UI micro-interaction synthesis patterns (clicks, switches, modal open/close pairs, confirmations, errors) that no-op cleanly when `window.AudioContext` is unavailable in headless or server environments.

## 3. W3C APG Sonic & Visual Multimodal Contract
- Never rely solely on audio cues for critical state changes (confirmations, errors); always pair with visual state/contrast feedback and accessible `aria-live` status updates.
- Persist user mute/volume preferences cleanly and enforce `gain <= 1.0` headroom protection.
