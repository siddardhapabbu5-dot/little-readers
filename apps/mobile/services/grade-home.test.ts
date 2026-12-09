import assert from "node:assert/strict";
import { gradeTheme } from "./grade-theme";

/** Mirrors Home grade label selection — never invents a locked grade's entitlement. */
function homeGradeLabel(input: {
  accessGradeLabel?: string | null;
  childGradeLabel?: string | null;
  fallback?: string;
}): string {
  const raw =
    input.accessGradeLabel ??
    input.childGradeLabel ??
    input.fallback ??
    "Grade 1";
  return raw.split(" – ")[0] ?? raw;
}

assert.equal(gradeTheme("LEVEL_1"), null, "Grade 1 keeps legacy Home UI (no theme entry)");
assert.equal(gradeTheme("LEVEL_2")?.name, "Pathway");
assert.equal(gradeTheme("LEVEL_3")?.name, "Explorer");
assert.equal(gradeTheme("LEVEL_4")?.name, "Studio");
assert.equal(gradeTheme(null), null);
assert.equal(gradeTheme(undefined), null);
assert.equal(gradeTheme("LEVEL_99"), null, "Unknown codes do not invent a theme");

assert.equal(
  homeGradeLabel({ accessGradeLabel: "Grade 1 – Little Readers" }),
  "Grade 1"
);
assert.equal(
  homeGradeLabel({
    accessGradeLabel: null,
    childGradeLabel: "Grade 3 – Explorer",
  }),
  "Grade 3"
);
assert.equal(homeGradeLabel({}), "Grade 1");

// Theme selection must follow the child's level code, not a hardcoded Grade 4.
assert.equal(gradeTheme("LEVEL_2")?.bannerTitle.includes("school English"), true);
assert.equal(gradeTheme("LEVEL_4")?.bannerTitle.includes("skills"), true);

console.log("grade-home.test.ts: ok");
