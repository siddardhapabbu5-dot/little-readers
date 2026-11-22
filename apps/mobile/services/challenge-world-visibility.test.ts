import assert from "node:assert/strict";
import { canOpenChallengeWorld } from "./challenge-world-visibility";
import { readFileSync } from "node:fs";
import { join } from "node:path";

assert.equal(canOpenChallengeWorld("STUDENT"), false, "Student cannot open Challenge World");
assert.equal(canOpenChallengeWorld("PARENT"), true, "Parent can open Challenge World");
assert.equal(canOpenChallengeWorld("ADMIN"), true, "Admin can open Challenge World");
assert.equal(canOpenChallengeWorld("SUPER_ADMIN"), true, "Super Admin can open Challenge World");
assert.equal(canOpenChallengeWorld("TEACHER"), true, "Teacher role not Student — helper allows");
assert.equal(canOpenChallengeWorld(null), false, "Unknown role cannot open");
assert.equal(canOpenChallengeWorld(undefined), false, "Missing role cannot open");

const root = join(import.meta.dirname ?? __dirname, "..");

const rewards = readFileSync(join(root, "app/(tabs)/rewards.tsx"), "utf8");
assert.match(
  rewards,
  /canOpenChallengeWorld\(role\)/,
  "Rewards must gate Challenge World via canOpenChallengeWorld"
);
assert.match(rewards, /challenge-world/, "Parent path still references Challenge World");
assert.match(
  rewards,
  /\/learning\/progress\/\$\{child\.id\}/,
  "Rewards tab fetches progress overview for achievements"
);

const rewardsAll = readFileSync(join(root, "app/rewards-all.tsx"), "utf8");
assert.doesNotMatch(
  rewardsAll,
  /Full achievements are available on a Parent account/,
  "rewards-all must not block Students with Parent-only empty shell"
);
assert.match(
  rewardsAll,
  /\/learning\/progress\/\$\{child\.id\}/,
  "rewards-all fetches progress overview for Students and Parents"
);

const home = readFileSync(join(root, "app/(tabs)/home.tsx"), "utf8");
assert.match(
  home,
  /canOpenChallengeWorld\(user\?\.role\)/,
  "Home gates Challenge World via canOpenChallengeWorld"
);
assert.match(
  home,
  /u\.role === "STUDENT"/,
  "Home still uses Student branch for progress overview fetch"
);
assert.match(
  home,
  /\/learning\/progress\/\$\{active\.id\}/,
  "Home fetches /learning/progress for daily goal + stats"
);

const games = readFileSync(join(root, "app/(tabs)/games.tsx"), "utf8");
assert.match(
  games,
  /canOpenChallengeWorld\(role\)/,
  "Games Challenge World gated via canOpenChallengeWorld"
);

const cw = readFileSync(join(root, "app/challenge-world.tsx"), "utf8");
assert.match(
  cw,
  /user\?\.role === "STUDENT"/,
  "Challenge World screen soft-stops Students without Parent APIs"
);

console.log("challenge-world-visibility.test.ts: ok");
