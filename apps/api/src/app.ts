import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { errorHandler } from "./shared/http.js";
import { plansRouter } from "./modules/plans/plan.routes.js";
import { modelsRouter } from "./modules/models/model.routes.js";
import { tasksRouter } from "./modules/tasks/task.routes.js";
import { resultsRouter } from "./modules/results/result.routes.js";
import { analyticsRouter } from "./modules/analytics/analytics.routes.js";
import { workflowRouter } from "./modules/workflow/workflow.routes.js";
import { docsRouter } from "./modules/docs/doc.routes.js";

export function createApp() {
  const app = express();

  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "standard360-api" });
  });

  // Modular Monolith Domain Routers
  app.use("/api/plans", plansRouter);
  app.use("/api/models", modelsRouter);
  app.use("/api/tasks", tasksRouter);
  app.use("/api/results", resultsRouter);
  app.use("/api/analytics", analyticsRouter);
  app.use("/api/workflow", workflowRouter);
  app.use("/api/docs", docsRouter);

  app.use(errorHandler);
  return app;
}
