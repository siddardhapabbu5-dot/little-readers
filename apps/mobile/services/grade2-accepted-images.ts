/**
 * Grade 2 accepted flat JPG overlay (910) — LAN static delivery only.
 * Not interactive 3D. Does not modify DB imageUrl rows.
 *
 * Disable with EXPO_PUBLIC_GRADE2_ACCEPTED_IMAGES=0
 */
import acceptedMap from "../data/grade2-accepted-images.json";

type AcceptedMap = {
  enabledByDefault?: boolean;
  batch?: string;
  byWordId: Record<string, string>;
};

const map = acceptedMap as AcceptedMap;

function apiOrigin(): string {
  const api =
    process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ??
    "https://api.siwiapp.shop/api";
  return api.replace(/\/api$/i, "");
}

export function isGrade2AcceptedImagesEnabled(): boolean {
  const flag = process.env.EXPO_PUBLIC_GRADE2_ACCEPTED_IMAGES;
  if (flag === "0" || flag === "false") return false;
  if (flag === "1" || flag === "true") return true;
  return map.enabledByDefault !== false;
}

export function hasGrade2AcceptedImage(wordId?: string | null): boolean {
  if (!isGrade2AcceptedImagesEnabled() || !wordId) return false;
  return Boolean(map.byWordId[wordId]);
}

/** Absolute http(s) URL for an accepted Grade 2 JPG, or null. */
export function getGrade2AcceptedImageUrl(wordId?: string | null): string | null {
  if (!hasGrade2AcceptedImage(wordId)) return null;
  const rel = map.byWordId[wordId!];
  if (!rel) return null;
  if (/^https?:\/\//i.test(rel)) return rel;
  return `${apiOrigin()}${rel.startsWith("/") ? rel : `/${rel}`}`;
}

export function grade2AcceptedImageCount(): number {
  return Object.keys(map.byWordId || {}).length;
}
