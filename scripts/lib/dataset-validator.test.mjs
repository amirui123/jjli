import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  findMotionTransitionViolations,
  findPhysicalCssViolations,
  validateDataset,
  validatePair,
} from "./dataset-validator.mjs";

function makePair(index, overrides = {}) {
  const registry = overrides.registry ?? `registry-${index % 12}`;
  const component = overrides.component ?? `group-${index}/panel-${index}`;
  const system = overrides.system ?? "You are an RTL-First React & Motion design engineer.";
  const user =
    overrides.user ??
    `کامپوننت ${component} را از مجموعه ${registry} با پشتیبانی RTL و فونت Vazirmatn بساز.`;
  const assistant =
    overrides.assistant ??
    [
      "```tsx",
      "import React from 'react';",
      "export function DemoWidget() {",
      '  return <div dir="rtl" className="ms-2 pe-4 text-start bg-[#05060A]">نمونه</div>;',
      "}",
      "```",
    ].join("\n");

  const base = {
    id: `rtl-motion-${String(index + 1).padStart(3, "0")}`,
    category: "cards-layout",
    registry,
    component,
    features: ["rtl-logical-css", "dark-oled", "typescript"],
    system,
    user,
    assistant,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
      { role: "assistant", content: assistant },
    ],
  };
  return { ...base, ...overrides };
}

function makeValidDataset(count = 40) {
  const pairs = Array.from({ length: count }, (_, i) => makePair(i));
  return { total: pairs.length, pairs };
}

test("accepts a clean 40-pair ChatML dataset across 12 registries", () => {
  const ds = makeValidDataset(40);
  const result = validateDataset(ds);
  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.equal(result.stats.total, 40);
  assert.equal(result.stats.uniqueComponents, 40);
  assert.equal(result.stats.uniqueUsers, 40);
  assert.equal(result.stats.distinctRegistries, 12);
});

test("rejects animate-ui/index filler and bare index component names", () => {
  const ds = makeValidDataset(40);
  ds.pairs[0] = makePair(0, { registry: "animate-ui", component: "index" });
  ds.pairs[1] = makePair(1, { registry: "smooth-ui", component: "index" });

  const result = validateDataset(ds);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes("animate-ui/index")));
  assert.ok(result.errors.some((e) => e.includes("smooth-ui/index")));
});

test("rejects duplicate registry/component and duplicate user prompts", () => {
  const ds = makeValidDataset(40);
  ds.pairs[5] = makePair(5, {
    registry: ds.pairs[0].registry,
    component: ds.pairs[0].component,
  });
  ds.pairs[6] = makePair(6, {
    user: ds.pairs[1].user,
    messages: [
      { role: "system", content: ds.pairs[1].system },
      { role: "user", content: ds.pairs[1].user },
      { role: "assistant", content: ds.pairs[1].assistant },
    ],
  });

  const result = validateDataset(ds);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes("duplicate registry/component")));
  assert.ok(result.errors.some((e) => e.includes("duplicate user prompt")));
});

test("rejects fewer than 40 pairs, total mismatch, or fewer than 10 distinct registries", () => {
  const tooSmall = makeValidDataset(39);
  assert.equal(validateDataset(tooSmall).ok, false);

  const mismatchedTotal = makeValidDataset(40);
  mismatchedTotal.total = 41;
  assert.equal(validateDataset(mismatchedTotal).ok, false);

  const lowDiversity = makeValidDataset(40);
  lowDiversity.pairs = lowDiversity.pairs.map((p, i) => makePair(i, { registry: `reg-${i % 5}` }));
  const divRes = validateDataset(lowDiversity);
  assert.equal(divRes.ok, false);
  assert.ok(divRes.errors.some((e) => e.includes("distinct registries")));
});

test("rejects missing or inconsistent ChatML messages", () => {
  const broken = makePair(0, {
    messages: [
      { role: "system", content: "sys" },
      { role: "user", content: "" },
    ],
  });
  const res = validatePair(broken, 0);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("messages")));
});

test("detects banned physical directional Tailwind classes and motion transition-all", () => {
  const badCode = [
    "```tsx",
    "import { motion } from 'framer-motion';",
    "export function BadCard() {",
    '  return <motion.div className="ml-4 pr-2 text-left transition-all">bad</motion.div>;',
    "}",
    "```",
  ].join("\n");

  assert.deepEqual(findPhysicalCssViolations(badCode), ["ml-4", "pr-2", "text-left"]);
  assert.equal(findMotionTransitionViolations(badCode).length, 1);

  const res = validatePair(
    makePair(0, {
      assistant: badCode,
      messages: [
        { role: "system", content: "You are an RTL-First React & Motion design engineer." },
        { role: "user", content: "کامپوننت تست" },
        { role: "assistant", content: badCode },
      ],
    }),
    0
  );
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("banned physical directional Tailwind classes")));
  assert.ok(res.errors.some((e) => e.includes("transition-all/transition-transform")));
});

test("rejects pairs exceeding maxTokens limit", () => {
  const huge = "x".repeat(16000);
  const res = validatePair(
    makePair(0, {
      assistant: `\`\`\`tsx\nexport function Big() { return <div>${huge}</div>; }\n\`\`\``,
      messages: [
        { role: "system", content: "You are an RTL-First React & Motion design engineer." },
        { role: "user", content: "کامپوننت بزرگ" },
        {
          role: "assistant",
          content: `\`\`\`tsx\nexport function Big() { return <div>${huge}</div>; }\n\`\`\``,
        },
      ],
    }),
    0,
    { maxTokens: 4096 }
  );
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("exceeds maxTokens")));
});

test("committed public/ai/dataset.json passes full validation", () => {
  const datasetPath = path.resolve("public/ai/dataset.json");
  const raw = fs.readFileSync(datasetPath, "utf8");
  const dataset = JSON.parse(raw);
  const result = validateDataset(dataset, {
    minPairs: 40,
    minRegistries: 10,
    maxTokens: 4096,
  });

  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.ok(result.stats.total >= 40);
  assert.equal(result.stats.uniqueComponents, result.stats.total);
  assert.equal(result.stats.uniqueUsers, result.stats.total);
  assert.ok(result.stats.distinctRegistries >= 10);
});
