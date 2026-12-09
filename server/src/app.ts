import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { apiRouter } from "./routes/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VOCAB_MEDIA = path.resolve(__dirname, "../storage/vocab-media");
/** Local QA: serve Grade 2 accepted flat JPGs (910) without copying/compressing originals. */
const GRADE2_ACCEPTED_MEDIA = path.resolve(
  __dirname,
  "../../exports/grade2-free-3d-images"
);

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  const configuredOrigins = env.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean);
  app.use(
    cors({
      origin(origin, callback) {
        // Non-browser clients (mobile native / curl) send no Origin.
        if (!origin) {
          callback(null, true);
          return;
        }
        const isLocalExpo =
          env.NODE_ENV !== "production" &&
          /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
        if (configuredOrigins.includes(origin) || isLocalExpo) {
          callback(null, true);
          return;
        }
        callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    })
  );
  // Capture raw body for Razorpay / Cashfree webhook HMAC (must run before general JSON parser).
  app.use(
    ["/api/payments/webhook", "/api/payments/cashfree/webhook"],
    express.json({
      limit: "1mb",
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString("utf8");
      },
    })
  );
  app.use(express.json({ limit: "1mb" }));
  morgan.token("safe-url", (req: express.Request) =>
    (req.originalUrl || req.url).replace(/([?&]token=)[^&]*/gi, "$1[redacted]")
  );
  app.use(
    morgan(
      env.NODE_ENV === "production"
        ? ':remote-addr - :remote-user [:date[clf]] ":method :safe-url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent"'
        : ":method :safe-url :status :response-time ms - :res[content-length]"
    )
  );

  app.get("/", (_req, res) => {
    res.status(200).json({
      service: "little-readers-api",
      status: "ok",
      message: "API is running. Use /api routes from the web app.",
      health: "/api/health",
      webApp: "http://localhost:3100",
    });
  });

  // Expo screens fire many requests per tab focus, and families on one mobile
  // carrier often share a single public IP, so production needs headroom too.
  const rateMax =
    env.NODE_ENV === "production"
      ? Math.max(env.RATE_LIMIT_MAX, 1000)
      : Math.max(env.RATE_LIMIT_MAX, 5000);
  app.use(
    "/api",
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: rateMax,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Too many requests, please try again later" },
      skip: (req) =>
        process.env.VITEST === "true" ||
        process.env.NODE_ENV === "test" ||
        req.path === "/health",
    })
  );

  app.use("/api", apiRouter);

  // Local/staging vocab media (images + audio). Not auto-published to CDN.
  // Expo Web loads these cross-origin from the API host — helmet's default
  // Cross-Origin-Resource-Policy: same-origin blocks that embedding.
  app.use("/media/vocab", (_req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  });
  // More specific mount first: 910 accepted Grade 2 JPGs from exports/ (LAN QA).
  app.use(
    "/media/vocab/grade2-accepted",
    express.static(GRADE2_ACCEPTED_MEDIA, {
      fallthrough: true,
      maxAge: env.NODE_ENV === "production" ? "1d" : 0,
    })
  );
  app.use(
    "/media/vocab",
    express.static(VOCAB_MEDIA, {
      fallthrough: true,
      maxAge: env.NODE_ENV === "production" ? "1d" : 0,
    })
  );

  // Webhook registered on apiRouter; rawBody attached above for this path.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
