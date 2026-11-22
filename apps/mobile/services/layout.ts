/**
 * Native Android phone / tablet breakpoints (T-UI-03).
 * Designed for dp widths; does not apply to website or iOS-specific layouts.
 */
export const ANDROID_PHONE_MAX_WIDTH = 599;
export const ANDROID_TABLET_MIN_WIDTH = 600;
export const ANDROID_LARGE_TABLET_MIN_WIDTH = 900;

export type AndroidLayoutKind = "phone" | "tablet" | "largeTablet";

export function androidLayoutKind(width: number): AndroidLayoutKind {
  if (width >= ANDROID_LARGE_TABLET_MIN_WIDTH) return "largeTablet";
  if (width >= ANDROID_TABLET_MIN_WIDTH) return "tablet";
  return "phone";
}

export function isTabletWidth(width: number): boolean {
  return width >= ANDROID_TABLET_MIN_WIDTH;
}

/** Content column max width so tablets do not stretch cards edge-to-edge. */
export function contentMaxWidth(width: number): number | undefined {
  const kind = androidLayoutKind(width);
  if (kind === "largeTablet") return 840;
  if (kind === "tablet") return 720;
  return undefined;
}

/** Category / feature grid columns by width. */
export function gridColumns(width: number): number {
  const kind = androidLayoutKind(width);
  if (kind === "largeTablet") return 3;
  if (kind === "tablet") return 2;
  return 2;
}
