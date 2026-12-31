import { ResultModel, type ResultDoc } from "./result.schema.js";
import { BusinessModel } from "../models/model.schema.js";
import { AppError } from "../../shared/http.js";

export async function listResults(filters: {
  planId?: string;
  modelId?: string;
}): Promise<ResultDoc[]> {
  const query: Record<string, unknown> = {};
  if (filters.planId) query.planId = filters.planId;
  if (filters.modelId) query.modelId = filters.modelId;
  return ResultModel.find(query).sort({ date: -1, createdAt: -1 }).exec();
}

export async function createResult(input: {
  modelId: string;
  date: string;
  metric: string;
  outcome: string;
}): Promise<ResultDoc> {
  const parent = await BusinessModel.findById(input.modelId).exec();
  if (!parent) throw new AppError(404, "Parent business model not found");

  return ResultModel.create({
    planId: parent.planId,
    modelId: parent._id,
    date: input.date,
    metric: input.metric,
    outcome: input.outcome
  });
}

export async function deleteResult(id: string): Promise<void> {
  const doc = await ResultModel.findByIdAndDelete(id).exec();
  if (!doc) throw new AppError(404, "Result entry not found");
}
