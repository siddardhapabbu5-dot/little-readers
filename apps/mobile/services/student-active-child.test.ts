import assert from "node:assert/strict";
import {
  resolveActiveChildLevelFields,
  resolveStudentLevelKey,
} from "./student-level-resolve.ts";

/** Local copy of resolveChildLevel for Node test runner. */
function resolveChildLevel(
  childLevel: string | null | undefined,
  levels: { code: string; sortOrder?: number; wordCount?: number }[]
): string {
  if (childLevel && levels.some((l) => l.code === childLevel)) return childLevel;
  const sorted = [...levels].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  return sorted.find((l) => (l.wordCount ?? 0) > 0)?.code ?? sorted[0]?.code ?? childLevel ?? "";
}

const LEVEL_1_ID = "level1-id";
const LEVEL_2_ID = "level2-id";
const catalog = [
  { id: LEVEL_1_ID, code: "LEVEL_1", label: "Level 1" },
  { id: LEVEL_2_ID, code: "LEVEL_2", label: "Level 2 – School Grades 4–6 (Grade 2)" },
];

{
  const r = resolveActiveChildLevelFields({
    levelId: LEVEL_2_ID,
    access: {
      hasLearningSeat: true,
      gradeLabel: "Grade 2",
      level: { id: LEVEL_2_ID, code: "LEVEL_2", label: "Level 2" },
    },
    levels: catalog,
  });
  assert.equal(r.level, "LEVEL_2");
  assert.equal(r.levelId, LEVEL_2_ID);
  assert.equal(r.learnWiseGrade?.levelCode, "LEVEL_2");
  assert.equal(r.learnWiseGrade?.gradeLabel, "Grade 2");
  assert.equal(r.hasLearningSeat, true);
}

{
  const r = resolveActiveChildLevelFields({
    levelId: LEVEL_1_ID,
    access: {
      hasLearningSeat: true,
      gradeLabel: "Grade 1",
      level: { id: LEVEL_1_ID, code: "LEVEL_1" },
    },
  });
  assert.equal(r.level, "LEVEL_1");
  assert.equal(r.learnWiseGrade?.levelCode, "LEVEL_1");
}

{
  const r = resolveActiveChildLevelFields({
    levelId: LEVEL_2_ID,
    access: null,
    levels: catalog,
  });
  assert.equal(r.level, "LEVEL_2");
  assert.notEqual(r.level, "LEVEL_1");
}

{
  const r = resolveActiveChildLevelFields({
    levelId: "unknown-level-id",
    access: null,
    levels: catalog,
  });
  assert.equal(r.level, "");
  assert.equal(r.learnWiseGrade, null);
}

{
  const r = resolveActiveChildLevelFields({
    levelId: null,
    access: null,
    levels: catalog,
  });
  assert.equal(r.level, "LEVEL_1");
}

{
  const r = resolveActiveChildLevelFields({
    levelId: LEVEL_1_ID,
    access: {
      level: { id: LEVEL_2_ID, code: "LEVEL_2" },
      gradeLabel: "Grade 2",
    },
    levels: catalog,
  });
  assert.equal(r.level, "LEVEL_2");
  assert.equal(r.levelId, LEVEL_2_ID);
}

{
  const key = resolveStudentLevelKey(
    { level: "LEVEL_1", levelId: LEVEL_2_ID, learnWiseGrade: null },
    catalog,
    resolveChildLevel
  );
  assert.equal(key, "LEVEL_2");
}

{
  const key = resolveStudentLevelKey(
    {
      level: "LEVEL_1",
      levelId: LEVEL_1_ID,
      learnWiseGrade: { levelCode: "LEVEL_2", gradeLabel: "Grade 2" },
    },
    catalog,
    resolveChildLevel
  );
  assert.equal(key, "LEVEL_2");
}

console.log("student-active-child.test.ts: PASS");
