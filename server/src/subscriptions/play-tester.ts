import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { recordSubscriptionAudit } from "./audit.js";
import { isSubscriptionRecordEligible } from "./subscription.service.js";
import {
  effectiveLevelForChild,
  productGradeLabel,
  productGradeNumber,
} from "../learning/grade-access.js";

/**
 * Closed Google Play testing only.
 * Comma/space-separated Parent emails in PLAY_TESTER_PARENT_EMAILS.
 * Empty / unset → nobody gets free tester access (paid Razorpay path unchanged).
 */
export function playTesterParentEmails(): Set<string> {
  const raw = process.env.PLAY_TESTER_PARENT_EMAILS?.trim() ?? "";
  if (!raw) return new Set();
  return new Set(
    raw
      .split(/[,;\s]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function playTesterGrantMonths(): number {
  const n = Number(process.env.PLAY_TESTER_GRANT_MONTHS ?? "3");
  if ([1, 3, 6, 12].includes(n)) return n;
  return 3;
}

export function isPlayTesterParentEmail(email: string | null | undefined): boolean {
  if (!email?.trim()) return false;
  return playTesterParentEmails().has(email.trim().toLowerCase());
}

export async function getPlayTesterStatus(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true },
  });
  if (!user || user.role !== "PARENT") {
    return { eligible: false, email: null as string | null, months: playTesterGrantMonths() };
  }
  return {
    eligible: isPlayTesterParentEmail(user.email),
    email: user.email,
    months: playTesterGrantMonths(),
  };
}

/**
 * Idempotent: for whitelisted Parents, grant Grade access on every active child that
 * still lacks entitlement. Lets the current Play APK unlock Learn without a new client build
 * (Parent dashboard already calls GET /subscriptions/children).
 */
export async function ensurePlayTesterEntitlements(parentId: string): Promise<void> {
  const status = await getPlayTesterStatus(parentId);
  if (!status.eligible) return;

  const children = await prisma.child.findMany({
    where: { parentId, isActive: true },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });
  for (const child of children) {
    try {
      const { getChildGradeAccess } = await import("../learning/grade-access.js");
      const access = await getChildGradeAccess(parentId, child.id);
      if (access.entitled) continue;
      await claimPlayTesterGradeAccess(parentId, child.id);
    } catch {
      // Child without a grade yet, or transient — skip; Parent can finish Grade setup.
    }
  }
}

/**
 * Parent self-claim: free Grade entitlement for one child when Parent email is on the
 * Play tester whitelist. Does not touch Razorpay / Cashfree / Google Play Billing.
 */
export async function claimPlayTesterGradeAccess(userId: string, childId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true, isActive: true },
  });
  if (!user?.isActive || user.role !== "PARENT") {
    throw new AppError("Only Parent accounts can claim tester access", 403, {
      code: "PLAY_TESTER_PARENT_ONLY",
    });
  }
  if (!isPlayTesterParentEmail(user.email)) {
    throw new AppError(
      "This Parent email is not on the Google Play tester free-access list.",
      403,
      { code: "PLAY_TESTER_NOT_LISTED" }
    );
  }

  const child = await prisma.child.findFirst({
    where: { id: childId, parentId: userId, isActive: true },
    select: { id: true, displayName: true, parentId: true },
  });
  if (!child) throw new AppError("Child not found", 404);

  const level = await effectiveLevelForChild(child.id);
  if (!productGradeNumber(level.code)) {
    throw new AppError("Choose a Learn Wise grade for this child first", 400, {
      code: "PLAY_TESTER_GRADE_REQUIRED",
    });
  }

  const months = playTesterGrantMonths();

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

    if (current && current.provider === "play_tester") {
      return {
        alreadyActive: true as const,
        subscription: {
          id: current.id,
          childId: child.id,
          childName: child.displayName,
          levelCode: level.code,
          gradeLabel: productGradeLabel(level),
          plan: current.plan,
          status: current.status,
          expiresAt: current.expiresAt,
          provider: current.provider,
        },
      };
    }

    const base = current && current.expiresAt > now ? current.expiresAt : now;
    const expiresAt = new Date(base);
    expiresAt.setMonth(expiresAt.getMonth() + months);
    const plan = `GRADE_${productGradeNumber(level.code)}_${months}M`;
    const providerRef = `play_tester_${child.id}_${level.code}_${Date.now()}`;

    const subscription = await tx.subscription.create({
      data: {
        userId: child.parentId,
        childId: child.id,
        levelId: level.id,
        plan,
        status: "ACTIVE",
        startedAt: now,
        expiresAt,
        provider: "play_tester",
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
        provider: "play_tester",
        source: "parent",
        eventType: "PLAY_TESTER_CLAIM",
        fromStatus: null,
        toStatus: subscription.status,
        details: {
          childId: child.id,
          levelCode: level.code,
          months,
          parentEmail: user.email,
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
        provider: "play_tester",
        purpose: "MANUAL_ADMIN",
        planCode: `PLAY_TESTER_${plan}`,
        providerRef: `${providerRef}_payment`,
        paidAt: now,
      },
    });

    // Grade-wise entitlement unlocks Learn; seat flag kept in sync for Parent dashboard UI.
    await tx.child.update({
      where: { id: child.id },
      data: { hasLearningSeat: true },
    });

    return {
      alreadyActive: false as const,
      subscription: {
        id: subscription.id,
        childId: child.id,
        childName: child.displayName,
        levelCode: level.code,
        gradeLabel: productGradeLabel(level),
        plan,
        status: subscription.status,
        expiresAt: subscription.expiresAt,
        provider: "play_tester",
      },
    };
  });
}
