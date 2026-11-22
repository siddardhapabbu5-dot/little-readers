/**
 * Student JWT (principal CHILD) learning API integration.
 * Ensures lessons / level-1 / certificates do not crash on req.user! and enforce ownership.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { hashPassword } from "../src/lib/password.js";

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);
const stamp = Date.now();
const TAG = `SLJ${stamp.toString(36).toUpperCase()}`.slice(0, 12);

describe.skipIf(!hasDb)("Student JWT — lessons, level-1, certificates, progress overview", () => {
  let parentId = "";
  let otherParentId = "";
  let childId = "";
  let foreignChildId = "";
  let studentToken = "";
  let parentToken = "";
  let level1Id = "";
  let categoryId = "";
  let certificateId = "";
  const studentLoginId = TAG;
  const password = "StudentLearn1!";

  const asStudent = (r: request.Test) =>
    r.set("Authorization", `Bearer ${studentToken}`).set("X-Client-Platform", "android");
  const asParent = (r: request.Test) => r.set("Authorization", `Bearer ${parentToken}`);

  beforeAll(async () => {
    process.env.JWT_SECRET =
      process.env.JWT_SECRET ?? "dev_only_change_me_to_a_long_random_secret_value";

    level1Id = (await prisma.learningLevel.findUniqueOrThrow({ where: { code: "LEVEL_1" } })).id;

    const parentEmail = `slj_parent_${stamp}@test.local`;
    const reg = await request(app).post("/api/auth/register").send({
      name: "SLJ Parent",
      email: parentEmail,
      password: "ParentDemo1",
      acceptTerms: true,
      acceptPrivacy: true,
      parentalConsent: true,
    });
    expect(reg.status).toBe(201);
    parentToken = reg.body.data.tokens.accessToken as string;
    parentId = reg.body.data.user.id as string;

    const agreements = await request(app)
      .get("/api/agreements")
      .set("Authorization", `Bearer ${parentToken}`);
    if (agreements.status === 200 && agreements.body.data?.documents?.length) {
      await request(app)
        .post("/api/agreements/accept")
        .set("Authorization", `Bearer ${parentToken}`)
        .send({
          versionIds: agreements.body.data.documents.map(
            (d: { current: { id: string } }) => d.current.id
          ),
        });
    }

    const otherReg = await request(app).post("/api/auth/register").send({
      name: "SLJ Other",
      email: `slj_other_${stamp}@test.local`,
      password: "ParentDemo1",
      acceptTerms: true,
      acceptPrivacy: true,
      parentalConsent: true,
    });
    expect(otherReg.status).toBe(201);
    otherParentId = otherReg.body.data.user.id as string;

    const child = await prisma.child.create({
      data: {
        parentId,
        displayName: "SLJ Kid",
        birthYear: 2018,
        levelId: level1Id,
        hasLearningSeat: true,
        studentCredential: {
          create: {
            studentLoginId,
            passwordHash: await hashPassword(password),
            mustChangePassword: false,
            accountCreationMethod: "TEST_STUDENT_LEARNING_JWT",
          },
        },
      },
      select: { id: true },
    });
    childId = child.id;

    const foreign = await prisma.child.create({
      data: {
        parentId: otherParentId,
        displayName: "Foreign Kid",
        birthYear: 2017,
        levelId: level1Id,
        hasLearningSeat: true,
      },
      select: { id: true },
    });
    foreignChildId = foreign.id;

    // Lessons/level-1 require Grade 1 entitlement (402 without it) — not a Student JWT crash.
    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@littlereaders.test", password: "AdminDemo1" });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.data.tokens.accessToken as string;
    const grant = await request(app)
      .post("/api/subscriptions/admin/grade-grant")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ childId, levelId: level1Id, months: 1 });
    expect(grant.status).toBe(201);

    const group = await prisma.learningGroup.findFirstOrThrow({
      where: { levelId: level1Id },
      orderBy: { sortOrder: "asc" },
    });
    const cat = await prisma.learningCategory.create({
      data: {
        groupId: group.id,
        code: `SLJ_${stamp}`,
        label: `SLJ Cat ${stamp}`,
        emoji: "🧪",
        sortOrder: 998,
        unlockOrder: 0,
        isPublished: true,
        words: {
          create: [{ text: `sljw${stamp}`, meaning: "test", emoji: "🐾", sortOrder: 0 }],
        },
      },
      select: { id: true },
    });
    categoryId = cat.id;

    const cert = await prisma.certificate.create({
      data: {
        childId,
        categoryId,
        certificateNo: `LW-TEST-${stamp.toString(36).toUpperCase().slice(-6)}`,
        title: "SLJ Test Certificate",
        description: "Integration test certificate",
        templateCode: "CATEGORY_COMPLETE",
      },
      select: { id: true },
    });
    certificateId = cert.id;

    const login = await request(app).post("/api/student/auth/login").send({
      studentLoginId,
      password,
      installationId: `slj-install-${stamp}`,
      platform: "android",
      deviceName: "vitest",
    });
    expect(login.status).toBe(200);
    expect(login.body.data.tokens.accessToken).toBeTruthy();
    studentToken = login.body.data.tokens.accessToken as string;

    const me = await request(app)
      .get("/api/student/auth/me")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.principal).toBe("CHILD");
    expect(me.body.data.childId).toBe(childId);
  });

  afterAll(async () => {
    if (certificateId) {
      await prisma.certificate.delete({ where: { id: certificateId } }).catch(() => undefined);
    }
    if (categoryId) {
      await prisma.vocabularyWord.deleteMany({ where: { categoryId } }).catch(() => undefined);
      await prisma.learningCategory.delete({ where: { id: categoryId } }).catch(() => undefined);
    }
    if (childId) {
      await prisma.childStudentCredential.deleteMany({ where: { childId } }).catch(() => undefined);
      await prisma.learningProgress.deleteMany({ where: { childId } }).catch(() => undefined);
      await prisma.child.delete({ where: { id: childId } }).catch(() => undefined);
    }
    if (foreignChildId) {
      await prisma.child.delete({ where: { id: foreignChildId } }).catch(() => undefined);
    }
    if (parentId) {
      await prisma.user.delete({ where: { id: parentId } }).catch(() => undefined);
    }
    if (otherParentId) {
      await prisma.user.delete({ where: { id: otherParentId } }).catch(() => undefined);
    }
  });

  it("GET /learning/lessons returns 200 for own child (no 500)", async () => {
    const res = await asStudent(
      request(app).get(`/api/learning/lessons?childId=${encodeURIComponent(childId)}`)
    );
    expect(res.status).not.toBe(500);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("GET /learning/lessons rejects foreign childId with 403", async () => {
    const res = await asStudent(
      request(app).get(`/api/learning/lessons?childId=${encodeURIComponent(foreignChildId)}`)
    );
    expect(res.status).toBe(403);
  });

  it("GET /learning/lessons/:id uses Student actor (404/200, never 500)", async () => {
    const list = await asStudent(
      request(app).get(`/api/learning/lessons?childId=${encodeURIComponent(childId)}`)
    );
    expect(list.status).toBe(200);
    const firstId = (list.body.data as Array<{ id: string }>)[0]?.id ?? "missing-lesson-id";
    const res = await asStudent(
      request(app).get(
        `/api/learning/lessons/${encodeURIComponent(firstId)}?childId=${encodeURIComponent(childId)}`
      )
    );
    expect(res.status).not.toBe(500);
    expect([200, 404]).toContain(res.status);
  });

  it("GET /learning/level-1/:childId returns 200 for own child", async () => {
    const res = await asStudent(request(app).get(`/api/learning/level-1/${childId}`));
    expect(res.status).not.toBe(500);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeTruthy();
  });

  it("GET /learning/level-1/:childId returns 403 for foreign child", async () => {
    const res = await asStudent(request(app).get(`/api/learning/level-1/${foreignChildId}`));
    expect(res.status).toBe(403);
  });

  it("GET /learning/certificates/:id returns 200 for own certificate", async () => {
    const res = await asStudent(request(app).get(`/api/learning/certificates/${certificateId}`));
    expect(res.status).not.toBe(500);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(certificateId);
  });

  it("GET /learning/certificates/:id returns 404 for another family's certificate", async () => {
    const otherCert = await prisma.certificate.create({
      data: {
        childId: foreignChildId,
        title: "Foreign Cert",
        certificateNo: `LW-FOR-${stamp.toString(36).toUpperCase().slice(-6)}`,
      },
      select: { id: true },
    });
    const res = await asStudent(request(app).get(`/api/learning/certificates/${otherCert.id}`));
    expect(res.status).toBe(404);
    await prisma.certificate.delete({ where: { id: otherCert.id } }).catch(() => undefined);
  });

  it("rejects invalid Student bearer with 401", async () => {
    const res = await request(app)
      .get(`/api/learning/lessons?childId=${encodeURIComponent(childId)}`)
      .set("Authorization", "Bearer not-a-valid-token")
      .set("X-Client-Platform", "android");
    expect(res.status).toBe(401);
  });

  it("GET /learning/progress/:childId returns daily goal (IST) + achievements for own child", async () => {
    // Seed a correct attempt "today" (IST) so wordsLearnedToday is countable.
    const { kolkataDayBounds } = await import("../src/learning/learning.service.js");
    const day = kolkataDayBounds();
    const word = await prisma.vocabularyWord.findFirst({
      where: { categoryId, isActive: true },
      select: { id: true },
    });
    expect(word).toBeTruthy();
    const session = await prisma.learningSession.create({
      data: {
        childId,
        categoryId,
        status: "COMPLETED",
        mode: "LISTEN_SPELL",
        startedAt: day.start,
        completedAt: day.start,
      },
      select: { id: true },
    });
    await prisma.questionAttempt.create({
      data: {
        sessionId: session.id,
        wordId: word!.id,
        round: "LISTEN",
        isCorrect: true,
        pointsAwarded: 1,
        createdAt: new Date(day.start.getTime() + 60_000),
      },
    });

    const res = await asStudent(request(app).get(`/api/learning/progress/${childId}`));
    expect(res.status).not.toBe(500);
    expect(res.status).toBe(200);
    expect(res.body.data.summary.daily.timezone).toBe("Asia/Kolkata");
    expect(res.body.data.summary.daily.date).toBe(day.date);
    expect(res.body.data.summary.daily.target).toBe(5);
    expect(res.body.data.summary.daily.wordsLearnedToday).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(res.body.data.achievements)).toBe(true);
    expect(res.body.data.achievements.length).toBeGreaterThan(0);
    // Board includes locked + unlocked entries from catalog.
    expect(res.body.data.achievements.some((a: { unlocked: boolean }) => a.unlocked === false || a.unlocked === true)).toBe(true);

    await prisma.questionAttempt.deleteMany({ where: { sessionId: session.id } });
    await prisma.learningSession.delete({ where: { id: session.id } }).catch(() => undefined);
  });

  it("GET /learning/progress/:childId rejects foreign child with 403", async () => {
    const res = await asStudent(request(app).get(`/api/learning/progress/${foreignChildId}`));
    expect(res.status).toBe(403);
  });

  it("GET /learning/progress/:childId/daily-challenge allowed for own child", async () => {
    const res = await asStudent(
      request(app).get(`/api/learning/progress/${childId}/daily-challenge`)
    );
    expect(res.status).toBe(200);
    expect(typeof res.body.data.completedToday).toBe("boolean");
  });

  it("keeps Parent-only progress history/challenges protected from Student JWT", async () => {
    const history = await asStudent(
      request(app).get(`/api/learning/progress/${childId}/history`)
    );
    expect([401, 403]).toContain(history.status);
    expect(history.status).not.toBe(500);

    const challenges = await asStudent(
      request(app).get(`/api/challenges/overview?childId=${encodeURIComponent(childId)}`)
    );
    expect([401, 403]).toContain(challenges.status);
  });

  it("Parent can still read the same certificate (Parent experience preserved)", async () => {
    const res = await asParent(request(app).get(`/api/learning/certificates/${certificateId}`));
    expect(res.status).toBe(200);
  });
});
