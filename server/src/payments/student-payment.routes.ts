import { Router } from "express";
import { z } from "zod";
import {
  requireStudentAuth,
  type StudentAuthenticatedRequest,
} from "../middleware/student-auth.js";
import { validateBody } from "../middleware/validate.js";
import { PRICE_REGIONS } from "./region.js";
import * as studentPayment from "./student-payment.service.js";

export const studentPaymentsRouter = Router();

studentPaymentsRouter.use(requireStudentAuth);

const regionField = z.enum(PRICE_REGIONS).optional();

function principal(req: StudentAuthenticatedRequest): studentPayment.StudentPrincipal {
  return {
    childId: req.student!.childId,
    parentId: req.student!.parentId,
    displayName: req.student!.displayName,
  };
}

studentPaymentsRouter.get("/access", async (req: StudentAuthenticatedRequest, res, next) => {
  try {
    res.json({ data: await studentPayment.getStudentAccess(principal(req)) });
  } catch (e) {
    next(e);
  }
});

studentPaymentsRouter.get("/plans", async (req: StudentAuthenticatedRequest, res, next) => {
  try {
    const region = regionField.catch(undefined).parse(req.query.region);
    res.json({
      data: await studentPayment.getStudentPlansCatalog(principal(req), { region }),
    });
  } catch (e) {
    next(e);
  }
});

studentPaymentsRouter.get("/agreements", async (req: StudentAuthenticatedRequest, res, next) => {
  try {
    res.json({ data: await studentPayment.getStudentAgreementStatus(principal(req)) });
  } catch (e) {
    next(e);
  }
});

studentPaymentsRouter.post(
  "/agreements/accept",
  validateBody(
    z.object({
      versionIds: z.array(z.string().min(1)).min(1).max(10),
      marketingOptIn: z.boolean().default(false),
    })
  ),
  async (req: StudentAuthenticatedRequest, res, next) => {
    try {
      const data = await studentPayment.acceptStudentAgreements(principal(req), req.body, {
        ipAddress: req.ip,
        userAgent: req.get("user-agent") ?? undefined,
      });
      res.status(201).json({ data });
    } catch (e) {
      next(e);
    }
  }
);

studentPaymentsRouter.post(
  "/agreements/versions/:id/link",
  async (req: StudentAuthenticatedRequest, res, next) => {
    try {
      res.json({
        data: await studentPayment.studentAgreementDocLink(String(req.params.id)),
      });
    } catch (e) {
      next(e);
    }
  }
);

studentPaymentsRouter.post(
  "/orders",
  validateBody(
    z.object({
      planId: z.string().min(1),
      childId: z.string().min(1).max(64).optional(),
      region: regionField,
    })
  ),
  async (req: StudentAuthenticatedRequest, res, next) => {
    try {
      const data = await studentPayment.createStudentCheckoutOrder(
        principal(req),
        req.body,
        req.header("x-client-platform") ?? undefined
      );
      res.status(201).json({ data });
    } catch (e) {
      next(e);
    }
  }
);

studentPaymentsRouter.post(
  "/cashfree/orders",
  validateBody(
    z.object({
      planId: z.string().min(1),
      childId: z.string().min(1).max(64).optional(),
      seats: z.number().int().min(1).max(20).optional(),
      phone: z.string().min(10).max(16).optional(),
      returnTo: z.enum(["web", "app", "sdk"]).optional(),
      region: regionField,
    })
  ),
  async (req: StudentAuthenticatedRequest, res, next) => {
    try {
      const data = await studentPayment.createStudentCashfreeOrder(
        principal(req),
        req.body,
        req.header("x-client-platform") ?? undefined
      );
      res.status(201).json({ data });
    } catch (e) {
      next(e);
    }
  }
);

studentPaymentsRouter.post(
  "/cashfree/verify",
  validateBody(z.object({ orderId: z.string().min(3).max(64) })),
  async (req: StudentAuthenticatedRequest, res, next) => {
    try {
      res.json({
        data: await studentPayment.verifyStudentCashfree(principal(req), req.body.orderId),
      });
    } catch (e) {
      next(e);
    }
  }
);

studentPaymentsRouter.post(
  "/verify",
  validateBody(
    z.object({
      orderId: z.string().min(1),
      paymentId: z.string().min(1),
      signature: z.string().min(1),
    })
  ),
  async (req: StudentAuthenticatedRequest, res, next) => {
    try {
      res.json({ data: await studentPayment.verifyStudentRazorpay(principal(req), req.body) });
    } catch (e) {
      next(e);
    }
  }
);

studentPaymentsRouter.post(
  "/cancel",
  validateBody(
    z.object({
      orderId: z.string().min(1).optional(),
      paymentId: z.string().min(1).optional(),
    })
  ),
  async (req: StudentAuthenticatedRequest, res, next) => {
    try {
      res.json({ data: await studentPayment.cancelStudentPayment(principal(req), req.body) });
    } catch (e) {
      next(e);
    }
  }
);

studentPaymentsRouter.get(
  "/:id/receipt",
  async (req: StudentAuthenticatedRequest, res, next) => {
    try {
      res.json({
        data: await studentPayment.getStudentReceipt(principal(req), String(req.params.id)),
      });
    } catch (e) {
      next(e);
    }
  }
);
