export function isEnabledFeatureFlag(
  value: string | boolean | undefined,
): boolean {
  return value === true || value === "true";
}

export const OCR_SHADOW_MODE_ENABLED =
  import.meta.env.VITE_ENABLE_OCR_SHADOW_MODE === "true";

export const OCR_SHADOW_RAW_DEBUG_ENABLED =
  import.meta.env.VITE_ENABLE_OCR_SHADOW_RAW_DEBUG ===
  "true";
