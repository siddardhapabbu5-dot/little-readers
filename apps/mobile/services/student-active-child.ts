/**
 * Build the persisted active-child profile after Student login.
 */
import { apiRequest } from "./api";
import {
  resolveActiveChildLevelFields,
  type LevelCatalogRow,
  type StudentAccessSnapshot,
} from "./student-level-resolve";

export type { LevelCatalogRow, StudentAccessSnapshot };
export {
  resolveActiveChildLevelFields,
  resolveStudentLevelKey,
} from "./student-level-resolve";

export type StudentLoginStudent = {
  childId: string;
  displayName: string;
  levelId?: string | null;
  hasLearningSeat?: boolean;
};

export type ActiveChildProfile = {
  id: string;
  displayName: string;
  birthYear: number;
  level: string;
  levelId: string | null;
  hasLearningSeat: boolean;
  learnWiseGrade: { levelCode: string; gradeLabel: string } | null;
};

/** After tokens are saved, resolve and return the active-child object to persist. */
export async function buildActiveChildAfterStudentLogin(
  student: StudentLoginStudent
): Promise<ActiveChildProfile> {
  let access: StudentAccessSnapshot | null = null;
  let levels: LevelCatalogRow[] = [];

  try {
    access = await apiRequest<StudentAccessSnapshot>("/student/payments/access");
  } catch {
    access = null;
  }

  const needCatalog = !access?.level?.code && Boolean(student.levelId);
  if (needCatalog) {
    try {
      levels = await apiRequest<LevelCatalogRow[]>("/learning/levels");
    } catch {
      levels = [];
    }
  }

  const resolved = resolveActiveChildLevelFields({
    levelId: student.levelId,
    access,
    levels,
  });

  return {
    id: student.childId,
    displayName: student.displayName,
    birthYear: 2000,
    level: resolved.level,
    levelId: resolved.levelId,
    hasLearningSeat:
      resolved.hasLearningSeat ?? student.hasLearningSeat ?? false,
    learnWiseGrade: resolved.learnWiseGrade,
  };
}
