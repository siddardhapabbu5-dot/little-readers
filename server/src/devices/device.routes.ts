import { Router } from "express";
import { z } from "zod";
import {
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import { AppError } from "../lib/errors.js";
import {
  getChildDeviceStatus,
  listDeviceTransfers,
  registerOrVerifyStudentDevice,
  transferStudentDevice,
} from "./device.service.js";
import {
  assignLearningSeat,
  cancelParentSubscription,
  getAdminSubscriptionHistory,
  getParentSubscription,
  grantExtraSeats,
  grantManualSubscription,
  listSubscriptionsForAdmin,
  revokeExtraSeats,
  unassignLearningSeat,
} from "../subscriptions/subscription.service.js";
import {
  expireChildGradeSubscription,
  getChildGradeAccessForAdmin,
  grantChildGradeSubscription,
  listChildGradeAccess,
  listChildGradeAccessForAdminQuery,
} from "../subscriptions/grade-subscription.service.js";
import {
  claimPlayTesterGradeAccess,
  getPlayTesterStatus,
} from "../subscriptions/play-tester.js";
import { validateBody } from "../middleware/validate.js";

export const deviceRouter = Router();
export const subscriptionRouter = Router();

const registerSchema = z.object({
  childId: z.string().min(1),
  installationId: z.string().min(16).max(128),
  platform: z.enum(["ios", "android", "web", "unknown"]).or(z.string().min(2).max(40)),
  deviceLabel: z.string().max(80).optional(),
  appVersion: z.string().max(40).optional(),
});

const transferSchema = z.object({
  childId: z.string().min(1),
  reason: z.string().max(300).optional(),
  newInstallationId: z.string().min(16).max(128).optional(),
  platform: z.string().max(40).optional(),
  deviceLabel: z.string().max(80).optional(),
  appVersion: z.string().max(40).optional(),
});

deviceRouter.use(requireAuth, requireRoles("PARENT", "ADMIN", "SUPER_ADMIN"));

deviceRouter.get("/children/:childId", async (req: AuthenticatedRequest, res, next) => {
  try {
    const childId = String(req.params.childId);
    // ownership check via transfer list helper pattern
    const status = await getChildDeviceStatus(childId);
    // Ensure caller owns child unless admin
    if (req.user!.role === "PARENT") {
      const { prisma } = await import("../lib/prisma.js");
      const child = await prisma.child.findFirst({
        where: { id: childId, parentId: req.user!.id, isActive: true },
      });
      if (!child) throw new AppError("Child not found", 404);
    }
    res.status(200).json({ data: status });
  } catch (error) {
    next(error);
  }
});

deviceRouter.post("/register", async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError("Invalid device registration payload", 400, parsed.error.flatten());
    }
    const data = await registerOrVerifyStudentDevice({
      userId: req.user!.id,
      role: req.user!.role,
      ...parsed.data,
      platform: String(parsed.data.platform),
    });
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
});

deviceRouter.post("/transfer", async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = transferSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError("Invalid transfer payload", 400, parsed.error.flatten());
    }
    const data = await transferStudentDevice({
      userId: req.user!.id,
      role: req.user!.role,
      ...parsed.data,
    });
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
});

deviceRouter.get(
  "/children/:childId/transfers",
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await listDeviceTransfers(
        String(req.params.childId),
        req.user!.id,
        req.user!.role
      );
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

subscriptionRouter.use(requireAuth, requireRoles("PARENT", "ADMIN", "SUPER_ADMIN"));

const seatChildSchema = z.object({
  childId: z.string().min(1),
});

const grantSeatsSchema = z.object({
  parentUserId: z.string().min(1),
  seats: z.number().int().min(1).max(20),
  amountCents: z.number().int().min(0).optional(),
  provider: z.string().min(2).max(40).optional(),
  providerRef: z.string().min(2).max(120).optional(),
});

subscriptionRouter.get("/me", async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getParentSubscription(req.user!.id);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
});

/** Each child's Learn Wise grade and whether a subscription covers it. */
subscriptionRouter.get(
  "/children",
  requireRoles("PARENT", "ADMIN", "SUPER_ADMIN"),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await listChildGradeAccess(req.user!.id);
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

const isoDateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format");

const gradeGrantSchema = z
  .object({
    childId: z.string().min(1),
    levelId: z.string().min(1),
    months: z.union([z.literal(1), z.literal(3), z.literal(6), z.literal(12)]).optional(),
    startDate: isoDateStr.optional(),
    endDate: isoDateStr.optional(),
  })
  .refine((d) => Boolean(d.months) || (Boolean(d.startDate) && Boolean(d.endDate)), {
    message: "Provide either months or both startDate and endDate",
  });

subscriptionRouter.post(
  "/admin/grade-grant",
  requireRoles("ADMIN", "SUPER_ADMIN"),
  validateBody(gradeGrantSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await grantChildGradeSubscription({ ...req.body, grantedByUserId: req.user!.id });
      res.status(201).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

const playTesterClaimSchema = z.object({
  childId: z.string().min(1),
});

/** Closed Play testing: Parent email must be listed in PLAY_TESTER_PARENT_EMAILS. */
subscriptionRouter.get("/play-tester/status", async (req: AuthenticatedRequest, res, next) => {
  try {
    res.status(200).json({ data: await getPlayTesterStatus(req.user!.id) });
  } catch (error) {
    next(error);
  }
});

subscriptionRouter.post(
  "/play-tester/claim",
  validateBody(playTesterClaimSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await claimPlayTesterGradeAccess(req.user!.id, req.body.childId);
      res.status(data.alreadyActive ? 200 : 201).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

subscriptionRouter.post(
  "/admin/grade-subscriptions/:id/expire",
  requireRoles("ADMIN", "SUPER_ADMIN"),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await expireChildGradeSubscription(String(req.params.id), req.user!.id);
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

subscriptionRouter.get(
  "/admin/grade-access",
  requireRoles("ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const email = typeof req.query.email === "string" ? req.query.email : "";
      const studentLoginId =
        typeof req.query.studentLoginId === "string" ? req.query.studentLoginId : "";
      const q = typeof req.query.q === "string" ? req.query.q : "";
      // q / email / studentLoginId — Student ID when no @, else parent email.
      const query = (q || studentLoginId || email).trim();
      if (!query) {
        throw new AppError("Parent email or Student ID is required", 400);
      }
      res.status(200).json({ data: await listChildGradeAccessForAdminQuery(query) });
    } catch (error) {
      next(error);
    }
  }
);

subscriptionRouter.get(
  "/admin/children/:childId/grade-access",
  requireRoles("ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const data = await getChildGradeAccessForAdmin(String(req.params.childId));
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

subscriptionRouter.post(
  "/seats/assign",
  validateBody(seatChildSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await assignLearningSeat(req.user!.id, req.body.childId);
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

subscriptionRouter.post(
  "/seats/unassign",
  validateBody(seatChildSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await unassignLearningSeat(req.user!.id, req.body.childId);
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

subscriptionRouter.post(
  "/seats/grant",
  requireRoles("ADMIN", "SUPER_ADMIN"),
  validateBody(grantSeatsSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await grantExtraSeats({
        ...req.body,
        grantedByUserId: req.user!.id,
      });
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

const grantSubscriptionSchema = z.object({
  parentEmail: z.string().email().max(254),
  months: z.number().int().min(1).max(24),
});

subscriptionRouter.post(
  "/admin/grant",
  requireRoles("ADMIN", "SUPER_ADMIN"),
  validateBody(grantSubscriptionSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await grantManualSubscription({
        ...req.body,
        grantedByUserId: req.user!.id,
      });
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

const revokeSeatsSchema = z.object({
  parentUserId: z.string().min(1),
  seats: z.number().int().min(1).max(20),
});

subscriptionRouter.post(
  "/seats/revoke",
  requireRoles("ADMIN", "SUPER_ADMIN"),
  validateBody(revokeSeatsSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await revokeExtraSeats({
        ...req.body,
        grantedByUserId: req.user!.id,
      });
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

subscriptionRouter.post(
  "/cancel",
  requireRoles("PARENT", "ADMIN", "SUPER_ADMIN"),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const parentUserId =
        req.user!.role === "PARENT"
          ? req.user!.id
          : typeof req.body?.parentUserId === "string"
            ? req.body.parentUserId
            : req.user!.id;
      if (req.user!.role === "PARENT" && parentUserId !== req.user!.id) {
        throw new AppError("Parents may only cancel their own subscription", 403);
      }
      const data = await cancelParentSubscription(parentUserId);
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

subscriptionRouter.get(
  "/admin",
  requireRoles("ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const q = typeof req.query.q === "string" ? req.query.q.slice(0, 120) : undefined;
      const data = await listSubscriptionsForAdmin(50, q);
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);

subscriptionRouter.get(
  "/admin/:userId/history",
  requireRoles("ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const data = await getAdminSubscriptionHistory(String(req.params.userId));
      res.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  }
);
