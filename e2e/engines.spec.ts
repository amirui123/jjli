import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import {
  cleanupPersianText,
  generateIranianShebaFromBban,
  generateShebaFromCard,
  validateIranianSheba,
} from "../src/engines/persianEngines";
import { FRAGMENT_MAIN, SHADER_PRELUDE, SHADERS } from "../src/engines/shaderLab";
import {
  PROMPT_RECIPES,
  TARGET_MODELS,
  compilePrompt,
  validateDatasetClient,
  type TargetModelId,
} from "../src/engines/aiPromptRecipes";

test.describe("Persian engine regressions", () => {
  test("joins Persian prefixes and suffixes and normalizes Arabic forms", () => {
    const result = cleanupPersianText("می خواهم کتاب ها را برای كودکان بنویسم 123");
    expect(result.cleaned).toBe("می‌خواهم کتاب‌ها را برای کودکان بنویسم ۱۲۳");
    expect(result.fixesCount).toBeGreaterThan(0);
  });

  test("generates and validates a 26-character Iranian IBAN from a real BBAN", () => {
    const bban = "0561234567890123456789";
    const iban = generateIranianShebaFromBban(bban);
    expect(iban).toMatch(/^IR\d{24}$/);
    expect(iban).toHaveLength(26);
    expect(validateIranianSheba(iban)).toBe(true);
    expect(validateIranianSheba(`${iban.slice(0, -1)}0`)).toBe(false);
  });

  test("refuses to fabricate an IBAN from a card number", () => {
    expect(() => generateShebaFromCard("6037991234567890")).toThrow();
  });
});

test.describe("ShaderLab & AI engine regressions", () => {
  test("GLSL shader removes global mouse shift and binds optical lens uniforms", () => {
    expect(SHADERS.length).toBe(26);
    expect(FRAGMENT_MAIN).not.toMatch(/scene\s*\(\s*p\s*\+\s*u_mouse\s*\*\s*0\.35/);
    expect(SHADER_PRELUDE).toContain("uniform float u_lens");
    expect(SHADER_PRELUDE).toContain("uniform float u_chroma");
    expect(SHADER_PRELUDE).toContain("uniform float u_vignette");
    expect(SHADER_PRELUDE).toContain("uniform float u_mouseActive");
  });

  test("AI prompt compiler produces 10 distinct recipe architectures across 5 models", () => {
    expect(PROMPT_RECIPES.length).toBeGreaterThanOrEqual(10);
    expect(TARGET_MODELS.length).toBeGreaterThanOrEqual(5);
    const outputs = new Set(
      PROMPT_RECIPES.map((r) =>
        compilePrompt({
          recipeId: r.id,
          targetModel: "claude-4-sonnet",
          outputLevel: "architecture-code",
          customTask: "نمای آزمایشی",
          enforceIranFintech: false,
          enforceZeroCls: true,
          enforceOledSafe: true,
        })
      )
    );
    expect(outputs.size).toBe(PROMPT_RECIPES.length);

    const models: TargetModelId[] = [
      "claude-4-sonnet",
      "gpt-4o",
      "o3",
      "gemini-2.5-pro",
      "cursor-agent",
    ];
    const modelOutputs = new Set(
      models.map((m) =>
        compilePrompt({
          recipeId: PROMPT_RECIPES[0].id,
          targetModel: m,
          outputLevel: "production-tests",
          customTask: "نمای آزمایشی",
          enforceIranFintech: true,
          enforceZeroCls: true,
          enforceOledSafe: true,
        })
      )
    );
    expect(modelOutputs.size).toBe(5);
  });

  test("public/ai/dataset.json passes diversity validation across 12 registries", () => {
    const raw = fs.readFileSync(path.join(process.cwd(), "public", "ai", "dataset.json"), "utf8");
    const parsed = JSON.parse(raw);
    const report = validateDatasetClient(parsed.pairs ?? [], 4096);
    expect(report.ok).toBe(true);
    expect(report.uniqueComponents).toBeGreaterThanOrEqual(40);
    expect(report.distinctRegistries).toBeGreaterThanOrEqual(12);
    expect(report.maxTokens).toBeLessThanOrEqual(4096);
  });
});
