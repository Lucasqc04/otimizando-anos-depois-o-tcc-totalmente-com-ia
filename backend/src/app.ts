import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./lib/errors.js";
import { AVATAR_DIR } from "./lib/upload.js";
import authRoutes from "./routes/auth.js";
import projectRoutes from "./routes/projects.js";
import userRoutes from "./routes/users.js";
import commentRoutes from "./routes/comments.js";
import notificationRoutes from "./routes/notifications.js";
import miscRoutes from "./routes/misc.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || env.webOrigins.includes(origin) || env.webOrigins.includes("*")),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "200kb" }));
  app.use(cookieParser());
  app.use(
    "/api",
    rateLimit({ windowMs: 60_000, limit: env.isProduction ? 300 : 5000, standardHeaders: "draft-8", legacyHeaders: false }),
  );

  // Só avatares são públicos. Anexos de desafios passam pela rota autenticada.
  app.use("/uploads/avatars", express.static(path.resolve(AVATAR_DIR), { maxAge: "7d", fallthrough: false }));

  app.get("/", (_req, res) => res.json({ name: "HastyDEV API", docs: "/api/health" }));
  app.use("/api/auth", authRoutes);
  app.use("/api/projects", projectRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/comments", commentRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api", miscRoutes);

  app.use((_req, _res, next) => next(notFound("Rota não encontrada.")));
  app.use(errorHandler);
  return app;
}
