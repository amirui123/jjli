/**
 * Deterministic validator for `public/ai/dataset.json` and ChatML SFT pairs.
 * Used by `scripts/curate-ai-dataset.mjs` and `scripts/lib/dataset-validator.test.mjs`.
 */

const PHYSICAL_TAILWIND_RE =
  /(?:^|[\s"'`:])(-?(?:ml|mr|pl|pr|left|right)-(?:\d+|\[[^\]]+\]|auto|px|full|1\/2|1\/3|2\/3|1\/4|3\/4)|text-(?:left|right))(?=$|[\s"'`])/g;

const MOTION_TRANSITION_RE = /<motion\.[A-Za-z0-9_]+[^>]*\btransition-(?:all|transform)\b[^>]*>/g;

/**
 * Conservative token estimate for mixed Persian + TypeScript/TSX text.
 * @param {string} text
 * @returns {number}
 */
export function estimateTokens(text) {
  if (typeof text !== "string" || text.length === 0) return 0;
  return Math.ceil(text.length / 3.2);
}

/**
 * Detect physical directional Tailwind classes in TSX/class strings.
 * @param {string} code
 * @returns {string[]}
 */
export function findPhysicalCssViolations(code) {
  if (typeof code !== "string") return [];
  const matches = [];
  let m;
  PHYSICAL_TAILWIND_RE.lastIndex = 0;
  while ((m = PHYSICAL_TAILWIND_RE.exec(code)) !== null) {
    matches.push(m[1]);
  }
  return [...new Set(matches)];
}

/**
 * Detect `transition-all` / `transition-transform` applied directly to `<motion.*>` tags.
 * @param {string} code
 * @returns {string[]}
 */
export function findMotionTransitionViolations(code) {
  if (typeof code !== "string") return [];
  return code.match(MOTION_TRANSITION_RE) ?? [];
}

/**
 * Strip markdown code fences from assistant output to inspect TSX body.
 * @param {string} assistant
 * @returns {string}
 */
export function extractTsxBody(assistant) {
  if (typeof assistant !== "string") return "";
  const match = assistant.match(/```(?:tsx|typescript|jsx|ts)?\s*\n([\s\S]*?)```/i);
  return (match ? match[1] : assistant).trim();
}

/**
 * Validate a single dataset pair.
 * @param {Record<string, unknown>} pair
 * @param {number} index
 * @param {{ maxTokens?: number }} [options]
 */
export function validatePair(pair, index, options = {}) {
  const maxTokens = options.maxTokens ?? 4096;
  const errors = [];
  const prefix = `pairs[${index}]`;

  if (!pair || typeof pair !== "object") {
    return {
      ok: false,
      errors: [`${prefix}: entry must be an object`],
      key: "",
      estimatedTokens: 0,
    };
  }

  const requiredStrings = [
    "id",
    "category",
    "registry",
    "component",
    "system",
    "user",
    "assistant",
  ];
  for (const field of requiredStrings) {
    const val = pair[field];
    if (typeof val !== "string" || val.trim().length === 0) {
      errors.push(`${prefix}.${field}: must be a non-empty string`);
    }
  }

  const registry = typeof pair.registry === "string" ? pair.registry.trim() : "";
  const component = typeof pair.component === "string" ? pair.component.trim() : "";
  const key = registry && component ? `${registry}/${component}` : "";

  if (component === "index" || key === "animate-ui/index") {
    errors.push(`${prefix}: forbidden generic/filler component name "${key || component}"`);
  }

  if (!Array.isArray(pair.features) || pair.features.length === 0) {
    errors.push(`${prefix}.features: must be a non-empty array of tags`);
  } else if (pair.features.some((f) => typeof f !== "string" || f.trim().length === 0)) {
    errors.push(`${prefix}.features: every feature tag must be a non-empty string`);
  }

  if (!Array.isArray(pair.messages) || pair.messages.length !== 3) {
    errors.push(
      `${prefix}.messages: must contain exactly 3 ChatML messages [system, user, assistant]`
    );
  } else {
    const expectedRoles = ["system", "user", "assistant"];
    for (let i = 0; i < 3; i++) {
      const msg = pair.messages[i];
      if (!msg || typeof msg !== "object") {
        errors.push(`${prefix}.messages[${i}]: must be an object`);
        continue;
      }
      if (msg.role !== expectedRoles[i]) {
        errors.push(
          `${prefix}.messages[${i}].role: expected "${expectedRoles[i]}", got "${String(msg.role)}"`
        );
      }
      if (typeof msg.content !== "string" || msg.content.trim().length === 0) {
        errors.push(`${prefix}.messages[${i}].content: must be non-empty`);
      } else if (
        typeof pair[expectedRoles[i]] === "string" &&
        msg.content !== pair[expectedRoles[i]]
      ) {
        errors.push(
          `${prefix}.messages[${i}].content: must match top-level "${expectedRoles[i]}" field`
        );
      }
    }
  }

  const tsx = extractTsxBody(typeof pair.assistant === "string" ? pair.assistant : "");
  if (tsx.length < 80) {
    errors.push(`${prefix}.assistant: TSX implementation is too short (<80 chars)`);
  }
  const hasCodeSignals = /\b(export|function|const|class)\b/.test(tsx) && /<[A-Za-z]/.test(tsx);
  if (!hasCodeSignals) {
    errors.push(`${prefix}.assistant: must contain a React/TSX component definition and JSX`);
  }

  const physicalViolations = findPhysicalCssViolations(tsx);
  if (physicalViolations.length > 0) {
    errors.push(
      `${prefix}.assistant: banned physical directional Tailwind classes found: ${physicalViolations.join(", ")}`
    );
  }

  const motionViolations = findMotionTransitionViolations(tsx);
  if (motionViolations.length > 0) {
    errors.push(`${prefix}.assistant: transition-all/transition-transform found on <motion.*> tag`);
  }

  const totalTokens =
    estimateTokens(typeof pair.system === "string" ? pair.system : "") +
    estimateTokens(typeof pair.user === "string" ? pair.user : "") +
    estimateTokens(typeof pair.assistant === "string" ? pair.assistant : "");

  if (totalTokens > maxTokens) {
    errors.push(`${prefix}: estimated token count ${totalTokens} exceeds maxTokens=${maxTokens}`);
  }

  return {
    ok: errors.length === 0,
    errors,
    key,
    estimatedTokens: totalTokens,
  };
}

/**
 * Validate the full dataset payload (`public/ai/dataset.json`).
 * @param {unknown} dataset
 * @param {{ minPairs?: number, minRegistries?: number, maxTokens?: number }} [options]
 */
export function validateDataset(dataset, options = {}) {
  const minPairs = options.minPairs ?? 40;
  const minRegistries = options.minRegistries ?? 10;
  const maxTokens = options.maxTokens ?? 4096;
  const errors = [];

  if (!dataset || typeof dataset !== "object") {
    return {
      ok: false,
      errors: ["dataset: root must be an object"],
      stats: {
        total: 0,
        uniqueComponents: 0,
        uniqueUsers: 0,
        distinctRegistries: 0,
        registries: {},
        categories: {},
        maxTokens: 0,
      },
    };
  }

  const root = /** @type {Record<string, unknown>} */ (dataset);
  if (!Array.isArray(root.pairs)) {
    return {
      ok: false,
      errors: ["dataset.pairs: must be an array"],
      stats: {
        total: 0,
        uniqueComponents: 0,
        uniqueUsers: 0,
        distinctRegistries: 0,
        registries: {},
        categories: {},
        maxTokens: 0,
      },
    };
  }

  if (root.total !== root.pairs.length) {
    errors.push(
      `dataset.total (${String(root.total)}) !== dataset.pairs.length (${root.pairs.length})`
    );
  }
  if (root.pairs.length < minPairs) {
    errors.push(`dataset.pairs.length (${root.pairs.length}) < minimum required (${minPairs})`);
  }

  const seenComponents = new Set();
  const seenUsers = new Set();
  const registries = {};
  const categories = {};
  let maxObservedTokens = 0;

  for (let i = 0; i < root.pairs.length; i++) {
    const pair = root.pairs[i];
    const res = validatePair(pair, i, { maxTokens });
    errors.push(...res.errors);
    if (res.estimatedTokens > maxObservedTokens) {
      maxObservedTokens = res.estimatedTokens;
    }

    if (res.key) {
      if (seenComponents.has(res.key)) {
        errors.push(`duplicate registry/component "${res.key}" at pairs[${i}]`);
      } else {
        seenComponents.add(res.key);
      }
    }

    if (pair && typeof pair.user === "string" && pair.user.trim()) {
      const normalizedUser = pair.user.trim();
      if (seenUsers.has(normalizedUser)) {
        errors.push(`duplicate user prompt at pairs[${i}] for "${res.key || i}"`);
      } else {
        seenUsers.add(normalizedUser);
      }
    }

    if (pair && typeof pair.registry === "string" && pair.registry.trim()) {
      registries[pair.registry] = (registries[pair.registry] ?? 0) + 1;
    }
    if (pair && typeof pair.category === "string" && pair.category.trim()) {
      categories[pair.category] = (categories[pair.category] ?? 0) + 1;
    }
  }

  const distinctRegistries = Object.keys(registries).length;
  if (distinctRegistries < minRegistries) {
    errors.push(
      `distinct registries (${distinctRegistries}) < minimum required (${minRegistries})`
    );
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      total: root.pairs.length,
      uniqueComponents: seenComponents.size,
      uniqueUsers: seenUsers.size,
      distinctRegistries,
      registries,
      categories,
      maxTokens: maxObservedTokens,
    },
  };
}
