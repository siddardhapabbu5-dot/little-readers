import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { hashPassword } from "../src/lib/password.js";
import { resetRazorpayStub, signCheckout, stubMarkOrderPaid } from "../src/payments/razorpay.js";

const app = createApp();
const stamp = Date.now();
const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("Student self-pay — own child Grade 1 checkout", () => {
  let planId = "";
  let level1Id = "";
  let parentId = "";
  let childId = "";
  let otherChildId = "";
  let studentToken = "";
  let parentToken = "";
  const studentLoginId = `SSP${stamp.toString(36).toUpperCase()}`.slice(0, 12);
  const password = "StudentPay1!";

  beforeAll(async () => {
    process.env.PAYMENT_ENABLED = "true";
    process.env.RAZORPAY_ENABLED = "true";
    process.env.CASHFREE_ENABLED = "false";
    delete process.env.RAZORPAY_LIVE_ENABLED;
    process.env.RAZORPAY_USE_STUB = "1";
    process.env.RAZORPAY_KEY_ID = "rzp_test_stub";
    process.env.RAZORPAY_KEY_SECRET = "stub_secret_for_hmac_tests_only";
    process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_stub_tests";
    process.env.TAX_RATE_BPS = "0";
    resetRazorpayStub();

    level1Id = (await prisma.learningLevel.findUniqueOrThrow({ where: { code: "LEVEL_1" } })).id;

    const admin = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@littlereaders.test", password: "AdminDemo1" });
    expect(admin.status).toBe(200);
    const adminToken = admin.body.data.tokens.accessToken as string;

    const plan = await request(app)
      .post("/api/admin/academic/subscription-plans")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Student Self Pay Yearly",
        code: `SSP_Y_${stamp}`,
        durationMonths: 12,
        amountPaise: 39900,
        levelId: level1Id,
        isPublished: true,
      });
    expect(plan.status).toBe(201);
    planId = plan.body.data.id;

    const parentEmail = `ssp_parent_${stamp}@test.local`;
    const reg = await request(app).post("/api/auth/register").send({
      name: "SSP Parent",
      email: parentEmail,
      password: "ParentDemo1",
      acceptTerms: true,
      acceptPrivacy: true,
      parentalConsent: true,
    });
    expect(reg.status).toBe(201);
    parentToken = reg.body.data.tokens.accessToken as string;
    parentId = reg.body.data.user.id as string;

    const child = await prisma.child.create({
      data: {
        parentId,
        displayName: "SSP Kid",
        birthYear: 2018,
        levelId: level1Id,
        hasLearningSeat: false,
        studentCredential: {
          create: {
            studentLoginId,
            passwordHash: await hashPassword(password),
            mustChangePassword: false,
            accountCreationMethod: "TEST_STUDENT_SELF_PAY",
          },
        },
      },
      select: { id: true },
    });
    childId = child.id;

    const other = await prisma.child.create({
      data: {
        parentId,
        displayName: "Other Kid",
        birthYear: 2017,
        levelId: level1Id,
        hasLearningSeat: false,
      },
      select: { id: true },
    });
    otherChildId = other.id;

    const login = await request(app).post("/api/student/auth/login").send({
      studentLoginId,
      password,
      installationId: `ssp-install-${stamp}`,
      platform: "web",
      deviceName: "test",
    });
    expect(login.status).toBe(200);
    expect(login.body.data.student.hasLearningSeat).toBe(false);
    studentToken = login.body.data.tokens.accessToken as string;
  });

  afterAll(async () => {
    if (planId) {
      await prisma.subscriptionPlan
        .update({ where: { id: planId }, data: { isActive: false, isPublished: false } })
        .catch(() => undefined);
    }
  });

  it("rejects Parent payment routes with a Student JWT", async () => {
    const res = await request(app)
      .post("/api/payments/orders")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ planId, childId });
    expect(res.status).toBe(401);
  });

  it("Student can accept agreements, create+verify own-child order, and cannot buy for a sibling", async () => {
    const status = await request(app)
      .get("/api/student/payments/agreements")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(status.status).toBe(200);
    const versionIds = (status.body.data.documents as Array<{ current: { id: string } }>)
      .map((d) => d.current.id)
      .filter(Boolean);
    expect(versionIds.length).toBeGreaterThan(0);

    const accept = await request(app)
      .post("/api/student/payments/agreements/accept")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ versionIds, marketingOptIn: false });
    expect(accept.status).toBe(201);
    expect(accept.body.data.allAccepted).toBe(true);

    const foreign = await request(app)
      .post("/api/student/payments/orders")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ planId, childId: otherChildId });
    expect(foreign.status).toBe(403);
    expect(foreign.body.code).toBe("CHILD_MISMATCH");

    const order = await request(app)
      .post("/api/student/payments/orders")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ planId, childId, region: "IN" });
    expect(order.status, JSON.stringify(order.body)).toBe(201);
    const orderId = order.body.data.orderId as string;
    const paymentId = order.body.data.paymentId as string;

    const payment = await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    expect(payment.userId).toBe(parentId);
    const meta = JSON.parse(payment.metadataJson ?? "{}") as { childId?: string; levelId?: string };
    expect(meta.childId).toBe(childId);
    expect(meta.levelId).toBe(level1Id);

    const paid = stubMarkOrderPaid(orderId);
    const verify = await request(app)
      .post("/api/student/payments/verify")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ orderId, paymentId: paid.id, signature: signCheckout(orderId, paid.id) });
    expect(verify.status, JSON.stringify(verify.body)).toBe(200);

    const access = await request(app)
      .get("/api/student/payments/access")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(access.status).toBe(200);
    expect(access.body.data).toMatchObject({
      childId,
      entitled: true,
      hasLearningSeat: true,
      via: "GRADE",
    });

    const child = await prisma.child.findUniqueOrThrow({
      where: { id: childId },
      select: { hasLearningSeat: true },
    });
    expect(child.hasLearningSeat).toBe(true);

    const receipt = await request(app)
      .get(`/api/student/payments/${paymentId}/receipt`)
      .set("Authorization", `Bearer ${studentToken}`);
    expect(receipt.status).toBe(200);
    expect(receipt.body.data.receiptNumber).toBeTruthy();
  });

  it("Parent grade checkout path remains available", async () => {
    const agree = await request(app)
      .get("/api/agreements")
      .set("Authorization", `Bearer ${parentToken}`);
    if (!agree.body.data.allAccepted) {
      await request(app)
        .post("/api/agreements/accept")
        .set("Authorization", `Bearer ${parentToken}`)
        .send({
          versionIds: agree.body.data.documents.map((d: { current: { id: string } }) => d.current.id),
          marketingOptIn: false,
        });
    }

    const order = await request(app)
      .post("/api/payments/orders")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({ planId, childId: otherChildId, region: "IN" });
    expect(order.status, JSON.stringify(order.body)).toBe(201);
  });
});
