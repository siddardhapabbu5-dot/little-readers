import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { recordSubscriptionAudit } from "./audit.js";
import { isSubscriptionRecordEligible } from "./subscription.service.js";
import {
  effectiveLevelForChild,
  getChildGradeAccess,
  productGradeLabel,
  productGradeNumber,
} from "../learning/grade-access.js";

/**
 * Last inclusive calendar day of a months-long period.
 * Example: start 09/12/2026 + 1 month → 08/01/2027.
 */
export function addInclusiveCalendarMonths(periodStart: Date, months: number): Date {
  const end = new Date(periodStart);
  end.setMonth(end.getMonth() + months);
  end.setDate(end.getDate() - 1);
  return end;
}

function parseAdminDateRange(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00.000+05:30`);
  const end = new Date(`${endDate}T23:59:59.999+05:30`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new AppError("Invalid startDate or endDate", 400);
  }
  if (end < start) {
    throw new AppError("End date must be on or after start date", 400);
  }
  return { start, end };
}

/**
 * Admin-granted grade-wise entitlement for one child in one Learn Wise grade (₹0, no gateway).
 * Supports either quick months (1, 3, 6, 12) or manual startDate/endDate (YYYY-MM-DD).
 */
export async function grantChildGradeSubscription(input: {
  childId: string;
  levelId: string;
  months?: number;
  startDate?: string;
  endDate?: string;
  grantedByUserId: string;
}) {
  const isCustomDates = Boolean(input.startDate && input.endDate);
  const customRange = isCustomDates
    ? parseAdminDateRange(input.startDate!, input.endDate!)
    : null;
  const months = isCustomDates ? null : Math.floor(input.months ?? 0);
  if (!isCustomDates && (!Number.isFinite(months) || ![1, 3, 6, 12].includes(months!))) {
    throw new AppError("months must be 1, 3, 6 or 12", 400);
  }
  const [child, level] = await Promise.all([
    prisma.child.findFirst({
      where: { id: input.childId, isActive: true },
      select: { id: true, parentId: true, displayName: true },
    }),
    prisma.learningLevel.findUnique({
      where: { id: input.levelId },
      select: { id: true, code: true, label: true, ageMin: true, ageMax: true },
    }),
  ]);
  if (!child) throw new AppError("Child not found", 404);
  if (!level || !productGradeNumber(level.code)) {
    throw new AppError("levelId must be a Learn Wise grade (Grade 1–4)", 400);
  }

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT id FROM "Child" WHERE id = ${child.id} FOR UPDATE`;
    const now = new Date();
    const current = (
      await tx.subscription.findMany({
        where: { childId: child.id, levelId: level.id },
        orderBy: { expiresAt: "desc" },
        take: 10,
      })
    ).find((r) => isSubscriptionRecordEligible(r, now));
    let startedAt = now;
    let expiresAt: Date;
    let plan: string;
    if (customRange) {
      startedAt = customRange.start;
      expiresAt = customRange.end;
      plan = `GRADE_${productGradeNumber(level.code)}_CUSTOM`;
    } else {
      // Inclusive period: e.g. 1 month from 09/12/2026 ends 08/01/2027 (not 09/01).
      // If stacking, start the day after the current last inclusive expiry day.
      let periodStart = now;
      if (current && current.expiresAt > now) {
        periodStart = new Date(current.expiresAt);
        periodStart.setDate(periodStart.getDate() + 1);
      }
      expiresAt = addInclusiveCalendarMonths(periodStart, months!);
      plan = `GRADE_${productGradeNumber(level.code)}_${months}M`;
    }
    const providerRef = `grade_grant_${child.id}_${level.code}_${Date.now()}`;

    const subscription = await tx.subscription.create({
      data: {
        userId: child.parentId,
        childId: child.id,
        levelId: level.id,
        plan,
        status: "ACTIVE",
        startedAt,
        expiresAt,
        provider: "manual_admin",
        providerRef,
        includedSeats: 1,
        extraSeats: 0,
        verificationStatus: "MANUAL",
        verifiedAt: now,
      },
    });

    await recordSubscriptionAudit(
      {
        userId: child.parentId,
        subscriptionId: subscription.id,
        provider: "manual_admin",
        source: "admin",
        eventType: "GRADE_GRANT",
        fromStatus: null,
        toStatus: subscription.status,
        details: {
          childId: child.id,
          levelCode: level.code,
          months,
          grantedByUserId: input.grantedByUserId,
          expiresAt: expiresAt.toISOString(),
        },
      },
      tx
    );

    await tx.payment.create({
      data: {
        userId: child.parentId,
        subscriptionId: subscription.id,
        amountCents: 0,
        status: "SUCCEEDED",
        provider: "manual_admin",
        purpose: "MANUAL_ADMIN",
        planCode: `MANUAL_${plan}`,
        providerRef: `${providerRef}_payment`,
        paidAt: now,
      },
    });

    return {
      subscription: {
        id: subscription.id,
        childId: child.id,
        childName: child.displayName,
        levelCode: level.code,
        gradeLabel: productGradeLabel(level),
        plan,
        status: subscription.status,
        expiresAt: subscription.expiresAt,
      },
    };
  });
}

/** Admin: end a grade-wise entitlement now (testing expiry / support). */
export async function expireChildGradeSubscription(subscriptionId: string, adminUserId: string) {
  const sub = await prisma.subscription.findUnique({ where: { id: subscriptionId } });
  if (!sub || !sub.childId) throw new AppError("Grade subscription not found", 404);
  const now = new Date();
  const updated = await prisma.subscription.update({
    where: { id: sub.id },
    data: { status: "EXPIRED", expiresAt: now, graceEndsAt: null },
  });
  await recordSubscriptionAudit({
    userId: sub.userId,
    subscriptionId: sub.id,
    provider: sub.provider,
    source: "admin",
    eventType: "GRADE_EXPIRE",
    fromStatus: sub.status,
    toStatus: "EXPIRED",
    details: { adminUserId },
  });
  return { id: updated.id, status: updated.status, expiresAt: updated.expiresAt };
}

const GRADE_SUB_SELECT = {
  id: true,
  plan: true,
  status: true,
  provider: true,
  startedAt: true,
  expiresAt: true,
  cancelledAt: true,
  graceEndsAt: true,
  level: { select: { id: true, code: true, label: true, ageMin: true, ageMax: true } },
} as const;

/** Each active child with its Learn Wise grade, current access and grade-wise subscriptions. */
export async function listChildGradeAccess(parentId: string) {
  // Closed Play testers: auto-grant on this read so current store builds unlock without a new APK.
  const { ensurePlayTesterEntitlements } = await import("./play-tester.js");
  await ensurePlayTesterEntitlements(parentId);

  const children = await prisma.child.findMany({
    where: { parentId, isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      displayName: true,
      gradeSubscriptions: { orderBy: { expiresAt: "desc" }, take: 10, select: GRADE_SUB_SELECT },
    },
  });
  const now = new Date();
  return Promise.all(
    children.map(async (c) => {
      const access = await getChildGradeAccess(parentId, c.id);
      return {
        childId: c.id,
        displayName: c.displayName,
        level: {
          id: access.level.id,
          code: access.level.code,
          ageMin: access.level.ageMin,
          ageMax: access.level.ageMax,
        },
        gradeLabel: access.gradeLabel,
        entitled: access.entitled,
        via: access.via,
        expiresAt: access.expiresAt,
        reason: access.reason,
        gradeSubscriptions: c.gradeSubscriptions.map((s) => ({
          id: s.id,
          plan: s.plan,
          status: s.status,
          provider: s.provider,
          startedAt: s.startedAt,
          expiresAt: s.expiresAt,
          eligible: isSubscriptionRecordEligible(s, now),
          levelCode: s.level?.code ?? null,
          gradeLabel: s.level ? productGradeLabel(s.level) : null,
        })),
      };
    })
  );
}

/** Admin lookup: a parent's children with grade access, by parent email. */
export async function listChildGradeAccessByParentEmail(email: string) {
  const parent = await prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: "insensitive" }, role: "PARENT" },
    select: { id: true, name: true, email: true },
  });
  if (!parent) throw new AppError("Parent not found", 404);
  return { parent, children: await listChildGradeAccess(parent.id) };
}

/** Admin lookup: resolve Student ID → parent household + grade access rows. */
export async function listChildGradeAccessByStudentLoginId(rawStudentLoginId: string) {
  const { normalizeStudentLoginId } = await import("../student-auth/student-id.js");
  const studentLoginId = normalizeStudentLoginId(rawStudentLoginId);
  if (studentLoginId.length < 3) {
    throw new AppError("Enter a valid Student ID", 400, { code: "STUDENT_ID_INVALID" });
  }
  const credential = await prisma.childStudentCredential.findUnique({
    where: { studentLoginId },
    select: {
      childId: true,
      studentLoginId: true,
      isActive: true,
      child: {
        select: {
          isActive: true,
          parentId: true,
          parent: { select: { id: true, name: true, email: true, role: true } },
        },
      },
    },
  });
  if (!credential || !credential.isActive || !credential.child.isActive) {
    throw new AppError("Student not found", 404, { code: "STUDENT_NOT_FOUND" });
  }
  const parent = credential.child.parent;
  if (!parent || parent.role !== "PARENT") {
    throw new AppError("Parent not found for this student", 404);
  }
  const children = await listChildGradeAccess(parent.id);
  // Put the matched student first so support can grant that child immediately.
  children.sort((a, b) => {
    if (a.childId === credential.childId) return -1;
    if (b.childId === credential.childId) return 1;
    return 0;
  });
  return {
    parent: { id: parent.id, name: parent.name, email: parent.email },
    children,
    matchedStudentLoginId: credential.studentLoginId,
    matchedChildId: credential.childId,
  };
}

/**
 * Admin grade-access lookup: parent email (contains @) or Student ID.
 * Keeps email behaviour; Student ID opens the same household grant UI.
 */
export async function listChildGradeAccessForAdminQuery(query: string) {
  const q = query.trim();
  if (!q) {
    throw new AppError("Parent email or Student ID is required", 400);
  }
  if (q.includes("@")) {
    return listChildGradeAccessByParentEmail(q);
  }
  return listChildGradeAccessByStudentLoginId(q);
}

/** Admin view of one child's grade access (any parent). */
export async function getChildGradeAccessForAdmin(childId: string) {
  const child = await prisma.child.findUnique({ where: { id: childId }, select: { parentId: true } });
  if (!child) throw new AppError("Child not found", 404);
  const rows = await listChildGradeAccess(child.parentId);
  const row = rows.find((r) => r.childId === childId);
  if (!row) throw new AppError("Child not found", 404);
  return row;
}

export { effectiveLevelForChild };
