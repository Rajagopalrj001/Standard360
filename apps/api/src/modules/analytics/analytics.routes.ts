import { Router } from "express";
import { asyncHandler } from "../../shared/http.js";
import * as analyticsService from "./analytics.service.js";

export const analyticsRouter = Router();

analyticsRouter.get(
  "/overview",
  asyncHandler(async (req, res) => {
    const overview = await analyticsService.getAnalyticsOverview(
      req.query.planId as string | undefined
    );
    res.json({ data: overview });
  })
);
