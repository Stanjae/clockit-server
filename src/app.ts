import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { apiRouter } from "./routes/index.js";
import { errorHandler } from "./middleware/error-handler.js";
import { pool } from "./db/index.js";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: env.WEB_ORIGIN,
    credentials: true,
  }),
);
app.use(cookieParser());

// Mount Better Auth's framework handler at its documented path BEFORE
// express.json() if required by the integration docs for the pinned version.
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json({ limit: "1mb" }));
app.get("/health/live", (_req, res) => res.status(200).json({ status: "ok" }));

app.get("/health/ready", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.status(200).json({ status: "ok" });
  } catch {
    console.error("Readiness database check failed");
    res.status(503).json({ status: "unavailable" });
  }
});
app.use("/api/v1", apiRouter);

// ── 404 handler ──────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});
app.use(errorHandler);
