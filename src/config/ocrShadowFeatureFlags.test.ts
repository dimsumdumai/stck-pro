import { describe, expect, it } from "vitest";

import imageUploaderSource from "../components/upload/ImageUploader.tsx?raw";
import { isEnabledFeatureFlag } from "./ocrShadowFeatureFlags";

describe("OCR shadow feature flags", () => {
  it("default OFF dan hanya aktif untuk nilai true eksplisit", () => {
    expect(isEnabledFeatureFlag(undefined)).toBe(false);
    expect(isEnabledFeatureFlag("false")).toBe(false);
    expect(isEnabledFeatureFlag("TRUE")).toBe(false);
    expect(isEnabledFeatureFlag(false)).toBe(false);
    expect(isEnabledFeatureFlag("true")).toBe(true);
    expect(isEnabledFeatureFlag(true)).toBe(true);
  });

  it("entry single upload tidak mengimport runtime shadow secara statis", () => {
    expect(imageUploaderSource).toMatch(
      /await import\(\s*["']\.\.\/\.\.\/services\/ocrShadow\/runtime["']\s*\)/,
    );
    expect(imageUploaderSource).not.toMatch(
      /from\s+["']\.\.\/\.\.\/services\/ocrShadow\/runtime["']/,
    );
  });
});
