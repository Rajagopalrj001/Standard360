import { Router } from "express";
import { createDocSchema, updateDocSchema } from "@app/shared";
import { asyncHandler, AppError } from "../../shared/http.js";
import {
  createModelDoc,
  deleteModelDoc,
  listModelDocs,
  updateModelDoc
} from "./doc.service.js";

export const docsRouter = Router();

docsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const modelId =
      typeof req.query.modelId === "string" ? req.query.modelId : "";
    if (!modelId) {
      throw new AppError(400, "modelId query parameter is required");
    }
    const docs = await listModelDocs(modelId);
    res.json({ data: docs });
  })
);

docsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const parsed = createDocSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.issues[0]?.message ?? "Invalid payload");
    }
    const doc = await createModelDoc(parsed.data);
    res.status(201).json({ data: doc });
  })
);

docsRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const parsed = updateDocSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.issues[0]?.message ?? "Invalid payload");
    }
    const doc = await updateModelDoc(String(req.params.id), parsed.data);
    res.json({ data: doc });
  })
);

docsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await deleteModelDoc(String(req.params.id));
    res.status(204).send();
  })
);
