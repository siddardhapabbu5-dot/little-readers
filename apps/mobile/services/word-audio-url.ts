/** Pure URL / path helpers for Grade 1 recorded audio (no native deps). */

export function mediaOriginFromApiUrl(apiUrl: string): string {
  return apiUrl.replace(/\/api\/?$/, "");
}

export function audioFileSlug(word: string): string {
  return (
    String(word)
      .trim()
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "word"
  );
}

export function expectedGrade1AudioPath(categoryCode: string, word: string): string {
  return `grade1/${categoryCode}/${audioFileSlug(word)}.mp3`;
}

export function isLegacyPlaceholderAudioUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  // Known non-existent placeholders (404 on staging/prod audits).
  if (/\/assets\/audio\/level1\//i.test(url)) return true;
  // Prior word-id MP3 paths under /media/vocab/audio/ (folder never populated).
  if (/\/media\/vocab\/audio\//i.test(url) && !/\/media\/vocab\/grade1\//i.test(url)) {
    return true;
  }
  return false;
}

export function isUsableRecordedAudioUrl(url: string | null | undefined): boolean {
  if (!url || !String(url).trim()) return false;
  if (isLegacyPlaceholderAudioUrl(url)) return false;
  return true;
}

export function resolvePlayableAudioUrl(
  audioUrl: string | null | undefined,
  apiUrl: string
): string | null {
  if (!isUsableRecordedAudioUrl(audioUrl)) return null;
  const raw = String(audioUrl).trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  const origin = mediaOriginFromApiUrl(apiUrl);
  if (raw.startsWith("/")) return `${origin}${raw}`;
  return `${origin}/${raw}`;
}
