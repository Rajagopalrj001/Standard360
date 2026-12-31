import { Router } from "express";
import { createResultSchema } from "@app/shared";
import { asyncHandler, validateBody } from "../../shared/http.js";
import * as resultService from "./result.service.js";

export const resultsRouter = Router();

resultsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const results = await resultService.listResults({
      planId: req.query.planId as string | undefined,
      modelId: req.query.modelId as string | undefined
    });
    res.json({ data: results });
  })
);

resultsRouter.post(
  "/",
  validateBody(createResultSchema),
  asyncHandler(async (req, res) => {
    const result = await resultService.createResult(req.body);
    res.status(201).json({ data: result });
  })
);

resultsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await resultService.deleteResult(String(req.params.id));
    res.status(204).send();
  })
);
