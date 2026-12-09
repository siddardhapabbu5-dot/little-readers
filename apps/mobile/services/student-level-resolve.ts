/**
 * Pure student level resolution helpers (no API / RN imports).
 * Never hardcode LEVEL_1 when levelId / access.level is available.
 */

export type LevelCatalogRow = {
  id?: string;
  code: string;
  label?: string | null;
  sortOrder?: number;
  wordCount?: number;
};

export type StudentAccessSnapshot = {
  hasLearningSeat?: boolean;
  gradeLabel?: string | null;
  level?: { id?: string; code?: string; label?: string | null } | null;
};

/**
 * Pure resolution: prefer access.level, else catalog match on levelId.
 * Legacy children with no levelId may use LEVEL_1 (historical default).
 * If levelId is present but unmatched, returns empty level (no false LEVEL_1).
 */
export function resolveActiveChildLevelFields(input: {
  levelId?: string | null;
  access?: StudentAccessSnapshot | null;
  levels?: LevelCatalogRow[] | null;
}): {
  level: string;
  levelId: string | null;
  learnWiseGrade: { levelCode: string; gradeLabel: string } | null;
  hasLearningSeat?: boolean;
} {
  let levelId = input.levelId ?? null;
  let levelCode: string | null = null;
  let gradeLabel: string | null = null;

  const accessLevel = input.access?.level;
  if (accessLevel?.code) {
    levelCode = accessLevel.code;
    if (accessLevel.id) levelId = accessLevel.id;
    gradeLabel =
      input.access?.gradeLabel?.trim() ||
      accessLevel.label?.trim() ||
      null;
  }

  if (!levelCode && levelId && input.levels?.length) {
    const match = input.levels.find((l) => l.id === levelId);
    if (match?.code) {
      levelCode = match.code;
      gradeLabel = match.label?.trim() || null;
    }
  }

  if (!levelCode) {
    if (!levelId) {
      levelCode = "LEVEL_1";
      gradeLabel = gradeLabel || "Grade 1";
    } else {
      levelCode = "";
    }
  }

  const shortLabel =
    gradeLabel?.split(" – ")[0]?.trim() ||
    (levelCode === "LEVEL_1"
      ? "Grade 1"
      : levelCode === "LEVEL_2"
        ? "Grade 2"
        : levelCode === "LEVEL_3"
          ? "Grade 3"
          : levelCode === "LEVEL_4"
            ? "Grade 4"
            : levelCode || "Grade");

  return {
    level: levelCode,
    levelId,
    learnWiseGrade: levelCode
      ? { levelCode, gradeLabel: shortLabel }
      : null,
    hasLearningSeat:
      typeof input.access?.hasLearningSeat === "boolean"
        ? input.access.hasLearningSeat
        : undefined,
  };
}

type ChildLevelHints = {
  level?: string | null;
  levelId?: string | null;
  learnWiseGrade?: { levelCode: string; gradeLabel: string } | null;
};

/**
 * Level key for Home / Learn / Games.
 * Prefer learnWiseGrade, then levelId→catalog match (heals stale LEVEL_1 cache).
 */
export function resolveStudentLevelKey(
  child: ChildLevelHints,
  levels: LevelCatalogRow[],
  resolveChildLevelFn: (
    childLevel: string | null | undefined,
    levels: { code: string; sortOrder?: number; wordCount?: number }[]
  ) => string
): string {
  const fromGrade = child.learnWiseGrade?.levelCode?.trim();
  if (fromGrade && levels.some((l) => l.code === fromGrade)) return fromGrade;

  if (child.levelId) {
    const byId = levels.find((l) => l.id === child.levelId);
    if (byId?.code) return byId.code;
  }

  return resolveChildLevelFn(child.level, levels);
}
