import assert from "node:assert/strict";
import { gradeTheme } from "./grade-theme";
import { readFileSync } from "node:fs";
import { join } from "node:path";

assert.equal(gradeTheme("LEVEL_1"), null, "TV Grade 1 uses default sky gradient");
assert.ok(gradeTheme("LEVEL_2"), "TV Grade 2 theme exists");
assert.ok(gradeTheme("LEVEL_3"), "TV Grade 3 theme exists");
assert.ok(gradeTheme("LEVEL_4"), "TV Grade 4 theme exists");

const root = join(import.meta.dirname ?? __dirname, "..");
const tvRoot = readFileSync(join(root, "tv/TvRoot.tsx"), "utf8");
assert.match(tvRoot, /gradeTheme/, "TvRoot applies gradeTheme");
assert.match(tvRoot, /themeGradient/, "TvRoot builds theme gradient for TvBackground");

const tvApi = readFileSync(join(root, "tv/tv-api.ts"), "utf8");
assert.match(tvApi, /levelCode/, "TvMe includes levelCode for theme selection");

console.log("tv-grade-theme.test.ts: ok");
