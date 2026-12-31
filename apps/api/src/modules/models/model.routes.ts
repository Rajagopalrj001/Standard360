import { Router } from "express";
import {
  createModelSchema,
  updateModelSchema,
  type ModelStatus,
  type PartId
} from "@app/shared";
import { asyncHandler, validateBody } from "../../shared/http.js";
import * as modelService from "./model.service.js";

export const modelsRouter = Router();

modelsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const models = await modelService.listModels({
      planId: req.query.planId as string | undefined,
      partId: req.query.partId as PartId | undefined,
      status: req.query.status as ModelStatus | undefined,
      search: req.query.search as string | undefined
    });
    res.json({ data: models });
  })
);

modelsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const model = await modelService.getModelById(String(req.params.id));
    res.json({ data: model });
  })
);

modelsRouter.post(
  "/",
  validateBody(createModelSchema),
  asyncHandler(async (req, res) => {
    const model = await modelService.createModel(req.body);
    res.status(201).json({ data: model });
  })
);

modelsRouter.patch(
  "/:id",
  validateBody(updateModelSchema),
  asyncHandler(async (req, res) => {
    const model = await modelService.updateModel(String(req.params.id), req.body);
    res.json({ data: model });
  })
);

modelsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await modelService.deleteModel(String(req.params.id));
    res.status(204).send();
  })
);
