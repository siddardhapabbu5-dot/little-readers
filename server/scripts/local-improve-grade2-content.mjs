/**
 * LOCAL ONLY — Improve Grade 2 (LEVEL_2 C/D/E) meanings/examples for school Grades 4–6.
 * Does not rename topics, change word lists, or touch Grade 1.
 *
 *   node ./server/scripts/local-improve-grade2-content.mjs --dry-run
 *   node ./server/scripts/local-improve-grade2-content.mjs --apply
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import xlsx from "xlsx";
import { PrismaClient } from "@prisma/client";

const XLSX = xlsx?.readFile ? xlsx : xlsx?.default ?? xlsx;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const WORKBOOK = path.join(ROOT, "docs", "curriculum", "LearnWise-GRADE-2-Curriculum.xlsx");
const LOCAL = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const SCHOOL = { C: 4, D: 5, E: 6 };

/** Academic glossary for school Grades 4–6 (grammar / literacy terms). */
const GLOSSARY = {
  subject: "The person, animal, or thing a sentence is about.",
  predicate: "The part of a sentence that tells what the subject does or is.",
  clause: "A group of words with a subject and a verb.",
  phrase: "A small group of words that work together but are not a full sentence.",
  sentence: "A group of words that shares a complete thought.",
  statement: "A sentence that tells something.",
  question: "A sentence that asks something.",
  command: "A sentence that tells someone to do something.",
  exclamation: "A sentence that shows strong feeling.",
  noun: "A word for a person, place, thing, or idea.",
  pronoun: "A word that takes the place of a noun, like he, she, or they.",
  verb: "A word that shows an action or a state of being.",
  adjective: "A word that describes a noun.",
  adverb: "A word that describes a verb, an adjective, or another adverb.",
  synonym: "A word that means almost the same as another word.",
  antonym: "A word that means the opposite of another word.",
  prefix: "Letters added to the beginning of a word to change its meaning.",
  suffix: "Letters added to the end of a word to change its meaning.",
  paragraph: "A group of sentences about one main idea.",
  topic: "What a text or paragraph is mainly about.",
  detail: "A small fact that supports the main idea.",
  concrete: "Something you can see or touch.",
  abstract: "An idea you cannot touch, like love or bravery.",
  common: "A noun for any person, place, or thing (not a special name).",
  proper: "A noun that names one special person, place, or thing and starts with a capital letter.",
  antecedent: "The noun a pronoun refers back to.",
  agreement: "When words in a sentence match correctly, like he runs.",
  tense: "The time a verb shows: past, present, or future.",
  modal: "A helping verb like can, will, or must.",
  active: "When the subject does the action.",
  passive: "When the subject receives the action.",
  voice: "Whether a sentence is active or passive.",
  perfect: "A verb form that shows an action is finished, often with have or had.",
  comprehension: "Understanding what you read.",
  context: "The words around a word that help you understand it.",
  inference: "A smart guess using clues from the text.",
  evidence: "Facts or examples that support an idea.",
  claim: "A statement you say is true and try to prove.",
  opinion: "What someone thinks or believes.",
  fact: "Something that is true and can be checked.",
  purpose: "The reason an author writes: to inform, persuade, or entertain.",
  idiom: "A phrase whose meaning is different from the usual meaning of each word.",
  proverb: "A short traditional saying that teaches a lesson.",
  denotation: "The dictionary meaning of a word.",
  connotation: "The feeling or idea a word suggests beyond its dictionary meaning.",
  essay: "A short piece of writing that explains or argues an idea.",
  outline: "A short plan of the main points before you write.",
  introduction: "The beginning that tells what the writing is about.",
  conclusion: "The ending that wraps up the main idea.",
  finished:
    "Past participle of finish; used with have/has/had to show an action is complete.",
  completed:
    "Past participle of complete; used with have/has/had to show something is fully done.",
  eaten: "Past participle of eat; used with have/has/had (I have eaten).",
  seen: "Past participle of see; used with have/has/had (I have seen).",
  gone: "Past participle of go; used with have/has/had (She has gone).",
  homework: "School work assigned to finish outside class.",
  should: "A modal verb that shows advice or the right thing to do.",
  must: "A modal verb that shows something is required or necessary.",
  can: "A modal verb that shows ability or possibility.",
  will: "A modal verb that shows future action or intention.",
  may: "A modal verb that shows permission or possibility.",
  might: "A modal verb that shows a weaker possibility.",
  run: "An action verb meaning to move quickly on foot.",
  jump: "An action verb meaning to push off the ground into the air.",
  brush: "An action verb meaning to clean or tidy with a brush.",
  eat: "An action verb meaning to take food into the body.",
  swim: "An action verb meaning to move through water using the body.",
  sing: "An action verb meaning to make musical sounds with the voice.",
  school: "A place where students learn with teachers.",
  teacher: "A person who instructs students in school.",
  book: "A set of written or printed pages bound together.",
  library: "A place where books and other materials are kept for reading or borrowing.",
  park: "A public outdoor area with space for walking or recreation.",
  ball: "A round object used in many games and sports.",
};

const TOPIC_OBJECTIVES = {
  NOUNS: "Identify nouns as words for people, places, things, or ideas.",
  COMMON_AND_PROPER_NOUNS: "Tell common nouns from proper nouns and capitalise proper nouns.",
  PRONOUNS: "Replace nouns with clear pronouns.",
  ACTION_VERBS: "Recognise and use action verbs in sentences.",
  ADJECTIVES: "Use adjectives to describe nouns clearly.",
  ADVERBS: "Use adverbs to tell how, when, or where.",
  SUBJECT_AND_PREDICATE: "Split sentences into subject and predicate.",
  TYPES_OF_SENTENCES: "Identify statements, questions, commands, and exclamations.",
  SYNONYMS_AND_ANTONYMS: "Choose synonyms and antonyms to build vocabulary.",
  PREFIXES_AND_SUFFIXES: "Use prefixes and suffixes to change word meaning.",
  READING_COMPREHENSION: "Find main ideas and details in a short passage.",
  WRITING_A_PARAGRAPH: "Plan and write a paragraph with a clear main idea.",
  TYPES_OF_NOUNS: "Classify nouns (common, proper, collective, and more).",
  ABSTRACT_AND_CONCRETE_NOUNS: "Tell abstract ideas from concrete things.",
  PRONOUN_ANTECEDENT_AGREEMENT: "Make pronouns agree with their antecedents.",
  VERB_TENSES: "Use past, present, and future verb forms correctly.",
  SUBJECT_VERB_AGREEMENT: "Match subjects and verbs in number.",
  PREPOSITIONS: "Use prepositions to show place, time, and direction.",
  CONJUNCTIONS: "Join words and clauses with coordinating and subordinating words.",
  DIRECT_AND_INDIRECT_SPEECH: "Rewrite spoken words as direct or reported speech.",
  CONTEXT_CLUES: "Use surrounding text to unlock unfamiliar words.",
  FIGURATIVE_LANGUAGE: "Explain similes, metaphors, and other figures of speech.",
  MAIN_IDEA_AND_SUPPORTING_DETAILS: "State the main idea and supporting details.",
  WRITING_A_SUMMARY: "Write a short summary using only key points.",
  PARTS_OF_SPEECH_REVIEW: "Review nouns, verbs, adjectives, adverbs, and related parts.",
  PERFECT_TENSES: "Form and use present, past, and future perfect tenses.",
  MODALS: "Choose modals for ability, advice, necessity, and possibility.",
  ACTIVE_AND_PASSIVE_VOICE: "Rewrite sentences in active or passive voice.",
  TYPES_OF_CLAUSES: "Identify independent and dependent clauses.",
  COMPOUND_AND_COMPLEX_SENTENCES: "Build compound and complex sentences.",
  IDIOMS_AND_PROVERBS: "Explain common idioms and proverbs.",
  DENOTATION_AND_CONNOTATION: "Contrast dictionary meaning with suggested feeling.",
  FACT_AND_OPINION: "Sort factual statements from opinions.",
  AUTHORS_PURPOSE_AND_POINT_OF_VIEW: "Identify an author’s purpose and point of view.",
  INFERENCE_AND_EVIDENCE: "Make inferences and cite text evidence.",
  ESSAY_WRITING: "Plan an introduction, body, and conclusion for a short essay.",
};

function assertLocalOnly() {
  if ((process.env.NODE_ENV || "").toLowerCase() === "production") {
    throw new Error("Refusing: NODE_ENV=production");
  }
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is not set");
  const host = new URL(raw).hostname;
  if (!LOCAL.has(host)) throw new Error(`Refusing non-local host "${host}"`);
}

function applyFlag() {
  return process.argv.includes("--apply");
}

function needsUpgrade(meaning) {
  const m = String(meaning || "").trim();
  if (!m) return true;
  if (m.length <= 18) return true;
  if (/^(done|all done|already ate|very fast|not dirty|not fast|not happy|do again)$/i.test(m))
    return true;
  if (/vocabulary example used to practise/i.test(m)) return true;
  if (/^a useful school word/i.test(m)) return true;
  if (/^a word connected with/i.test(m)) return true;
  if (/^a reading word that helps/i.test(m)) return true;
  if (/^a writing word used when/i.test(m)) return true;
  if (/^a describing word used in/i.test(m)) return true;
  if (/^a pronoun word used in/i.test(m)) return true;
  if (/^a word-study example/i.test(m)) return true;
  if (/^a word-part example/i.test(m)) return true;
  if (/related (vocabulary )?word (used|practised)/i.test(m)) return true;
  if (/^school vocabulary for /i.test(m)) return true;
  return false;
}

const dictCachePath = path.join(ROOT, "docs", "_g2_dict_cache.json");
const dictCache = fs.existsSync(dictCachePath)
  ? JSON.parse(fs.readFileSync(dictCachePath, "utf8"))
  : {};

let dictFetches = 0;
async function fetchPublicDefinition(word) {
  const key = String(word || "").toLowerCase().trim();
  if (!key) return null;
  if (Object.prototype.hasOwnProperty.call(dictCache, key)) return dictCache[key];
  try {
    dictFetches += 1;
    if (dictFetches % 25 === 0) await new Promise((r) => setTimeout(r, 400));
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(key)}`
    );
    if (!res.ok) {
      dictCache[key] = null;
      return null;
    }
    const data = await res.json();
    const meaning =
      data?.[0]?.meanings?.[0]?.definitions?.[0]?.definition ||
      data?.[0]?.meanings?.[0]?.definitions?.[1]?.definition ||
      null;
    dictCache[key] = meaning ? String(meaning).trim().slice(0, 240) : null;
    return dictCache[key];
  } catch {
    dictCache[key] = null;
    return null;
  }
}

async function schoolMeaning(word, topicLabel, categoryCode, workbookMeaning) {
  const key = String(word || "").toLowerCase().trim();
  if (GLOSSARY[key]) return GLOSSARY[key];

  const t = String(topicLabel || "").toLowerCase();
  const wb = String(workbookMeaning || "").trim();

  if (categoryCode === "PERFECT_TENSES" && GLOSSARY[key]) return GLOSSARY[key];
  if (categoryCode === "PERFECT_TENSES" && wb && needsUpgrade(wb)) {
    const dict = await fetchPublicDefinition(key);
    if (dict) return dict;
  }
  if ((categoryCode === "ACTION_VERBS" || t.includes("action verb")) && wb && !needsUpgrade(wb)) {
    return `Action verb: ${wb}.`;
  }
  if (wb && !needsUpgrade(wb) && wb.length >= 20) return wb;

  const dict = await fetchPublicDefinition(key);
  if (dict) return dict;

  if (wb) {
    if (wb.length <= 18) return `${wb} (school vocabulary for ${topicLabel}).`;
    return wb;
  }
  if (t.includes("perfect")) {
    return `A word used when forming perfect tenses (have/has/had + past participle) in ${topicLabel}.`;
  }
  if (t.includes("modal")) {
    return `A modal or related word used to show ability, advice, necessity, or possibility in ${topicLabel}.`;
  }
  return `School vocabulary for ${topicLabel} (Grades 4–6).`;
}

function schoolExample(word, topicLabel, workbookExample, schoolGrade) {
  const w = String(word || "").trim();
  const wb = String(workbookExample || "").trim();
  if (wb && wb.length >= 12) return wb;
  if (schoolGrade <= 4) {
    return `In our Grade 4 English class, we used “${w}” while studying ${topicLabel}.`;
  }
  if (schoolGrade === 5) {
    return `During Grade 5 English, the teacher asked us to explain “${w}” in ${topicLabel}.`;
  }
  return `In Grade 6 English, we practised “${w}” as part of ${topicLabel}.`;
}

function loadWorkbookWords() {
  const wb = XLSX.readFile(WORKBOOK);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets.Words, { defval: "" });
  const map = new Map();
  for (const r of rows) {
    const cat = String(r["Category Code"] || "").toUpperCase();
    const word = String(r.Word || "").toLowerCase().trim();
    if (!cat || !word) continue;
    map.set(`${cat}::${word}`, {
      meaning: String(r.Meaning || "").trim(),
      example: String(r["Example Sentence"] || "").trim(),
      emoji: String(r.Emoji || "").trim(),
    });
  }
  return map;
}

async function snapshotG1(prisma) {
  return {
    publishedTopics: await prisma.learningCategory.count({
      where: { isPublished: true, group: { level: { code: "LEVEL_1" } } },
    }),
    activeWords: await prisma.vocabularyWord.count({
      where: { isActive: true, category: { group: { level: { code: "LEVEL_1" } } } },
    }),
    progress: await prisma.childCategoryProgress.count({
      where: { category: { group: { level: { code: "LEVEL_1" } } } },
    }),
  };
}

async function main() {
  assertLocalOnly();
  const doApply = applyFlag();
  const prisma = new PrismaClient();
  const workbook = loadWorkbookWords();

  try {
    const beforeG1 = await snapshotG1(prisma);
    const words = await prisma.vocabularyWord.findMany({
      where: {
        isActive: true,
        category: {
          isPublished: true,
          group: { level: { code: "LEVEL_2" }, code: { in: ["C", "D", "E"] } },
        },
      },
      include: {
        category: {
          select: {
            id: true,
            code: true,
            label: true,
            description: true,
            group: { select: { code: true } },
          },
        },
      },
    });

    if (words.length !== 1080) {
      console.warn(`Expected 1080 active academic words, found ${words.length}`);
    }

    const updates = [];
    const topicMismatchFlags = [];
    for (const w of words) {
      const groupCode = w.category.group.code;
      const schoolGrade = SCHOOL[groupCode];
      const wb = workbook.get(`${w.category.code}::${w.text.toLowerCase()}`);
      const shouldRewriteMeaning =
        needsUpgrade(w.meaning) || Boolean(GLOSSARY[w.text.toLowerCase()]) || Boolean(wb);
      const nextMeaning = shouldRewriteMeaning
        ? await schoolMeaning(w.text, w.category.label, w.category.code, wb?.meaning)
        : w.meaning;
      const nextExample = schoolExample(
        w.text,
        w.category.label,
        wb?.example || w.exampleSentence,
        schoolGrade
      );
      const nextDifficulty = schoolGrade; // 4 / 5 / 6 progressive band
      const meaningFinal = shouldRewriteMeaning ? nextMeaning : w.meaning;
      const exampleFinal = nextExample;
      const difficultyFinal = nextDifficulty;
      if (
        meaningFinal === w.meaning &&
        (exampleFinal || "") === (w.exampleSentence || "") &&
        difficultyFinal === w.difficulty
      ) {
        continue;
      }
      if (
        /ACTION_VERBS|ADJECTIVES|ADVERBS|PRONOUNS/.test(w.category.code) &&
        !wb &&
        /^(candle|carpet|cave|century|chalk|champion|citizen|coast|celery|cellar|castle|captain)$/i.test(
          w.text
        )
      ) {
        topicMismatchFlags.push({ text: w.text, categoryCode: w.category.code });
      }
      updates.push({
        id: w.id,
        text: w.text,
        categoryCode: w.category.code,
        fromMeaning: w.meaning,
        toMeaning: meaningFinal,
        fromExample: w.exampleSentence,
        toExample: exampleFinal,
        difficulty: difficultyFinal,
      });
    }
    fs.writeFileSync(dictCachePath, JSON.stringify(dictCache, null, 2));

    // Category learning objectives (description only; labels untouched)
    const categories = await prisma.learningCategory.findMany({
      where: {
        isPublished: true,
        group: { level: { code: "LEVEL_2" }, code: { in: ["C", "D", "E"] } },
      },
      select: { id: true, code: true, label: true, description: true },
    });
    const catUpdates = [];
    for (const c of categories) {
      const objective = TOPIC_OBJECTIVES[c.code];
      if (!objective) continue;
      const description = `Learning objective: ${objective}`;
      if ((c.description || "") === description) continue;
      catUpdates.push({ id: c.id, code: c.code, label: c.label, description });
    }

    const summary = {
      mode: doApply ? "APPLY" : "DRY_RUN",
      wordUpdateCount: updates.length,
      categoryObjectiveUpdates: catUpdates.length,
      topicMismatchSample: topicMismatchFlags.slice(0, 20),
      topicMismatchCount: topicMismatchFlags.length,
      sampleWordUpdates: updates.slice(0, 8),
      sampleCatUpdates: catUpdates.slice(0, 5),
      g1Before: beforeG1,
    };
    console.log(JSON.stringify(summary, null, 2));

    if (!doApply) {
      console.log("Dry run only. Re-run with --apply to write.");
      return;
    }

    await prisma.$transaction(async (tx) => {
      for (const u of updates) {
        await tx.vocabularyWord.update({
          where: { id: u.id },
          data: {
            meaning: u.toMeaning,
            exampleSentence: u.toExample,
            difficulty: u.difficulty,
          },
        });
      }
      for (const c of catUpdates) {
        await tx.learningCategory.update({
          where: { id: c.id },
          data: { description: c.description },
        });
      }
    });

    const afterG1 = await snapshotG1(prisma);
    const report = {
      applied: true,
      wordUpdates: updates.length,
      categoryObjectiveUpdates: catUpdates.length,
      grade1Unchanged:
        beforeG1.publishedTopics === afterG1.publishedTopics &&
        beforeG1.activeWords === afterG1.activeWords &&
        beforeG1.progress === afterG1.progress,
      g1Before: beforeG1,
      g1After: afterG1,
      preservedWordCount: words.length,
      topicsUntouched: true,
    };
    fs.writeFileSync(
      path.join(ROOT, "docs", "GRADE2_CONTENT_IMPROVE_RESULT.json"),
      JSON.stringify(report, null, 2)
    );
    console.log(JSON.stringify(report, null, 2));
    if (!report.grade1Unchanged) throw new Error("Grade 1 changed unexpectedly");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
