import {
  buildDefaultModelFlow,
  type FlowStepEdge,
  type FlowStepNode,
  type ModelFlowDTO
} from "@app/shared";
import {
  ModelFlowModel,
  WorkflowEdgeModel,
  WorkflowPositionModel,
  type WorkflowEdgeDoc,
  type WorkflowPositionDoc
} from "./workflow.schema.js";
import { BusinessModel } from "../models/model.schema.js";
import { AppError } from "../../shared/http.js";

export async function listPositions(): Promise<WorkflowPositionDoc[]> {
  return WorkflowPositionModel.find().exec();
}

export async function upsertPositions(
  positions: Array<{ modelId: string; x: number; y: number }>
): Promise<void> {
  if (positions.length === 0) return;
  await WorkflowPositionModel.bulkWrite(
    positions.map((p) => ({
      updateOne: {
        filter: { modelId: p.modelId },
        update: { $set: { x: p.x, y: p.y } },
        upsert: true
      }
    }))
  );
}

export async function resetPositions(): Promise<void> {
  await WorkflowPositionModel.deleteMany({});
}

export async function listEdges(planId?: string): Promise<WorkflowEdgeDoc[]> {
  const query = planId ? { planId } : {};
  return WorkflowEdgeModel.find(query).sort({ createdAt: 1 }).exec();
}

export async function createEdge(input: {
  planId?: string;
  fromModelId: string;
  toModelId: string;
  label: string;
}): Promise<WorkflowEdgeDoc> {
  if (input.fromModelId === input.toModelId) {
    throw new AppError(400, "Cannot connect a node to itself");
  }
  const fromDoc = await BusinessModel.findById(input.fromModelId).exec();
  if (!fromDoc) throw new AppError(404, "Source model not found");

  const existing = await WorkflowEdgeModel.findOne({
    fromModelId: input.fromModelId,
    toModelId: input.toModelId
  }).exec();
  if (existing) {
    existing.label = input.label;
    await existing.save();
    return existing;
  }

  return WorkflowEdgeModel.create({
    planId: input.planId ?? fromDoc.planId,
    fromModelId: input.fromModelId,
    toModelId: input.toModelId,
    label: input.label
  });
}

export async function deleteEdge(id: string): Promise<void> {
  const doc = await WorkflowEdgeModel.findByIdAndDelete(id).exec();
  if (!doc) throw new AppError(404, "Flow connection not found");
}

export async function getModelFlow(modelId: string): Promise<ModelFlowDTO> {
  const model = await BusinessModel.findById(modelId).lean().exec();
  if (!model) throw new AppError(404, "Business model not found");

  const saved = await ModelFlowModel.findOne({ modelId }).lean().exec();
  if (saved) {
    return {
      modelId: String(saved.modelId),
      nodes: saved.nodes.map((n) => ({
        id: n.id,
        kind: n.kind,
        label: n.label,
        detail: n.detail,
        x: n.x,
        y: n.y
      })),
      edges: saved.edges.map((e) => ({
        id: e.id,
        from: e.from,
        to: e.to,
        label: e.label
      }))
    };
  }

  return buildDefaultModelFlow({
    _id: String(model._id),
    title: model.title,
    what: model.what,
    which: model.which,
    how: model.how
  });
}

export async function saveModelFlow(
  modelId: string,
  payload: { nodes: FlowStepNode[]; edges: FlowStepEdge[] }
): Promise<ModelFlowDTO> {
  const model = await BusinessModel.findById(modelId).exec();
  if (!model) throw new AppError(404, "Business model not found");

  const updated = await ModelFlowModel.findOneAndUpdate(
    { modelId: model._id },
    { $set: { nodes: payload.nodes, edges: payload.edges } },
    { new: true, upsert: true, runValidators: true }
  )
    .lean()
    .exec();

  return {
    modelId: String(updated.modelId),
    nodes: updated.nodes.map((n) => ({
      id: n.id,
      kind: n.kind,
      label: n.label,
      detail: n.detail,
      x: n.x,
      y: n.y
    })),
    edges: updated.edges.map((e) => ({
      id: e.id,
      from: e.from,
      to: e.to,
      label: e.label
    }))
  };
}

export async function resetModelFlow(modelId: string): Promise<ModelFlowDTO> {
  await ModelFlowModel.deleteOne({ modelId }).exec();
  return getModelFlow(modelId);
}
