import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import {
  acceptAgreements,
  assertPublishedVersion,
  getAgreementStatus,
} from "../agreements/agreements.service.js";
import { createPolicyVersionLinkToken } from "../privacy/policy-documents.service.js";
import { getChildGradeAccess, effectiveLevelForChild } from "../learning/grade-access.js";
import * as cashfreeService from "./cashfree.service.js";
import * as paymentService from "./payment.service.js";
import type { PriceRegion } from "./region.js";

export type StudentPrincipal = {
  childId: string;
  parentId: string;
  displayName: string;
};

function parseMeta(raw: string | null): Record<string, unknown> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/** Ensure the requested child is exactly the Student JWT child. */
export function assertOwnChild(student: StudentPrincipal, childId: string | undefined) {
  const target = childId?.trim() || student.childId;
  if (target !== student.childId) {
    throw new AppError("You can only buy a subscription for your own account", 403, {
      code: "CHILD_MISMATCH",
    });
  }
  return { childId: student.childId, parentId: student.parentId };
}

async function assertPaymentBelongsToStudent(
  student: StudentPrincipal,
  payment: { metadataJson: string | null }
) {
  const meta = parseMeta(payment.metadataJson);
  if (String(meta.childId ?? "") !== student.childId) {
    throw new AppError("Payment not found for this student", 404);
  }
}

/** Seat flag used by Student login routing; grade sub alone unlocks Learn via GRADE. */
async function markLearningSeat(childId: string) {
  await prisma.child.update({
    where: { id: childId },
    data: { hasLearningSeat: true },
  });
}

export async function getStudentAccess(student: StudentPrincipal) {
  const [access, child] = await Promise.all([
    getChildGradeAccess(student.parentId, student.childId),
    prisma.child.findUnique({
      where: { id: student.childId },
      select: {
        id: true,
        displayName: true,
        hasLearningSeat: true,
        levelId: true,
        level: { select: { id: true, code: true, label: true } },
      },
    }),
  ]);
  if (!child) throw new AppError("Child not found", 404);
  return {
    childId: child.id,
    displayName: child.displayName,
    hasLearningSeat: child.hasLearningSeat,
    entitled: access.entitled,
    via: access.via,
    expiresAt: access.expiresAt,
    gradeLabel: access.gradeLabel,
    level: child.level
      ? { id: child.level.id, code: child.level.code, label: child.level.label }
      : access.level,
  };
}

export async function getStudentPlansCatalog(
  student: StudentPrincipal,
  opts: { region?: PriceRegion } = {}
) {
  const level = await effectiveLevelForChild(student.childId);
  // Phase 1 self-pay: Admin-created kids are Grade 1; catalog is scoped to the child's level.
  return paymentService.getPlansCatalog(level.id, {
    region: opts.region,
    userId: student.parentId,
  });
}

export async function getStudentAgreementStatus(student: StudentPrincipal) {
  // Consents are stored on the sponsor Parent User (Payment.userId FK).
  return getAgreementStatus(student.parentId);
}

export async function acceptStudentAgreements(
  student: StudentPrincipal,
  input: { versionIds: string[]; marketingOptIn: boolean },
  meta: { ipAddress?: string; userAgent?: string }
) {
  return acceptAgreements(student.parentId, input, meta);
}

export async function studentAgreementDocLink(versionId: string) {
  await assertPublishedVersion(versionId);
  const { token, expiresInSec } = createPolicyVersionLinkToken(versionId);
  return {
    path: `/privacy/documents/file?token=${encodeURIComponent(token)}`,
    expiresInSec,
  };
}

export async function createStudentCheckoutOrder(
  student: StudentPrincipal,
  input: {
    planId?: string;
    childId?: string;
    region?: PriceRegion;
  },
  clientPlatform?: string
) {
  assertOwnChild(student, input.childId);
  if (!input.planId?.trim()) {
    throw new AppError("Choose a subscription plan", 400, { code: "PLAN_REQUIRED" });
  }
  return paymentService.createCheckoutOrder(
    student.parentId,
    {
      planId: input.planId,
      childId: student.childId,
      region: input.region,
    },
    clientPlatform
  );
}

export async function createStudentCashfreeOrder(
  student: StudentPrincipal,
  input: {
    planId?: string;
    childId?: string;
    region?: PriceRegion;
    phone?: string;
    returnTo?: "web" | "app" | "sdk";
  },
  clientPlatform?: string
) {
  assertOwnChild(student, input.childId);
  if (!input.planId?.trim()) {
    throw new AppError("Choose a subscription plan", 400, { code: "PLAN_REQUIRED" });
  }
  return cashfreeService.createCashfreeOrder(
    student.parentId,
    {
      planId: input.planId,
      childId: student.childId,
      region: input.region,
      phone: input.phone,
      returnTo: input.returnTo,
    },
    clientPlatform
  );
}

export async function verifyStudentRazorpay(
  student: StudentPrincipal,
  input: { orderId: string; paymentId: string; signature: string }
) {
  const pending = await prisma.payment.findFirst({
    where: {
      userId: student.parentId,
      razorpayOrderId: input.orderId,
      provider: "razorpay",
    },
  });
  if (!pending) throw new AppError("Order not found for this account", 404);
  await assertPaymentBelongsToStudent(student, pending);

  const result = await paymentService.verifyAndActivate(student.parentId, input);
  if ("processing" in result && result.processing) return result;

  await markLearningSeat(student.childId);
  return result;
}

export async function verifyStudentCashfree(student: StudentPrincipal, orderId: string) {
  const pending = await prisma.payment.findFirst({
    where: {
      userId: student.parentId,
      OR: [{ razorpayOrderId: orderId }, { providerRef: orderId, provider: "cashfree" }],
    },
  });
  if (!pending) throw new AppError("Order not found for this account", 404);
  await assertPaymentBelongsToStudent(student, pending);

  const result = await cashfreeService.verifyCashfreeOrder(student.parentId, orderId);
  if ("processing" in result && result.processing) return result;

  await markLearningSeat(student.childId);
  return result;
}

export async function cancelStudentPayment(
  student: StudentPrincipal,
  input: { orderId?: string; paymentId?: string }
) {
  if (!input.paymentId && !input.orderId) {
    throw new AppError("orderId or paymentId is required", 400);
  }
  const payment = await prisma.payment.findFirst({
    where: input.paymentId
      ? { id: input.paymentId, userId: student.parentId }
      : {
          userId: student.parentId,
          OR: [
            { razorpayOrderId: input.orderId! },
            { providerRef: input.orderId!, provider: "cashfree" },
          ],
        },
  });
  if (!payment) throw new AppError("Payment not found", 404);
  await assertPaymentBelongsToStudent(student, payment);
  return paymentService.cancelPendingPayment(student.parentId, input);
}

export async function getStudentReceipt(student: StudentPrincipal, paymentId: string) {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, userId: student.parentId },
    select: { id: true, metadataJson: true },
  });
  if (!payment) throw new AppError("Payment not found", 404);
  await assertPaymentBelongsToStudent(student, payment);
  return paymentService.getPaymentReceipt(student.parentId, paymentId);
}
