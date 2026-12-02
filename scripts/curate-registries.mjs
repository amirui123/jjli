#!/usr/bin/env node
/**
 * Curates committed registry chunks in place when vendored `toolkit/` is absent:
 *
 *   public/regcode/chunks/<regId>/*.json  ->  pruned, sorted (byCodeUnit), re-chunked (120/chunk)
 *   src/data/registryFiles.ts             ->  regenerated manifest matching chunks 1:1
 *
 * Removes 1,728 non-component entries (Next.js routes, tests, JSON metadata,
 * effect-ui catalog/helper files, empty 0B stubs, and <480B export-only index barrels)
 * leaving exactly 3,160 real component files. Idempotent on subsequent runs.
 */
import fs from "node:fs";
import path from "node:path";

const CHUNKS_ROOT = "public/regcode/chunks";
const OUT_TS = "src/data/registryFiles.ts";
const CHUNK_SIZE = 120;
const EXPECTED_KEPT = 3160;

const ROUTE_FILENAMES = new Set([
  "page.tsx",
  "page.ts",
  "layout.tsx",
  "layout.ts",
  "loading.tsx",
  "error.tsx",
  "not-found.tsx",
  "route.ts",
  "middleware.ts",
  "robots.ts",
  "sitemap.ts",
]);

const EFFECT_UI_ROOT_HELPERS = new Set([
  "prop-type-text.ts",
  "prop-vocabulary.ts",
  "registry-item.ts",
  "text-controls.ts",
]);

const REGISTRY_LABELS = {
  "animate-ui": "Animate UI",
  "cult-ui-registry": "Cult UI",
  "effect-ui": "Effect UI",
  "eldora-ui": "Eldora UI",
  "fancy-components": "Fancy",
  "kokonut-ui": "Kokonut UI",
  "magic-ui-registry": "Magic UI",
  "motion-primitives": "Motion Primitives",
  "persian-blocks-and-calendar": "بلوک‌های فارسی",
  "react-bits-ts-tailwind": "React Bits",
  "smooth-ui": "Smooth UI",
  "tailark-blocks": "Tailark",
};

const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Classify a chunk entry as kept ("keep") or a specific removal reason.
 * @param {string} regId
 * @param {{ p: string, s: number, c: string }} item
 * @returns {"keep" | "json" | "test" | "nextjsRoute" | "effectCatalogDeps" | "effectRootHelper" | "emptyStub" | "smallIndexBarrel"}
 */
function classifyEntry(regId, item) {
  const relPath = item.p;
  const base = path.posix.basename(relPath);
  const ext = path.posix.extname(relPath).toLowerCase();

  if (ext === ".json") return "json";
  if (/\.(test|spec)\.[^.]+$/i.test(base)) return "test";
  if (ROUTE_FILENAMES.has(base)) return "nextjsRoute";
  if (regId === "effect-ui" && (/^catalog.*\.ts$/i.test(base) || base === "dependencies.ts")) {
    return "effectCatalogDeps";
  }
  if (regId === "effect-ui" && EFFECT_UI_ROOT_HELPERS.has(base)) {
    return "effectRootHelper";
  }

  const content = typeof item.c === "string" ? item.c : "";
  const bytes = Buffer.byteLength(content, "utf8");
  if (bytes === 0) return "emptyStub";

  const trimmed = content.trim();
  const hasImpl =
    /\b(function|class|const|let|var)\b/.test(trimmed) ||
    /<[A-Za-z]/.test(trimmed) ||
    /\bexport\s+default\s+(?!from\b)/.test(trimmed);

  if (bytes < 480 && (base === "index.ts" || base === "index.tsx") && !hasImpl) {
    return "smallIndexBarrel";
  }

  return "keep";
}

function readRegistryChunks(regDir) {
  const chunkFiles = fs
    .readdirSync(regDir)
    .filter((f) => /^\d+\.json$/.test(f))
    .sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10));

  const entries = [];
  for (const file of chunkFiles) {
    const raw = fs.readFileSync(path.join(regDir, file), "utf8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error(`Invalid chunk array in ${path.join(regDir, file)}`);
    }
    for (const entry of parsed) {
      entries.push(entry);
    }
  }
  return { chunkFiles, entries };
}

if (!fs.existsSync(CHUNKS_ROOT)) {
  throw new Error(`Missing registry chunks directory: ${CHUNKS_ROOT}`);
}

const removalCounts = {
  json: 0,
  test: 0,
  nextjsRoute: 0,
  effectCatalogDeps: 0,
  effectRootHelper: 0,
  emptyStub: 0,
  smallIndexBarrel: 0,
};

const registryIds = fs
  .readdirSync(CHUNKS_ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort(byCodeUnit);

const curatedRegistries = [];
let totalInput = 0;
let totalKept = 0;
let totalRemoved = 0;

for (const regId of registryIds) {
  const regDir = path.join(CHUNKS_ROOT, regId);
  const { chunkFiles, entries } = readRegistryChunks(regDir);
  totalInput += entries.length;

  const seenPaths = new Set();
  const kept = [];
  let regRemoved = 0;

  for (const item of entries) {
    if (seenPaths.has(item.p)) continue;
    seenPaths.add(item.p);

    const reason = classifyEntry(regId, item);
    if (reason === "keep") {
      const content = typeof item.c === "string" ? item.c : "";
      const bytes = Buffer.byteLength(content, "utf8");
      kept.push({ p: item.p, s: bytes, c: content });
    } else {
      removalCounts[reason]++;
      regRemoved++;
      totalRemoved++;
    }
  }

  kept.sort((a, b) => byCodeUnit(a.p, b.p));
  totalKept += kept.length;

  curatedRegistries.push({
    id: regId,
    label: REGISTRY_LABELS[regId] ?? regId,
    regDir,
    oldChunkFiles: chunkFiles,
    kept,
    removed: regRemoved,
    inputCount: entries.length,
  });
}

if (totalKept !== EXPECTED_KEPT) {
  throw new Error(
    `Expected exactly ${EXPECTED_KEPT} real component files, got ${totalKept} (input=${totalInput}, removed=${totalRemoved}).`
  );
}

let totalChunks = 0;
let staleChunksDeleted = 0;

for (const reg of curatedRegistries) {
  const newChunkCount = Math.ceil(reg.kept.length / CHUNK_SIZE);
  totalChunks += newChunkCount;

  // Remove stale extra chunk files when chunk counts shrink
  for (const oldFile of reg.oldChunkFiles) {
    const idx = Number.parseInt(oldFile, 10);
    if (idx >= newChunkCount) {
      fs.unlinkSync(path.join(reg.regDir, oldFile));
      staleChunksDeleted++;
    }
  }

  // Write updated sorted chunks (skip rewrite if identical)
  for (let chunkIdx = 0; chunkIdx < newChunkCount; chunkIdx++) {
    const slice = reg.kept.slice(chunkIdx * CHUNK_SIZE, (chunkIdx + 1) * CHUNK_SIZE);
    const outPath = path.join(reg.regDir, `${chunkIdx}.json`);
    const nextJson = JSON.stringify(slice);
    if (!fs.existsSync(outPath) || fs.readFileSync(outPath, "utf8") !== nextJson) {
      fs.writeFileSync(outPath, nextJson);
    }
  }

  console.log(
    `${reg.id.padEnd(28)} ${String(reg.inputCount).padStart(5)} -> ${String(reg.kept.length).padStart(5)} kept (-${String(reg.removed).padStart(4)}) · ${String(newChunkCount).padStart(2)} chunks`
  );
}

const manifestPayload = curatedRegistries.map((r) => {
  const totalFiles = r.kept.length;
  const sourceFiles = totalFiles;
  const readable = totalFiles;
  const chunks = Math.ceil(readable / CHUNK_SIZE);
  return {
    id: r.id,
    label: r.label,
    totalFiles,
    sourceFiles,
    readable,
    chunks,
    files: r.kept.map((item) => [item.p, item.s]),
  };
});

const totalSource = manifestPayload.reduce((acc, r) => acc + r.sourceFiles, 0);

const header = `/**
 * AUTO-GENERATED by scripts/curate-registries.mjs — do not edit by hand.
 * ${manifestPayload.length} registries · ${totalKept} files · ${totalChunks} lazy chunks.
 *
 * Paths are sorted with code-unit comparison, matching the generator, so the
 * client can compute chunk = floor(index / ${CHUNK_SIZE}) without an index payload.
 */
export interface RegistryFiles {
  id: string;
  label: string;
  totalFiles: number;
  sourceFiles: number;
  readable: number;
  chunks: number;
  files: [string, number][];
}

export const CHUNK_SIZE = ${CHUNK_SIZE};

export const REGISTRY_FILES: RegistryFiles[] = `;

fs.mkdirSync(path.dirname(OUT_TS), { recursive: true });
fs.writeFileSync(OUT_TS, `${header}${JSON.stringify(manifestPayload, null, 0)};\n`);

console.log("\nRemoval summary:", removalCounts);
console.log(
  `Total input=${totalInput} · removed=${totalRemoved} · kept=${totalKept} (${totalSource} source) · chunks=${totalChunks} · stale chunks deleted=${staleChunksDeleted}`
);
