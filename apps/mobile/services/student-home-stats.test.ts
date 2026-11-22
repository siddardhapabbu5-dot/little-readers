import assert from "node:assert/strict";

/** Mirrors Home/Rewards Student aggregation from groups category progress. */
function aggregateFromCategories(
  categories: Array<{ progress: { wordsLearned: number; stars: number } | null }>
) {
  return {
    stars: categories.reduce((n, c) => n + (c.progress?.stars ?? 0), 0),
    words: categories.reduce((n, c) => n + (c.progress?.wordsLearned ?? 0), 0),
  };
}

/**
 * Mirrors Home daily-goal + stats mapping from progress overview summary.
 * Never invents progress — missing overview falls back to category sums / 0.
 */
function mapHomeStats(input: {
  summary?: {
    stars?: number;
    points?: number;
    wordsCorrect?: number;
    wordsLearned?: number;
    daily?: { wordsLearnedToday?: number; target?: number; timezone?: string };
  } | null;
  fromCategories: { stars: number; words: number };
}) {
  const summary = input.summary;
  return {
    dailyCompleted: summary?.daily?.wordsLearnedToday ?? 0,
    dailyTarget: summary?.daily?.target ?? 5,
    timezone: summary?.daily?.timezone ?? null,
    stars: summary?.stars ?? input.fromCategories.stars,
    points: summary?.points ?? input.fromCategories.stars,
    words: summary?.wordsCorrect ?? summary?.wordsLearned ?? input.fromCategories.words,
  };
}

assert.deepEqual(
  aggregateFromCategories([
    { progress: { wordsLearned: 10, stars: 2 } },
    { progress: { wordsLearned: 5, stars: 1 } },
    { progress: null },
  ]),
  { stars: 3, words: 15 },
  "sums stars and words from category progress"
);

assert.deepEqual(
  aggregateFromCategories([]),
  { stars: 0, words: 0 },
  "empty categories → zeros"
);

// Pre-fix VC39 symptom: no overview → daily 0/5 even when categories have words.
assert.deepEqual(
  mapHomeStats({
    summary: null,
    fromCategories: { stars: 0, words: 10 },
  }),
  {
    dailyCompleted: 0,
    dailyTarget: 5,
    timezone: null,
    stars: 0,
    points: 0,
    words: 10,
  },
  "without overview: daily stays 0; words may still come from categories"
);

// Post-fix: overview daily IST fields drive DailyGoalCard.
assert.deepEqual(
  mapHomeStats({
    summary: {
      stars: 4,
      points: 12,
      wordsCorrect: 10,
      daily: {
        wordsLearnedToday: 2,
        target: 5,
        timezone: "Asia/Kolkata",
      },
    },
    fromCategories: { stars: 0, words: 0 },
  }),
  {
    dailyCompleted: 2,
    dailyTarget: 5,
    timezone: "Asia/Kolkata",
    stars: 4,
    points: 12,
    words: 10,
  },
  "overview summary maps daily goal + stats without hardcoding"
);

console.log("student-home-stats.test.ts: ok");
