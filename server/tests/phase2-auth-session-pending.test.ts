/**
 * Phase 2 Authentication & Session — pending points 6–9 local verification.
 * Uses throwaway accounts only. Never prints passwords, OTPs, or tokens.
 */
import { beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { takeTestOtpEmail } from "../src/lib/email.js";
import { env } from "../src/config/env.js";
import { hashPassword } from "../src/lib/password.js";
import { activateParentDeviceSession } from "../src/parent-auth/session.service.js";

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);
const TAG = `p2auth_${Date.now()}`;
const INSTALL = `install_${TAG}_abcdefghijklmnop`;

describe.skipIf(!hasDb)("Phase 2 auth session pending points 6–9", () => {
  let adminToken = "";
  let level1Id = "";
  const mailbox = () => env.ADMIN_SHARED_STUDENT_OTP_EMAIL.trim().toLowerCase();
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  const resetAdminOtpBudget = async () => {
    await prisma.emailOtp.deleteMany({
      where: { purpose: "ADMIN_SHARED_STUDENT_CREATE" },
    });
  };

  beforeAll(async () => {
    process.env.JWT_SECRET =
      process.env.JWT_SECRET ?? "dev_only_change_me_to_a_long_random_secret_value";

    level1Id = (
      await prisma.learningLevel.findUniqueOrThrow({ where: { code: "LEVEL_1" } })
    ).id;

    const adminLogin = await request(app).post("/api/auth/login").send({
      email: "admin@littlereaders.test",
      password: "AdminDemo1",
    });
    expect(adminLogin.status).toBe(200);
    expect(["ADMIN", "SUPER_ADMIN"]).toContain(adminLogin.body.data.user.role);
    adminToken = adminLogin.body.data.tokens.accessToken;
  });

  // ── Point 7 — Admin login ──────────────────────────────────────────────
  describe("Point 7 — Admin login verification", () => {
    it("rejects invalid Admin credentials without leaking account state", async () => {
      const bad = await request(app).post("/api/auth/login").send({
        email: "admin@littlereaders.test",
        password: "DefinitelyWrongPass1!",
      });
      expect(bad.status).toBe(401);
      expect(bad.body.data?.tokens).toBeUndefined();
      expect(JSON.stringify(bad.body)).not.toMatch(/passwordHash|AdminDemo/i);
    });

    it("valid Admin reaches /auth/me with Admin role; Admin-only route protected from Parent", async () => {
      const me = await request(app).get("/api/auth/me").set(auth(adminToken));
      expect(me.status).toBe(200);
      expect(["ADMIN", "SUPER_ADMIN"]).toContain(me.body.data.role);

      const parentEmail = `${TAG}_p7_parent@example.com`;
      await prisma.user.create({
        data: {
          name: "P7 Parent",
          email: parentEmail,
          passwordHash: await hashPassword("ParentPass1"),
          role: "PARENT",
          isActive: true,
        },
      });
      const parentLogin = await request(app)
        .post("/api/auth/login")
        .send({ email: parentEmail, password: "ParentPass1" });
      expect(parentLogin.status).toBe(200);

      const blocked = await request(app)
        .get("/api/children/admin/parents")
        .set(auth(parentLogin.body.data.tokens.accessToken));
      expect(blocked.status).toBe(403);

      const allowed = await request(app)
        .get("/api/children/admin/parents")
        .set(auth(adminToken));
      expect(allowed.status).toBe(200);
    });
  });

  // ── Points 6, 8, 9 — create student → change → reset → logout → re-login ─
  describe("Points 6 / 8 / 9 — Admin-created student lifecycle + logout", () => {
    let studentLoginId = "";
    let tempPassword = "";
    let newPassword = "NewStudent9";
    let childId = "";

    it("Point 8: Admin creates Grade 1 student without email/phone; Student ID login works", async () => {
      await resetAdminOtpBudget();
      const sent = await request(app)
        .post("/api/student/auth/admin/shared-email-otp/send")
        .set(auth(adminToken))
        .send({});
      expect(sent.status).toBe(200);
      const otp = takeTestOtpEmail(mailbox(), "ADMIN_SHARED_STUDENT_CREATE")!;
      expect(otp).toBeTruthy();
      const ver = await request(app)
        .post("/api/student/auth/admin/shared-email-otp/verify")
        .set(auth(adminToken))
        .send({ otp });
      expect(ver.status).toBe(200);

      const sid = `P2${TAG.slice(-8)}`.replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
      const created = await request(app)
        .post("/api/student/auth/admin/shared-email-otp/children")
        .set(auth(adminToken))
        .send({
          verificationToken: ver.body.data.verificationToken,
          displayName: `P2 Student ${TAG}`.slice(0, 50),
          birthYear: 2018,
          levelId: level1Id,
          level: "LEVEL_1",
          preferredStudentLoginId: sid,
          // intentionally omit email + phone
        });
      expect(created.status).toBe(201);
      expect(created.body.data.credentials.studentLoginId).toBeTruthy();
      expect(created.body.data.credentials.temporaryPassword).toBeTruthy();
      studentLoginId = created.body.data.credentials.studentLoginId;
      tempPassword = created.body.data.credentials.temporaryPassword;
      childId = created.body.data.child.id;

      const login = await request(app).post("/api/student/auth/login").send({
        studentLoginId,
        password: tempPassword,
        installationId: INSTALL + "a",
        platform: "android",
      });
      expect(login.status).toBe(200);
      expect(login.body.data.student.mustChangePassword).toBe(true);
      expect(login.body.data.principal ?? login.body.data.student).toBeTruthy();

      const studentToken = login.body.data.tokens.accessToken as string;
      const rightMe = await request(app)
        .get("/api/student/auth/me")
        .set(auth(studentToken));
      expect(rightMe.status).toBe(200);
      expect(rightMe.body.data.principal).toBe("CHILD");
      expect(rightMe.body.data.childId).toBe(childId);

      // Student JWT not accepted by Parent/Admin User /auth/me
      const wrongMe = await request(app).get("/api/auth/me").set(auth(studentToken));
      expect(wrongMe.status).toBe(401);

      // Student JWT not accepted by Admin-only directory
      const adminOnly = await request(app)
        .get("/api/children/admin/parents")
        .set(auth(studentToken));
      expect([401, 403]).toContain(adminOnly.status);
    });

    it("Point 6: Student password change validates current/new/confirm; old rejected; new works", async () => {
      const login = await request(app).post("/api/student/auth/login").send({
        studentLoginId,
        password: tempPassword,
        installationId: INSTALL + "b",
        platform: "android",
      });
      expect(login.status).toBe(200);
      const studentToken = login.body.data.tokens.accessToken as string;

      const wrongCurrent = await request(app)
        .post("/api/student/auth/change-password")
        .set(auth(studentToken))
        .send({
          currentPassword: "WrongTemp99",
          newPassword,
          confirmPassword: newPassword,
        });
      // Incorrect current password → 401 (does not reveal hash; rejects change)
      expect(wrongCurrent.status).toBe(401);

      const mismatch = await request(app)
        .post("/api/student/auth/change-password")
        .set(auth(studentToken))
        .send({
          currentPassword: tempPassword,
          newPassword,
          confirmPassword: "OtherPass99",
        });
      expect(mismatch.status).toBe(400);

      const ok = await request(app)
        .post("/api/student/auth/change-password")
        .set(auth(studentToken))
        .send({
          currentPassword: tempPassword,
          newPassword,
          confirmPassword: newPassword,
        });
      expect(ok.status).toBe(200);
      expect(ok.body.data.mustReLogin).toBe(true);

      const stale = await request(app)
        .get("/api/student/auth/me")
        .set(auth(studentToken));
      expect(stale.status).toBe(401);

      const oldLogin = await request(app).post("/api/student/auth/login").send({
        studentLoginId,
        password: tempPassword,
        installationId: INSTALL + "c",
        platform: "android",
      });
      expect(oldLogin.status).toBe(401);

      const newLogin = await request(app).post("/api/student/auth/login").send({
        studentLoginId,
        password: newPassword,
        installationId: INSTALL + "d",
        platform: "android",
      });
      expect(newLogin.status).toBe(200);
      expect(newLogin.body.data.student.mustChangePassword).toBe(false);
    });

    it("Point 6: Admin credential reset issues temp password; prior sessions revoked", async () => {
      const before = await request(app).post("/api/student/auth/login").send({
        studentLoginId,
        password: newPassword,
        installationId: INSTALL + "e",
        platform: "android",
      });
      expect(before.status).toBe(200);
      const beforeToken = before.body.data.tokens.accessToken as string;

      const reset = await request(app)
        .post(`/api/student/auth/admin/children/${childId}/credential/reset`)
        .set(auth(adminToken))
        .send({});
      expect(reset.status).toBe(200);
      expect(reset.body.data.temporaryPassword).toBeTruthy();
      expect(reset.body.data.mustChangePassword).toBe(true);
      tempPassword = reset.body.data.temporaryPassword;

      const stale = await request(app)
        .get("/api/student/auth/me")
        .set(auth(beforeToken));
      expect(stale.status).toBe(401);

      const oldPw = await request(app).post("/api/student/auth/login").send({
        studentLoginId,
        password: newPassword,
        installationId: INSTALL + "f",
        platform: "android",
      });
      expect(oldPw.status).toBe(401);

      const withTemp = await request(app).post("/api/student/auth/login").send({
        studentLoginId,
        password: tempPassword,
        installationId: INSTALL + "g",
        platform: "android",
      });
      expect(withTemp.status).toBe(200);
      expect(withTemp.body.data.student.mustChangePassword).toBe(true);

      // Stabilize password for logout tests (no secrets logged)
      const token = withTemp.body.data.tokens.accessToken as string;
      newPassword = "StableStud9";
      const change = await request(app)
        .post("/api/student/auth/change-password")
        .set(auth(token))
        .send({
          currentPassword: tempPassword,
          newPassword,
          confirmPassword: newPassword,
        });
      expect(change.status).toBe(200);
    });

    it("Point 9: Student logout revokes session; re-login works", async () => {
      const login = await request(app).post("/api/student/auth/login").send({
        studentLoginId,
        password: newPassword,
        installationId: INSTALL + "h",
        platform: "android",
      });
      expect(login.status).toBe(200);
      const token = login.body.data.tokens.accessToken as string;

      const alive = await request(app).get("/api/student/auth/me").set(auth(token));
      expect(alive.status).toBe(200);

      const logout = await request(app)
        .post("/api/student/auth/logout")
        .set(auth(token))
        .send({});
      expect(logout.status).toBe(200);
      expect(logout.body.data.ok).toBe(true);

      const dead = await request(app).get("/api/student/auth/me").set(auth(token));
      expect(dead.status).toBe(401);

      const again = await request(app).post("/api/student/auth/login").send({
        studentLoginId,
        password: newPassword,
        installationId: INSTALL + "i",
        platform: "android",
      });
      expect(again.status).toBe(200);
      const me = await request(app)
        .get("/api/student/auth/me")
        .set(auth(again.body.data.tokens.accessToken));
      expect(me.status).toBe(200);
      expect(me.body.data.principal).toBe("CHILD");
    });

    it("Point 9: Parent logout revokes device session; re-login works", async () => {
      const email = `${TAG}_p9_parent@example.com`;
      const password = "ParentPass1";
      const reg = await request(app).post("/api/auth/register").send({
        name: "P9 Parent",
        email,
        password,
        acceptTerms: true,
        acceptPrivacy: true,
        parentalConsent: true,
      });
      expect(reg.status).toBe(201);
      const parentId = reg.body.data.user.id as string;

      const parent = await prisma.user.findUniqueOrThrow({ where: { id: parentId } });
      const deviceId = `device_${TAG}_parent_abcdefgh`;
      const session = await activateParentDeviceSession({
        parent,
        deviceId,
        platform: "android",
      });
      const access = session.tokens.accessToken;

      expect(
        (await request(app).get("/api/children").set(auth(access))).status
      ).toBe(200);

      const logout = await request(app)
        .post("/api/parent/auth/logout")
        .set(auth(access))
        .send({ deviceId });
      expect(logout.status).toBe(200);

      const dead = await request(app).get("/api/children").set(auth(access));
      expect(dead.status).toBe(401);

      const again = await request(app).post("/api/auth/login").send({
        email,
        password,
        deviceId,
        platform: "android",
      });
      expect(again.status).toBe(200);
      expect(
        (
          await request(app)
            .get("/api/children")
            .set(auth(again.body.data.tokens.accessToken))
        ).status
      ).toBe(200);
    });

    it("Point 9: Admin re-login after prior Admin JWT still works; Student JWT does not interfere", async () => {
      const adminAgain = await request(app).post("/api/auth/login").send({
        email: "admin@littlereaders.test",
        password: "AdminDemo1",
      });
      expect(adminAgain.status).toBe(200);
      expect(["ADMIN", "SUPER_ADMIN"]).toContain(adminAgain.body.data.user.role);

      const studentLogin = await request(app).post("/api/student/auth/login").send({
        studentLoginId,
        password: newPassword,
        installationId: INSTALL + "j",
        platform: "android",
      });
      expect(studentLogin.status).toBe(200);

      // Admin token still valid for Admin routes (separate principal)
      const adminMe = await request(app)
        .get("/api/auth/me")
        .set(auth(adminAgain.body.data.tokens.accessToken));
      expect(adminMe.status).toBe(200);
      expect(["ADMIN", "SUPER_ADMIN"]).toContain(adminMe.body.data.role);

      // Student still only on student /me
      const studentMe = await request(app)
        .get("/api/student/auth/me")
        .set(auth(studentLogin.body.data.tokens.accessToken));
      expect(studentMe.status).toBe(200);
      expect(studentMe.body.data.principal).toBe("CHILD");
    });
  });
});
