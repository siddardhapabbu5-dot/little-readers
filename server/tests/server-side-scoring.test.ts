/**
 * T-SEC-07 — forged client isCorrect / pointsAwarded must not inflate scores.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);
const TAG = `sec07_${Date.now()}`;

async function ensureActiveSubscription(userId: string) {
  const expiresAt = new Date();
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);
  const existing = await prisma.subscription.findFirst({ where: { userId } });
  if (!existing) {
    await prisma.subscription.create({
      data: {
        userId,
        plan: "MONTHLY",
        status: "ACTIVE",
        startedAt: new Date(),
        expiresAt,
        provider: "test",
        providerRef: `sec07_${userId.slice(0, 8)}_${Date.now()}`,
      },
    });
  } else {
    await prisma.subscription.update({
      where: { id: existing.id },
      data: { status: "ACTIVE", expiresAt, cancelledAt: null },
    });
  }
}

describe.skipIf(!hasDb)("T-SEC-07 server-side scoring", () => {
  let token = "";
  let childId = "";
  let categoryId = "";
  let sessionId = "";
  let wordId = "";
  let wordText = "";
  let foreignToken = "";
  let foreignChildId = "";
  let wordStamp = "";

  beforeAll(async () => {
    process.env.JWT_SECRET =
      process.env.JWT_SECRET ?? "dev_only_change_me_to_a_long_random_secret_value";

    const reg = await request(app).post("/api/auth/register").send({
      name: "Sec07 Parent",
      email: `${TAG}@test.local`,
      password: "SecurePass1",
      acceptTerms: true,
      acceptPrivacy: true,
      parentalConsent: true,
    });
    expect(reg.status).toBe(201);
    token = reg.body.data.tokens.accessToken;
    await ensureActiveSubscription(reg.body.data.user.id as string);

    const child = await request(app)
      .post("/api/children")
      .set("Authorization", `Bearer ${token}`)
      .send({ displayName: "Sec07Kid", level: "LEVEL_1" });
    expect(child.status).toBe(201);
    childId = child.body.data.id;

    const groups = await request(app)
      .get(`/api/learning/levels/1/groups?childId=${childId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(groups.status).toBe(200);
    const cats = groups.body.data.groups.flatMap(
      (g: { categories: Array<{ id: string }> }) => g.categories
    );
    categoryId = cats[0].id;

    wordStamp = `sec07_${Date.now()}`;
    for (let i = 0; i < 6; i++) {
      await prisma.vocabularyWord.create({
        data: {
          categoryId,
          text: `${wordStamp}_w${i}`,
          meaning: `m${i}`,
          emoji: ["🍎", "⚽", "🐱", "🐶", "🐘", "🐟"][i],
          firstLetter: "S",
          sortOrder: 8000 + i,
          isActive: true,
        },
      });
    }

    const other = await request(app).post("/api/auth/register").send({
      name: "Sec07 Other",
      email: `${TAG}_b@test.local`,
      password: "SecurePass1",
      acceptTerms: true,
      acceptPrivacy: true,
      parentalConsent: true,
    });
    foreignToken = other.body.data.tokens.accessToken;
    await ensureActiveSubscription(other.body.data.user.id as string);
    const otherChild = await request(app)
      .post("/api/children")
      .set("Authorization", `Bearer ${foreignToken}`)
      .send({ displayName: "OtherKid", level: "LEVEL_1" });
    foreignChildId = otherChild.body.data.id;

    const start = await request(app)
      .post("/api/learning/sessions")
      .set("Authorization", `Bearer ${token}`)
      .send({ childId, categoryId, questionCount: 4, resume: false });
    expect(start.status).toBe(201);
    sessionId = start.body.data.sessionId;
    const q0 = start.body.data.questions[0];
    wordId = q0.word.id;
    wordText = q0.word.text;
  });

  afterAll(async () => {
    if (wordStamp) {
      await prisma.vocabularyWord.updateMany({
        where: { text: { startsWith: `${wordStamp}_` } },
        data: { isActive: false },
      });
    }
  });

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  it("awards points for a correct LISTEN answer (word id)", async () => {
    const res = await request(app)
      .post(`/api/learning/sessions/${sessionId}/attempts`)
      .set(auth(token))
      .send({
        wordId,
        round: "LISTEN",
        answerGiven: wordId,
        usedClue: false,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.isCorrect).toBe(true);
    expect(res.body.data.pointsAwarded).toBe(10);
  });

  it("records incorrect SPELL without points", async () => {
    const res = await request(app)
      .post(`/api/learning/sessions/${sessionId}/attempts`)
      .set(auth(token))
      .send({
        wordId,
        round: "SPELL",
        answerGiven: "not-the-word",
      });
    expect(res.status).toBe(201);
    expect(res.body.data.isCorrect).toBe(false);
    expect(res.body.data.pointsAwarded).toBe(0);
  });

  it("rejects forged isCorrect:true when answer is wrong", async () => {
    const res = await request(app)
      .post(`/api/learning/sessions/${sessionId}/attempts`)
      .set(auth(token))
      .send({
        wordId,
        round: "LETTER",
        isCorrect: true,
        answerGiven: "Z",
        pointsAwarded: 99,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.isCorrect).toBe(false);
    expect(res.body.data.pointsAwarded).toBe(0);
  });

  it("ignores forged isCorrect:false when answer is correct", async () => {
    const start = await request(app)
      .post("/api/learning/sessions")
      .set(auth(token))
      .send({ childId, categoryId, questionCount: 4, resume: false });
    const sid = start.body.data.sessionId as string;
    const q = start.body.data.questions[0];
    const res = await request(app)
      .post(`/api/learning/sessions/${sid}/attempts`)
      .set(auth(token))
      .send({
        wordId: q.word.id,
        round: "LETTER",
        isCorrect: false,
        answerGiven: q.word.firstLetter,
        pointsAwarded: 0,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.isCorrect).toBe(true);
    expect(res.body.data.pointsAwarded).toBe(6);
  });

  it("caps/ignores forged inflated pointsAwarded", async () => {
    const start = await request(app)
      .post("/api/learning/sessions")
      .set(auth(token))
      .send({ childId, categoryId, questionCount: 4, resume: false });
    const sid = start.body.data.sessionId as string;
    const q = start.body.data.questions[0];
    const res = await request(app)
      .post(`/api/learning/sessions/${sid}/attempts`)
      .set(auth(token))
      .send({
        wordId: q.word.id,
        round: "SPELL",
        isCorrect: true,
        answerGiven: q.word.text,
        pointsAwarded: 100,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.isCorrect).toBe(true);
    expect(res.body.data.pointsAwarded).toBe(8);
  });

  it("missing answer → incorrect, zero points", async () => {
    const start = await request(app)
      .post("/api/learning/sessions")
      .set(auth(token))
      .send({ childId, categoryId, questionCount: 4, resume: false });
    const sid = start.body.data.sessionId as string;
    const q = start.body.data.questions[0];
    const res = await request(app)
      .post(`/api/learning/sessions/${sid}/attempts`)
      .set(auth(token))
      .send({
        wordId: q.word.id,
        round: "LISTEN",
        isCorrect: true,
        pointsAwarded: 10,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.isCorrect).toBe(false);
    expect(res.body.data.pointsAwarded).toBe(0);
  });

  it("invalid word for session → 400", async () => {
    const res = await request(app)
      .post(`/api/learning/sessions/${sessionId}/attempts`)
      .set(auth(token))
      .send({
        wordId: "cm_nonexistent_word_id_xxx",
        round: "LISTEN",
        answerGiven: "x",
      });
    expect(res.status).toBe(400);
  });

  it("duplicate correct attempt is idempotent", async () => {
    const start = await request(app)
      .post("/api/learning/sessions")
      .set(auth(token))
      .send({ childId, categoryId, questionCount: 4, resume: false });
    const sid = start.body.data.sessionId as string;
    const q = start.body.data.questions[0];
    const first = await request(app)
      .post(`/api/learning/sessions/${sid}/attempts`)
      .set(auth(token))
      .send({ wordId: q.word.id, round: "LISTEN", answerGiven: q.word.id });
    expect(first.status).toBe(201);
    expect(first.body.data.duplicate).toBe(false);
    const dup = await request(app)
      .post(`/api/learning/sessions/${sid}/attempts`)
      .set(auth(token))
      .send({
        wordId: q.word.id,
        round: "LISTEN",
        answerGiven: q.word.id,
        pointsAwarded: 100,
      });
    expect(dup.status).toBe(201);
    expect(dup.body.data.duplicate).toBe(true);
    expect(dup.body.data.pointsAwarded).toBe(first.body.data.pointsAwarded);
  });

  it("blocks attempt on another parent's session", async () => {
    const res = await request(app)
      .post(`/api/learning/sessions/${sessionId}/attempts`)
      .set(auth(foreignToken))
      .send({
        wordId,
        round: "SPELL",
        answerGiven: wordText,
      });
    expect([404, 400]).toContain(res.status);
    expect(foreignChildId).toBeTruthy();
  });
});
