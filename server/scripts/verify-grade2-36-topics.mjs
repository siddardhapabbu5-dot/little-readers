/**
 * LOCAL verification — compare approved workbook Topics sheet to LEVEL_2 Groups C/D/E.
 * Does not write. Refuses non-local DATABASE_URL when DB check is enabled.
 *
 *   node ./server/scripts/verify-grade2-36-topics.mjs
 *   node ./server/scripts/verify-grade2-36-topics.mjs --workbook-only
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "dotenv";
import xlsx from "xlsx";
import { PrismaClient } from "@prisma/client";

const XLSX = xlsx?.readFile ? xlsx : xlsx?.default ?? xlsx;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const WORKBOOK = path.join(ROOT, "docs", "curriculum", "LearnWise-GRADE-2-Curriculum.xlsx");
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const SCHOOL_MAP = {
  C: 4,
  D: 5,
  E: 6,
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

function norm(s) {
  return String(s || "")
    .normalize("NFKC")
    .replace(/['’]/g, "'")
    .trim()
    .toLowerCase();
}

function readWorkbookTopics() {
  if (!fs.existsSync(WORKBOOK)) {
    throw new Error(`Authoritative workbook missing: ${WORKBOOK}`);
  }
  const wb = XLSX.readFile(WORKBOOK);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets.Topics, { defval: "" });
  if (rows.length !== 36) {
    throw new Error(`Workbook Topics sheet has ${rows.length} rows; expected 36`);
  }
  return rows.map((r) => ({
    groupCode: String(r["Group Code"] || "").trim().toUpperCase(),
    topic: String(r.Topic || "").trim(),
    categoryCode: String(r["Category Code"] || "").trim().toUpperCase(),
    source: String(r.Source || "").trim(),
    age: r.Age,
  }));
}

async function main() {
  const workbookOnly = process.argv.includes("--workbook-only");
  const topics = readWorkbookTopics();
  const byGroup = { C: [], D: [], E: [] };
  for (const t of topics) {
    if (!byGroup[t.groupCode]) throw new Error(`Unexpected group ${t.groupCode}`);
    byGroup[t.groupCode].push(t);
  }
  for (const [g, list] of Object.entries(byGroup)) {
    if (list.length !== 12) throw new Error(`Group ${g} has ${list.length} topics; expected 12`);
  }

  const workbookReport = {
    workbook: WORKBOOK,
    topicCount: topics.length,
    bands: Object.fromEntries(
      Object.entries(byGroup).map(([code, list]) => [
        code,
        {
          schoolGrade: SCHOOL_MAP[code],
          topics: list.map((t) => t.topic),
          categoryCodes: list.map((t) => t.categoryCode),
        },
      ])
    ),
  };
  console.log(JSON.stringify({ workbook: workbookReport }, null, 2));

  if (workbookOnly) {
    console.log("Workbook-only verification OK (36 topics).");
    return;
  }

  loadEnv();
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is not set");
  const host = new URL(raw).hostname;
  if (!LOCAL_HOSTS.has(host)) throw new Error(`Refusing non-local host "${host}"`);

  const prisma = new PrismaClient();
  try {
    const level = await prisma.learningLevel.findUniqueOrThrow({
      where: { code: "LEVEL_2" },
      include: {
        groups: {
          where: { code: { in: ["C", "D", "E"] } },
          orderBy: { sortOrder: "asc" },
          include: {
            categories: { orderBy: { sortOrder: "asc" } },
          },
        },
      },
    });

    const mismatches = [];
    for (const g of level.groups) {
      const expected = byGroup[g.code] || [];
      if (g.categories.length !== expected.length) {
        mismatches.push(
          `Group ${g.code}: DB has ${g.categories.length} categories, workbook has ${expected.length}`
        );
      }
      for (let i = 0; i < expected.length; i++) {
        const cat = g.categories[i];
        if (!cat) continue;
        if (norm(cat.label) !== norm(expected[i].topic)) {
          mismatches.push(
            `${g.code}/${i + 1}: DB "${cat.label}" vs workbook "${expected[i].topic}"`
          );
        }
        if (cat.code !== expected[i].categoryCode) {
          mismatches.push(
            `${g.code}/${i + 1}: code DB "${cat.code}" vs workbook "${expected[i].categoryCode}"`
          );
        }
      }
    }

    const publishedAcademic = level.groups.reduce(
      (n, g) => n + g.categories.filter((c) => c.isPublished).length,
      0
    );
    const g1Published = await prisma.learningCategory.count({
      where: { isPublished: true, group: { level: { code: "LEVEL_1" } } },
    });

    const report = {
      mismatches,
      publishedAcademicTopics: publishedAcademic,
      grade1PublishedTopics: g1Published,
      level2: {
        label: level.label,
        startGrade: level.startGrade,
        endGrade: level.endGrade,
        groups: level.groups.map((g) => ({
          code: g.code,
          label: g.label,
          topics: g.categories.map((c) => ({
            code: c.code,
            label: c.label,
            isPublished: c.isPublished,
            status: c.status,
          })),
        })),
      },
      ok: mismatches.length === 0 && publishedAcademic === 36,
    };
    console.log(JSON.stringify({ db: report }, null, 2));
    if (!report.ok) process.exitCode = 1;
    else console.log("Grade 2 36-topic verification OK.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
