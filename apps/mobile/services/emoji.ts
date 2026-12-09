import type { ImageSourcePropType } from "react-native";
import { getGrade2AcceptedImageUrl } from "./grade2-accepted-images";
import { getGrade2LocalImageSource, hasGrade2LocalImage } from "./grade2-local-images";
import { getPilot3dBatchD2ImageUrl, getPilot3dImageUrl } from "./pilot-3d";

/**
 * Excel A–Z sheets often store private font glyphs that render as □ on phones.
 * Hide those; keep real Unicode emoji for parent/kid play.
 *
 * 📚 is the import/category default — not a word-specific picture. Treat it as
 * missing so Listen/Matching can show a letter badge instead of four identical books.
 */
const GENERIC_PLACEHOLDERS = new Set(["📚", "📝", "🔤", "❓", "□", "�", "?"]);

export function isGenericPlaceholderEmoji(raw?: string | null): boolean {
  return GENERIC_PLACEHOLDERS.has((raw ?? "").trim());
}

export function displayEmoji(raw?: string | null, fallback = "🔤"): string {
  const s = (raw ?? "").trim();
  if (!s || s === "?" || s === "□" || s === "�") return fallback;
  if (GENERIC_PLACEHOLDERS.has(s)) return fallback;
  let hasEmoji = false;
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    if (cp === 0xfe0f || cp === 0x200d) continue;
    if (cp >= 0xe000 && cp <= 0xfaff) return fallback;
    if (
      (cp >= 0x1f300 && cp <= 0x1faff) ||
      (cp >= 0x1f000 && cp <= 0x1f2ff) ||
      (cp >= 0x2600 && cp <= 0x27bf) ||
      (cp >= 0x2300 && cp <= 0x23ff) ||
      (cp >= 0x2b00 && cp <= 0x2bff)
    ) {
      hasEmoji = true;
    }
  }
  return hasEmoji ? s : fallback;
}

export type PlayOptionVisual = {
  kind: "image" | "emoji" | "letter";
  /** Remote https URL when using network/pilot/accepted media. */
  imageUrl: string | null;
  /** Bundled Metro require() source for local Grade 2 (or similar) assets. */
  imageSource: ImageSourcePropType | null;
  letter: string;
  emoji: string;
  /** True when the active image is a local Grade 2 remediation asset. */
  usingGrade2Local: boolean;
};

/**
 * Picture for Listen / Matching.
 * Priority: G1 D1 → G2 D2 → G2 local 140 PNG → G2 accepted 910 JPG (LAN) → legacy URL → emoji → letter.
 * Missing map entries never substitute another word's image.
 */
export function playOptionVisual(opt: {
  text?: string | null;
  emoji?: string | null;
  imageUrl?: string | null;
  letter?: string | null;
  /** When set, may overlay pilot / local / accepted Grade 2 art (no DB write). */
  wordId?: string | null;
}): PlayOptionVisual {
  const letter = (
    opt.letter ||
    (opt.text ?? "").trim().charAt(0) ||
    "?"
  ).toUpperCase();
  const emoji = displayEmoji(opt.emoji, "");

  const d1 = getPilot3dImageUrl(opt.wordId);
  if (d1) {
    return {
      kind: "image",
      imageUrl: d1,
      imageSource: null,
      letter,
      emoji: emoji || "🔤",
      usingGrade2Local: false,
    };
  }

  const d2 = getPilot3dBatchD2ImageUrl(opt.wordId);
  if (d2) {
    return {
      kind: "image",
      imageUrl: d2,
      imageSource: null,
      letter,
      emoji: emoji || "🔤",
      usingGrade2Local: false,
    };
  }

  if (hasGrade2LocalImage(opt.wordId)) {
    const src = getGrade2LocalImageSource(opt.wordId);
    if (src) {
      return {
        kind: "image",
        imageUrl: null,
        imageSource: src,
        letter,
        emoji: emoji || "🔤",
        usingGrade2Local: true,
      };
    }
  }

  const accepted = getGrade2AcceptedImageUrl(opt.wordId);
  if (accepted) {
    return {
      kind: "image",
      imageUrl: accepted,
      imageSource: null,
      letter,
      emoji: emoji || "🔤",
      usingGrade2Local: false,
    };
  }

  const legacy = opt.imageUrl?.trim() || null;
  if (legacy && /^https?:\/\//i.test(legacy)) {
    return {
      kind: "image",
      imageUrl: legacy,
      imageSource: null,
      letter,
      emoji: emoji || "🔤",
      usingGrade2Local: false,
    };
  }

  if (emoji && !isGenericPlaceholderEmoji(emoji)) {
    return {
      kind: "emoji",
      imageUrl: null,
      imageSource: null,
      letter,
      emoji,
      usingGrade2Local: false,
    };
  }
  return {
    kind: "letter",
    imageUrl: null,
    imageSource: null,
    letter,
    emoji: "🔤",
    usingGrade2Local: false,
  };
}
