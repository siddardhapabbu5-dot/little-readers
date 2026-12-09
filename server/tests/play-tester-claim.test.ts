import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

const app = createApp();
const stamp = Date.now();
const testerEmail = `play_tester_winilla_${stamp}@test.local`;
const otherEmail = `play_tester_other_${stamp}@test.local`;

async function registerParent(email: string, tag: string) {
  const reg = await request(app).post("/api/auth/register").send({
    name: `PlayTester ${tag}`,
    email,
    password: "ParentDemo1",
    acceptTerms: true,
    acceptPrivacy: true,
    parentalConsent: true,
  });
  expect(reg.status).toBe(201);
  const token = reg.body.data.tokens.accessToken as string;
  const status = await request(app).get("/api/agreements").set("Authorization", `Bearer ${token}`);
  await request(app)
    .post("/api/agreements/accept")
    .set("Authorization", `Bearer ${token}`)
    .send({
      versionIds: status.body.data.documents.map((d: { current: { id: string } }) => d.current.id),
    });
  return { token, id: reg.body.data.user.id as string };
}

async function addChild(token: string, name: string) {
  const res = await request(app)
    .post("/api/children")
    .set("Authorization", `Bearer ${token}`)
    .send({ displayName: name, birthDate: "10/02/2020", level: "LEVEL_1" });
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.data.id as string;
}

describe("Play tester free Grade claim (whitelist only)", () => {
  const saved = process.env.PLAY_TESTER_PARENT_EMAILS;
  const savedMonths = process.env.PLAY_TESTER_GRANT_MONTHS;

  beforeAll(() => {
    process.env.PLAY_TESTER_PARENT_EMAILS = testerEmail;
    process.env.PLAY_TESTER_GRANT_MONTHS = "3";
  });

  afterAll(() => {
    if (saved === undefined) delete process.env.PLAY_TESTER_PARENT_EMAILS;
    else process.env.PLAY_TESTER_PARENT_EMAILS = saved;
    if (savedMonths === undefined) delete process.env.PLAY_TESTER_GRANT_MONTHS;
    else process.env.PLAY_TESTER_GRANT_MONTHS = savedMonths;
  });

  it("lets a whitelisted Parent claim Grade 1 for their child; others are refused", async () => {
    const tester = await registerParent(testerEmail, "in");
    const childId = await addChild(tester.token, `WinillaKid${stamp}`);

    const status = await request(app)
      .get("/api/subscriptions/play-tester/status")
      .set("Authorization", `Bearer ${tester.token}`);
    expect(status.status).toBe(200);
    expect(status.body.data.eligible).toBe(true);

    // GET /subscriptions/children auto-claims for whitelist Parents (current Play APK path).
    const auto = await request(app)
      .get("/api/subscriptions/children")
      .set("Authorization", `Bearer ${tester.token}`);
    expect(auto.status).toBe(200);
    expect(auto.body.data[0].entitled).toBe(true);

    const claim = await request(app)
      .post("/api/subscriptions/play-tester/claim")
      .set("Authorization", `Bearer ${tester.token}`)
      .send({ childId });
    expect(claim.status).toBe(200);
    expect(claim.body.data.alreadyActive).toBe(true);
    expect(claim.body.data.subscription.provider).toBe("play_tester");
    expect(claim.body.data.subscription.levelCode).toBe("LEVEL_1");

    const outsider = await registerParent(otherEmail, "out");
    const otherChild = await addChild(outsider.token, `OtherKid${stamp}`);
    const deniedStatus = await request(app)
      .get("/api/subscriptions/play-tester/status")
      .set("Authorization", `Bearer ${outsider.token}`);
    expect(deniedStatus.body.data.eligible).toBe(false);
    const denied = await request(app)
      .post("/api/subscriptions/play-tester/claim")
      .set("Authorization", `Bearer ${outsider.token}`)
      .send({ childId: otherChild });
    expect(denied.status).toBe(403);
    expect(denied.body.code).toBe("PLAY_TESTER_NOT_LISTED");

    const outsiderKids = await request(app)
      .get("/api/subscriptions/children")
      .set("Authorization", `Bearer ${outsider.token}`);
    expect(outsiderKids.body.data[0].entitled).toBe(false);

    await prisma.payment.deleteMany({ where: { userId: { in: [tester.id, outsider.id] } } });
    await prisma.subscription.deleteMany({ where: { userId: { in: [tester.id, outsider.id] } } });
  });
});
