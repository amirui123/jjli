import React, { useEffect, useRef, useState } from "react";
import { VERTEX_SHADER, SHADER_PRELUDE, FRAGMENT_MAIN, type ShaderDef } from "../engines/shaderLab";
import { cn } from "../ui/kit";
import { ShaderFrameLoop } from "../engines/shaderFrameLoop.mjs";

interface Props {
  def: ShaderDef;
  speed: number;
  scale: number;
  hue: number;
  warp: number;
  grain: number;
  lens?: number;
  chroma?: number;
  vignette?: number;
  mouseMode?: number;
  paused?: boolean;
  interactive?: boolean;
  glyphText?: string;
  glyphFont?: string;
  className?: string;
  onError?: (message: string) => void;
}

const DEFAULT_PERSIAN_GLYPHS: readonly string[] = [
  // 0..31: 32 Persian letters
  "آ",
  "ب",
  "پ",
  "ت",
  "ث",
  "ج",
  "چ",
  "ح",
  "خ",
  "د",
  "ذ",
  "ر",
  "ز",
  "ژ",
  "س",
  "ش",
  "ص",
  "ض",
  "ط",
  "ظ",
  "ع",
  "غ",
  "ف",
  "ق",
  "ک",
  "گ",
  "ل",
  "م",
  "ن",
  "و",
  "ه",
  "ی",
  // 32..41: 10 Persian digits
  "۰",
  "۱",
  "۲",
  "۳",
  "۴",
  "۵",
  "۶",
  "۷",
  "۸",
  "۹",
  // 42..55: 14 Persian calligraphic & hacker short words/ligatures
  "نور",
  "خط",
  "جان",
  "کد",
  "رمز",
  "حق",
  "هو",
  "لا",
  "موج",
  "شب",
  "صفر",
  "یک",
  "مرز",
  "روح",
  // 56..63: 8 Cyber / Hacker terminal symbols
  "⌘",
  "✦",
  "⚡",
  "◈",
  "∆",
  "Ω",
  "∑",
  "∞",
];

const glyphAtlasCache = new Map<string, HTMLCanvasElement>();

/**
 * Generates (and caches) an 8x8 (64-cell, 512x512) high-contrast glyph texture atlas
 * containing real Persian letters, digits, words, and optional user text.
 */
function buildPersianGlyphAtlas(
  customText?: string,
  fontFamily = '"Vazirmatn", "Hasti", sans-serif'
): HTMLCanvasElement {
  const cacheKey = `${customText?.trim() ?? ""}||${fontFamily}`;
  const cached = glyphAtlasCache.get(cacheKey);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, 512, 512);

  // Extract custom tokens/graphemes if user provided custom text
  const customTokens: string[] = [];
  if (customText && customText.trim().length > 0) {
    const cleaned = customText.trim();
    const words = cleaned.split(/\s+/).filter(Boolean);
    for (const w of words) {
      if (w.length <= 4) customTokens.push(w);
    }
    for (const ch of Array.from(cleaned)) {
      if (ch.trim() && ch !== "‌") customTokens.push(ch);
    }
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i < 64; i++) {
    const col = i % 8;
    const row = Math.floor(i / 8);
    const cx = col * 64 + 32;
    const cy = row * 64 + 34;

    let token = DEFAULT_PERSIAN_GLYPHS[i] ?? "نور";
    if (customTokens.length > 0 && i % 2 === 0) {
      token = customTokens[(i / 2) % customTokens.length] ?? token;
    }

    const isWord = token.length > 1;
    const fontSize = isWord ? (token.length > 2 ? 22 : 28) : 38;
    ctx.font = `700 ${fontSize}px ${fontFamily}`;

    // Crisp glyph core with lightweight contour halo (avoids costly CPU shadowBlur passes)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 3;
    ctx.strokeText(token, cx, cy);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(token, cx, cy);
  }

  if (glyphAtlasCache.size >= 8) {
    const oldestKey = glyphAtlasCache.keys().next().value;
    if (oldestKey !== undefined) glyphAtlasCache.delete(oldestKey);
  }
  glyphAtlasCache.set(cacheKey, canvas);

  return canvas;
}

/** Reads the live accent colour so shaders follow the global theme. */
function accentRgb(): [number, number, number] {
  if (typeof window === "undefined") return [0.91, 0.7, 0.23];
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  const hex = raw.replace("#", "");
  if (hex.length !== 6) return [0.91, 0.7, 0.23];
  const n = Number.parseInt(hex, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Real WebGL renderer for the shader lab.
 * - Binds a real 8x8 Persian Glyph Atlas texture (`u_glyphTex`) to TEXTURE0
 * - Pauses when off-screen or when the tab is hidden (never burns the GPU)
 * - Caps DPR for phones
 * - Reports compile errors instead of silently showing black
 */
export const ShaderSurface: React.FC<Props> = ({
  def,
  speed,
  scale,
  hue,
  warp,
  grain,
  lens = 0.55,
  chroma = 0.35,
  vignette = 0.35,
  mouseMode = 0,
  paused,
  interactive,
  glyphText,
  glyphFont,
  className,
  onError,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [restoreNonce, setRestoreNonce] = useState(0);
  const [introReady, setIntroReady] = useState<boolean>(
    () => typeof document === "undefined" || !document.documentElement.dataset.introOpen
  );
  const [inView, setInView] = useState(false);
  const [compileArmed, setCompileArmed] = useState(false);
  const wasBlockedByIntroRef = useRef<boolean>(
    typeof document !== "undefined" && Boolean(document.documentElement.dataset.introOpen)
  );
  const stateRef = useRef({
    speed,
    scale,
    hue,
    warp,
    grain,
    lens,
    chroma,
    vignette,
    mouseMode,
    paused,
    interactive,
  });
  const mouseRef = useRef<[number, number]>([0, 0]);
  const mouseSmoothRef = useRef<[number, number]>([0, 0]);
  const mouseTargetRef = useRef(0);
  const mouseActiveRef = useRef(0);
  const accentRef = useRef<[number, number, number]>([0.91, 0.7, 0.23]);
  const frameLoopRef = useRef<ShaderFrameLoop | null>(null);

  stateRef.current = {
    speed,
    scale,
    hue,
    warp,
    grain,
    lens,
    chroma,
    vignette,
    mouseMode,
    paused,
    interactive,
  };

  useEffect(() => {
    accentRef.current = accentRgb();
  }, [hue, def.id]);

  useEffect(() => {
    if (typeof MutationObserver === "undefined") return;
    const obs = new MutationObserver(() => {
      accentRef.current = accentRgb();
    });
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style", "data-accent"],
    });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const sync = () => {
      const open = Boolean(document.documentElement.dataset.introOpen);
      if (open) wasBlockedByIntroRef.current = true;
      setIntroReady(!open);
    };
    sync();
    window.addEventListener("rtmlab:intro-visibility", sync);
    return () => window.removeEventListener("rtmlab:intro-visibility", sync);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: "260px 0px" }
    );
    io.observe(canvas);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!introReady) {
      setCompileArmed(false);
      return;
    }
    if (!inView) {
      // Intro already finished well before this offscreen shader scrolls into view.
      wasBlockedByIntroRef.current = false;
      setCompileArmed(false);
      return;
    }
    if (!wasBlockedByIntroRef.current) {
      setCompileArmed(true);
      return;
    }
    // Let the portal exit reveal settle cleanly before compiling the Hero WebGL shader.
    const timer = window.setTimeout(() => {
      wasBlockedByIntroRef.current = false;
      setCompileArmed(true);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [introReady, inView]);

  useEffect(() => {
    if (!compileArmed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      const message = "WebGL در این مرورگر در دسترس نیست";
      setFailed(message);
      onError?.(message);
      return;
    }

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(shader) ?? "shader compile error";
        gl.deleteShader(shader);
        throw new Error(log);
      }
      return shader;
    };

    let program: WebGLProgram | null = null;
    let vs: WebGLShader | null = null;
    let fs: WebGLShader | null = null;
    try {
      vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
      fs = compile(gl.FRAGMENT_SHADER, `${SHADER_PRELUDE}\n${def.scene}\n${FRAGMENT_MAIN}`);
      if (!vs || !fs) throw new Error("shader allocation failed");
      program = gl.createProgram();
      if (!program) throw new Error("program allocation failed");
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) ?? "link error");
      }
    } catch (error) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      if (program) gl.deleteProgram(program);
      const message = error instanceof Error ? error.message : String(error);
      setFailed(message);
      onError?.(message);
      return;
    }

    setFailed(null);
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    // Build and upload the 8x8 Persian Glyph Texture Atlas to TEXTURE0 only when shader uses it
    let glyphTexture: WebGLTexture | null = null;
    if (def.scene.includes("u_glyphTex") || def.scene.includes("persianGlyph")) {
      glyphTexture = gl.createTexture();
      const atlasCanvas = buildPersianGlyphAtlas(glyphText, glyphFont);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, glyphTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
    }

    const u = {
      res: gl.getUniformLocation(program, "u_res"),
      time: gl.getUniformLocation(program, "u_time"),
      speed: gl.getUniformLocation(program, "u_speed"),
      scale: gl.getUniformLocation(program, "u_scale"),
      hue: gl.getUniformLocation(program, "u_hue"),
      warp: gl.getUniformLocation(program, "u_warp"),
      grain: gl.getUniformLocation(program, "u_grain"),
      mouse: gl.getUniformLocation(program, "u_mouse"),
      accent: gl.getUniformLocation(program, "u_accent"),
      glyphTex: gl.getUniformLocation(program, "u_glyphTex"),
      lens: gl.getUniformLocation(program, "u_lens"),
      chroma: gl.getUniformLocation(program, "u_chroma"),
      vignette: gl.getUniformLocation(program, "u_vignette"),
      mouseActive: gl.getUniformLocation(program, "u_mouseActive"),
      mouseMode: gl.getUniformLocation(program, "u_mouseMode"),
    };

    if (u.glyphTex !== null) {
      gl.uniform1i(u.glyphTex, 0);
    }

    const perfTier = document.documentElement.dataset.perfTier;
    const dprCap =
      !interactive || perfTier === "lite"
        ? 1
        : window.matchMedia("(max-width: 767px)").matches
          ? 1.25
          : perfTier === "ultra"
            ? 1.75
            : 1.4;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };
    resize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => resize()) : null;
    ro?.observe(canvas);

    let visible = true;
    let contextLost = gl.isContextLost();
    const isActive = () =>
      visible &&
      !contextLost &&
      !stateRef.current.paused &&
      !document.hidden &&
      !document.documentElement.dataset.introOpen;
    const started = performance.now();
    let lastNow = started;

    const loop = new ShaderFrameLoop({
      requestFrame: (callback) => requestAnimationFrame(callback),
      cancelFrame: (id) => cancelAnimationFrame(id),
      isActive,
      draw: (now) => {
        if (contextLost || gl.isContextLost()) return;
        const s = stateRef.current;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;

        const targetActive = s.interactive ? mouseTargetRef.current : 0;
        const alpha = 1 - Math.exp(-dt * 12);
        let nextActive = mouseActiveRef.current + (targetActive - mouseActiveRef.current) * alpha;
        if (Math.abs(targetActive - nextActive) < 0.001) nextActive = targetActive;
        mouseActiveRef.current = nextActive;

        if (nextActive < 0.02) {
          mouseSmoothRef.current[0] = mouseRef.current[0];
          mouseSmoothRef.current[1] = mouseRef.current[1];
        } else {
          const posAlpha = 1 - Math.exp(-dt * 26);
          mouseSmoothRef.current[0] += (mouseRef.current[0] - mouseSmoothRef.current[0]) * posAlpha;
          mouseSmoothRef.current[1] += (mouseRef.current[1] - mouseSmoothRef.current[1]) * posAlpha;
        }

        if (glyphTexture) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, glyphTexture);
        }
        gl.uniform2f(u.res, canvas.width, canvas.height);
        gl.uniform1f(u.time, (now - started) / 1000);
        gl.uniform1f(u.speed, s.speed);
        gl.uniform1f(u.scale, s.scale);
        gl.uniform1f(u.hue, s.hue);
        gl.uniform1f(u.warp, s.warp);
        gl.uniform1f(u.grain, s.grain);
        gl.uniform2f(u.mouse, mouseSmoothRef.current[0], mouseSmoothRef.current[1]);
        gl.uniform1f(u.lens, s.lens);
        gl.uniform1f(u.chroma, s.chroma);
        gl.uniform1f(u.vignette, s.vignette);
        gl.uniform1f(u.mouseActive, mouseActiveRef.current);
        gl.uniform1f(u.mouseMode, s.mouseMode);
        const [r, g, b] = accentRef.current;
        gl.uniform3f(u.accent, r, g, b);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    });
    frameLoopRef.current = loop;

    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      loop.refresh();
    };
    const onContextRestored = () => {
      contextLost = false;
      setRestoreNonce((n) => n + 1);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    const onVisibilityChange = () => loop.refresh();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("rtmlab:intro-visibility", onVisibilityChange);
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              visible = Boolean(entry?.isIntersecting);
              loop.refresh();
            },
            { threshold: 0.02 }
          )
        : null;
    io?.observe(canvas);
    loop.refresh();

    const updateMouse = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      mouseRef.current = [
        ((event.clientX - rect.left) / rect.width - 0.5) * 2,
        ((event.clientY - rect.top) / rect.height - 0.5) * -2,
      ];
      mouseTargetRef.current = 1;
    };
    const onEnter = (event: PointerEvent) => {
      updateMouse(event);
      if (mouseActiveRef.current < 0.02) {
        mouseSmoothRef.current = [...mouseRef.current];
      }
    };
    const onLeave = () => {
      mouseTargetRef.current = 0;
    };
    if (interactive) {
      canvas.addEventListener("pointerenter", onEnter, { passive: true });
      canvas.addEventListener("pointerdown", updateMouse, { passive: true });
      canvas.addEventListener("pointermove", updateMouse, { passive: true });
      canvas.addEventListener("pointerleave", onLeave, { passive: true });
      canvas.addEventListener("pointercancel", onLeave, { passive: true });
    } else {
      mouseTargetRef.current = 0;
      mouseActiveRef.current = 0;
    }

    return () => {
      loop.dispose();
      if (frameLoopRef.current === loop) frameLoopRef.current = null;
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("rtmlab:intro-visibility", onVisibilityChange);
      ro?.disconnect();
      io?.disconnect();
      canvas.removeEventListener("pointerenter", onEnter);
      canvas.removeEventListener("pointerdown", updateMouse);
      canvas.removeEventListener("pointermove", updateMouse);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointercancel", onLeave);
      if (!gl.isContextLost()) {
        gl.bindTexture(gl.TEXTURE_2D, null);
        if (glyphTexture) gl.deleteTexture(glyphTexture);
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
        if (buffer) gl.deleteBuffer(buffer);
        gl.useProgram(null);
        if (program) gl.deleteProgram(program);
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
      }
    };
  }, [def.id, def.scene, interactive, compileArmed, glyphText, glyphFont, onError, restoreNonce]);

  useEffect(() => {
    frameLoopRef.current?.refresh();
  }, [paused]);

  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-[#07070B]", className)}>
      <canvas
        ref={canvasRef}
        className="h-full w-full"
        aria-label={`پیش‌نمایش زنده شیدر ${def.nameFa}`}
      />
      {failed && (
        <div
          dir="ltr"
          className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 p-4 text-center font-mono text-[11px] text-rose-300"
        >
          <div className="mb-1 text-xs font-bold">Shader compile error</div>
          <pre className="max-w-full overflow-x-auto whitespace-pre-wrap text-[10px] text-zinc-400">
            {failed}
          </pre>
        </div>
      )}
    </div>
  );
};
