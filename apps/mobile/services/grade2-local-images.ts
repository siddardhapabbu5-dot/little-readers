/**
 * Local Grade 2 vocab image overlay (remediation v3).
 * Bundled PNGs keyed by wordId — no database writes.
 *
 * Disable with EXPO_PUBLIC_GRADE2_LOCAL_IMAGES=0
 */
import type { ImageSourcePropType } from "react-native";
import {
  GRADE2_LOCAL_IMAGE_BATCH,
  grade2LocalImagesByWordId,
} from "../data/grade2-local-images";

export { GRADE2_LOCAL_IMAGE_BATCH };

export function isGrade2LocalImagesEnabled(): boolean {
  const flag = process.env.EXPO_PUBLIC_GRADE2_LOCAL_IMAGES;
  if (flag === "0" || flag === "false") return false;
  if (flag === "1" || flag === "true") return true;
  // Default on for local Android integration of the approved 140-pack.
  return true;
}

export function hasGrade2LocalImage(wordId?: string | null): boolean {
  if (!isGrade2LocalImagesEnabled() || !wordId) return false;
  return Object.prototype.hasOwnProperty.call(grade2LocalImagesByWordId, wordId);
}

export function getGrade2LocalImageSource(
  wordId?: string | null
): ImageSourcePropType | null {
  if (!hasGrade2LocalImage(wordId)) return null;
  return grade2LocalImagesByWordId[wordId!] ?? null;
}

export function grade2LocalImageCount(): number {
  return Object.keys(grade2LocalImagesByWordId).length;
}
