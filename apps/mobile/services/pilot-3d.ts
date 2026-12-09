/**
 * Pilot text-free art overlays by word ID (LAN/static media).
 * Grade 1: batch-d1. Grade 2 genuine pilot: batch-d2.
 * Does NOT write to the database or modify Grade 1 D1 map entries.
 *
 * Disable D1: EXPO_PUBLIC_PILOT_3D_BATCH_D1=0
 * Disable D2: EXPO_PUBLIC_PILOT_3D_BATCH_D2=0
 */
import pilotMapD1 from "../data/pilot-batch-d1.json";
import pilotMapD2 from "../data/pilot-batch-d2.json";

type PilotMap = {
  enabledByDefault?: boolean;
  batch?: string;
  byWordId: Record<string, string>;
};

const mapD1 = pilotMapD1 as PilotMap;
const mapD2 = pilotMapD2 as PilotMap;

function apiOrigin(): string {
  const api =
    process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ??
    // Match apps/mobile/services/api.ts production default (never bake LAN/localhost).
    "https://api.siwiapp.shop/api";
  return api.replace(/\/api$/i, "");
}

function absoluteMediaUrl(rel: string): string {
  if (/^https?:\/\//i.test(rel)) return rel;
  return `${apiOrigin()}${rel.startsWith("/") ? rel : `/${rel}`}`;
}

export function isPilot3dBatchD1Enabled(): boolean {
  const flag = process.env.EXPO_PUBLIC_PILOT_3D_BATCH_D1;
  if (flag === "0" || flag === "false") return false;
  if (flag === "1" || flag === "true") return true;
  return mapD1.enabledByDefault !== false;
}

export function isPilot3dBatchD2Enabled(): boolean {
  const flag = process.env.EXPO_PUBLIC_PILOT_3D_BATCH_D2;
  if (flag === "0" || flag === "false") return false;
  if (flag === "1" || flag === "true") return true;
  return mapD2.enabledByDefault !== false;
}

export function hasPilot3dBatchD1Image(wordId?: string | null): boolean {
  if (!isPilot3dBatchD1Enabled() || !wordId) return false;
  return Boolean(mapD1.byWordId[wordId]);
}

export function hasPilot3dBatchD2Image(wordId?: string | null): boolean {
  if (!isPilot3dBatchD2Enabled() || !wordId) return false;
  return Boolean(mapD2.byWordId[wordId]);
}

/** True when any pilot overlay (D1 or D2) applies — text-free Image path. */
export function hasPilot3dImage(wordId?: string | null): boolean {
  return hasPilot3dBatchD1Image(wordId) || hasPilot3dBatchD2Image(wordId);
}

/** Absolute http(s) URL for Grade 1 batch-d1, or null. */
export function getPilot3dImageUrl(wordId?: string | null): string | null {
  if (!hasPilot3dBatchD1Image(wordId)) return null;
  const rel = mapD1.byWordId[wordId!];
  if (!rel) return null;
  return absoluteMediaUrl(rel);
}

/** Absolute http(s) URL for Grade 2 batch-d2, or null. */
export function getPilot3dBatchD2ImageUrl(wordId?: string | null): string | null {
  if (!hasPilot3dBatchD2Image(wordId)) return null;
  const rel = mapD2.byWordId[wordId!];
  if (!rel) return null;
  return absoluteMediaUrl(rel);
}

/**
 * Prefer pilot overlays when present; otherwise keep the legacy imageUrl.
 * Order: Grade 1 D1 → Grade 2 D2 → legacy https.
 * Legacy DB values are never modified.
 */
export function resolveVocabImageUrl(
  wordId?: string | null,
  legacyImageUrl?: string | null
): string | null {
  const d1 = getPilot3dImageUrl(wordId);
  if (d1) return d1;
  const d2 = getPilot3dBatchD2ImageUrl(wordId);
  if (d2) return d2;
  const legacy = legacyImageUrl?.trim() || null;
  if (legacy && /^https?:\/\//i.test(legacy)) return legacy;
  return null;
}

export function pilot3dBatchD1Count(): number {
  return Object.keys(mapD1.byWordId || {}).length;
}

export function pilot3dBatchD2Count(): number {
  return Object.keys(mapD2.byWordId || {}).length;
}
