/**
 * LOCAL ONLY — Align Learn Wise product Grade 2 (LEVEL_2) to school Grades 4–6 bands.
 *
 * - Preserves the 36 approved workbook topic names/codes (Groups C/D/E)
 * - Relabels Groups C/D/E as School Grade 4 / 5 / 6
 * - Sets LEVEL_2 startGrade/endGrade to 4–6
 * - Unpublishes legacy age-based Group A/B categories on LEVEL_2 only
 * - Never touches LEVEL_1 / Grade 1 content or progress
 *
 * Usage (from repo root or server/):
 *   node ./server/scripts/local-align-grade2-school-bands.mjs --dry-run
 *   node ./server/scripts/local-align-grade2-school-bands.mjs --apply
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "dotenv";
import { PrismaClient } from "@prisma/client";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const SCHOOL_BANDS = {
  C: { label: "Group C – School Grade 4", schoolGrade: 4, sortOrder: 10 },
  D: { label: "Group D – School Grade 5", schoolGrade: 5, sortOrder: 11 },
  E: { label: "Group E – School Grade 6", schoolGrade: 6, sortOrder: 12 },
};

const EXPECTED_TOPICS = {
  C: [
    "Nouns",
    "Common and Proper Nouns",
    "Pronouns",
    "Action Verbs",
    "Adjectives",
    "Adverbs",
    "Subject and Predicate",
    "Types of Sentences",
    "Synonyms and Antonyms",
    "Prefixes and Suffixes",
    "Reading Comprehension",
    "Writing a Paragraph",
  ],
  D: [
    "Types of Nouns",
    "Abstract and Concrete Nouns",
    "Pronoun-Antecedent Agreement",
    "Verb Tenses",
    "Subject-Verb Agreement",
    "Prepositions",
    "Conjunctions",
    "Direct and Indirect Speech",
    "Context Clues",
    "Figurative Language",
    "Main Idea and Supporting Details",
    "Writing a Summary",
  ],
  E: [
    "Parts of Speech Review",
    "Perfect Tenses",
    "Modals",
    "Active and Passive Voice",
    "Types of Clauses",
    "Compound and Complex Sentences",
    "Idioms and Proverbs",
    "Denotation and Connotation",
    "Fact and Opinion",
    "Author’s Purpose and Point of View",
    "Inference and Evidence",
    "Essay Writing",
  ],
};

function loadEnv() {
  for (const rel of [".env", "server/.env"]) {
    const envFile = path.join(ROOT, rel);
    if (!fs.existsSync(envFile)) continue;
    const parsed = parse(fs.readFileSync(envFile));
    for (const [k, v] of Object.entries(parsed)) {
      if (process.env[k] == null) process.env[k] = v;
    }
  }
}

function assertLocalOnly() {
  if ((process.env.NODE_ENV || "").toLowerCase() === "production") {
    throw new Error("Refusing: NODE_ENV=production");
  }
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is not set");
  const host = new URL(raw).hostname;
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(`Refusing non-local database host "${host}"`);
  }
}

function parseArgs(argv) {
  const out = { dryRun: true, apply: false };
  for (const a of argv) {
    if (a === "--apply") {
      out.apply = true;
      out.dryRun = false;
    } else if (a === "--dry-run") {
      out.dryRun = true;
      out.apply = false;
    }
  }
  return out;
}

function norm(s) {
  return String(s || "")
    .normalize("NFKC")
    .replace(/['’]/g, "'")
    .trim()
    .toLowerCase();
}

async function snapshotGrade1(prisma) {
  return {
    publishedTopics: await prisma.learningCategory.count({
      where: { isPublished: true, group: { level: { code: "LEVEL_1" } } },
    }),
    activeWords: await prisma.vocabularyWord.count({
      where: { isActive: true, category: { group: { level: { code: "LEVEL_1" } } } },
    }),
    progressRows: await prisma.childCategoryProgress.count({
      where: { category: { group: { level: { code: "LEVEL_1" } } } },
    }),
  };
}

async function main() {
  loadEnv();
  assertLocalOnly();
  const args = parseArgs(process.argv.slice(2));
  const prisma = new PrismaClient();

  try {
    const beforeG1 = await snapshotGrade1(prisma);
    const level = await prisma.learningLevel.findUniqueOrThrow({
      where: { code: "LEVEL_2" },
      include: {
        groups: {
          orderBy: { sortOrder: "asc" },
          include: {
            categories: {
              orderBy: { sortOrder: "asc" },
              select: {
                id: true,
                code: true,
                label: true,
                isPublished: true,
                status: true,
              },
            },
          },
        },
      },
    });

    const byCode = Object.fromEntries(level.groups.map((g) => [g.code, g]));
    const missingGroups = ["C", "D", "E"].filter((c) => !byCode[c]);
    if (missingGroups.length) {
      throw new Error(`LEVEL_2 missing groups: ${missingGroups.join(", ")}`);
    }

    const topicIssues = [];
    for (const [code, expected] of Object.entries(EXPECTED_TOPICS)) {
      const got = byCode[code].categories.map((c) => c.label);
      if (got.length !== expected.length) {
        topicIssues.push(`Group ${code}: expected ${expected.length} topics, found ${got.length}`);
      }
      for (let i = 0; i < expected.length; i++) {
        if (norm(got[i]) !== norm(expected[i])) {
          topicIssues.push(
            `Group ${code} topic ${i + 1}: expected "${expected[i]}", found "${got[i] ?? "(missing)"}"`
          );
        }
      }
    }
    if (topicIssues.length) {
      console.error("36-topic preservation check FAILED:");
      for (const issue of topicIssues) console.error(" -", issue);
      throw new Error("Refusing to align: original 36 topics not intact");
    }

    const legacyAb = level.groups
      .filter((g) => g.code === "A" || g.code === "B")
      .flatMap((g) => g.categories.filter((c) => c.isPublished));

    const plan = {
      levelUpdate: {
        label: "Level 2 – School Grades 4–6 (Grade 2)",
        description:
          "Learn Wise Grade 2 — school Grades 4–6 English topics (local development)",
        startGrade: 4,
        endGrade: 6,
        // Keep ageMin/ageMax for legacy child-age helpers; product UI strips ages.
        ageMin: level.ageMin,
        ageMax: level.ageMax,
      },
      groupLabelUpdates: Object.entries(SCHOOL_BANDS).map(([code, band]) => ({
        code,
        from: byCode[code].label,
        to: band.label,
        sortOrder: band.sortOrder,
        schoolGrade: band.schoolGrade,
      })),
      unpublishLegacyAb: legacyAb.map((c) => ({
        id: c.id,
        code: c.code,
        label: c.label,
        status: c.status,
      })),
      grade1Before: beforeG1,
    };

    console.log(JSON.stringify({ mode: args.apply ? "APPLY" : "DRY_RUN", plan }, null, 2));

    if (!args.apply) {
      console.log("Dry run only. Re-run with --apply to write local DB changes.");
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.learningLevel.update({
        where: { id: level.id },
        data: {
          label: plan.levelUpdate.label,
          description: plan.levelUpdate.description,
          startGrade: plan.levelUpdate.startGrade,
          endGrade: plan.levelUpdate.endGrade,
        },
      });

      for (const g of plan.groupLabelUpdates) {
        await tx.learningGroup.update({
          where: { levelId_code: { levelId: level.id, code: g.code } },
          data: { label: g.to, sortOrder: g.sortOrder },
        });
      }

      for (const c of plan.unpublishLegacyAb) {
        await tx.learningCategory.update({
          where: { id: c.id },
          data: { isPublished: false, status: "UNPUBLISHED" },
        });
      }
    });

    const afterG1 = await snapshotGrade1(prisma);
    const publishedG2 = await prisma.learningCategory.count({
      where: { isPublished: true, group: { level: { code: "LEVEL_2" } } },
    });
    const publishedAcademic = await prisma.learningCategory.count({
      where: {
        isPublished: true,
        group: { level: { code: "LEVEL_2" }, code: { in: ["C", "D", "E"] } },
      },
    });

    const report = {
      applied: true,
      grade1Unchanged:
        beforeG1.publishedTopics === afterG1.publishedTopics &&
        beforeG1.activeWords === afterG1.activeWords &&
        beforeG1.progressRows === afterG1.progressRows,
      grade1Before: beforeG1,
      grade1After: afterG1,
      level2PublishedTopics: publishedG2,
      level2PublishedAcademicTopics: publishedAcademic,
      expectedAcademicTopics: 36,
      unpublishedLegacyAb: plan.unpublishLegacyAb.length,
    };
    console.log(JSON.stringify(report, null, 2));

    const outDir = path.join(ROOT, "docs");
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(
      path.join(outDir, "GRADE2_LOCAL_ALIGN_RESULT.json"),
      JSON.stringify(report, null, 2)
    );

    if (!report.grade1Unchanged) {
      throw new Error("Grade 1 snapshot changed — unexpected");
    }
    if (publishedAcademic !== 36) {
      throw new Error(`Expected 36 published academic topics, found ${publishedAcademic}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
