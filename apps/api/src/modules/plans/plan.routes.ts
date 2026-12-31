import { Router } from "express";
import { createPlanSchema, updatePlanSchema } from "@app/shared";
import { asyncHandler, validateBody } from "../../shared/http.js";
import * as planService from "./plan.service.js";

export const plansRouter = Router();

plansRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const plans = await planService.listPlans();
    res.json({ data: plans });
  })
);

plansRouter.get(
  "/overview",
  asyncHandler(async (_req, res) => {
    const projects = await planService.listProjectsOverview();
    res.json({ data: projects });
  })
);

plansRouter.post(
  "/",
  validateBody(createPlanSchema),
  asyncHandler(async (req, res) => {
    const plan = await planService.createPlan(req.body);
    res.status(201).json({ data: plan });
  })
);

plansRouter.patch(
  "/:id",
  validateBody(updatePlanSchema),
  asyncHandler(async (req, res) => {
    const plan = await planService.updatePlan(String(req.params.id), req.body);
    res.json({ data: plan });
  })
);

plansRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await planService.deletePlan(String(req.params.id));
    res.status(204).send();
  })
);
