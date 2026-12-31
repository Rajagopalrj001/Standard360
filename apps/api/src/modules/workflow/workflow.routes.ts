import { Router } from "express";
import {
  createWorkflowEdgeSchema,
  saveModelFlowSchema,
  updateWorkflowPositionsSchema
} from "@app/shared";
import { asyncHandler, validateBody } from "../../shared/http.js";
import * as workflowService from "./workflow.service.js";

export const workflowRouter = Router();

workflowRouter.get(
  "/positions",
  asyncHandler(async (_req, res) => {
    const positions = await workflowService.listPositions();
    res.json({
      data: positions.map((p) => ({
        modelId: String(p.modelId),
        x: p.x,
        y: p.y
      }))
    });
  })
);

workflowRouter.put(
  "/positions",
  validateBody(updateWorkflowPositionsSchema),
  asyncHandler(async (req, res) => {
    await workflowService.upsertPositions(req.body.positions);
    res.json({ ok: true });
  })
);

workflowRouter.delete(
  "/positions",
  asyncHandler(async (_req, res) => {
    await workflowService.resetPositions();
    res.status(204).send();
  })
);

workflowRouter.get(
  "/edges",
  asyncHandler(async (req, res) => {
    const edges = await workflowService.listEdges(
      req.query.planId as string | undefined
    );
    res.json({
      data: edges.map((e) => ({
        _id: String(e._id),
        planId: String(e.planId),
        fromModelId: String(e.fromModelId),
        toModelId: String(e.toModelId),
        label: e.label
      }))
    });
  })
);

workflowRouter.post(
  "/edges",
  validateBody(createWorkflowEdgeSchema),
  asyncHandler(async (req, res) => {
    const edge = await workflowService.createEdge(req.body);
    res.status(201).json({
      data: {
        _id: String(edge._id),
        planId: String(edge.planId),
        fromModelId: String(edge.fromModelId),
        toModelId: String(edge.toModelId),
        label: edge.label
      }
    });
  })
);

workflowRouter.delete(
  "/edges/:id",
  asyncHandler(async (req, res) => {
    await workflowService.deleteEdge(String(req.params.id));
    res.status(204).send();
  })
);

// Per-model dedicated custom flow diagrams
workflowRouter.get(
  "/model/:modelId",
  asyncHandler(async (req, res) => {
    const flow = await workflowService.getModelFlow(String(req.params.modelId));
    res.json({ data: flow });
  })
);

workflowRouter.put(
  "/model/:modelId",
  validateBody(saveModelFlowSchema),
  asyncHandler(async (req, res) => {
    const flow = await workflowService.saveModelFlow(
      String(req.params.modelId),
      req.body
    );
    res.json({ data: flow });
  })
);

workflowRouter.delete(
  "/model/:modelId",
  asyncHandler(async (req, res) => {
    const flow = await workflowService.resetModelFlow(String(req.params.modelId));
    res.json({ data: flow });
  })
);
