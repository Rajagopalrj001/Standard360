import {
  CATEGORY_ORDER,
  CATEGORY_PREFIX,
  SEED_MODELS,
  type ModelStatus,
  type PartId
} from "@app/shared";
import { BusinessModel, type BusinessModelDoc } from "./model.schema.js";
import { TaskModel } from "../tasks/task.schema.js";
import { ResultModel } from "../results/result.schema.js";
import { WorkflowEdgeModel, WorkflowPositionModel } from "../workflow/workflow.schema.js";
import { ensureDefaultPlan } from "../plans/plan.service.js";
import { AppError } from "../../shared/http.js";

export async function seedDefaultModelsIfEmpty(): Promise<number> {
  const defaultPlan = await ensureDefaultPlan();
  const count = await BusinessModel.countDocuments();
  if (count > 0) {
    // Normalize per-category sequential numbering for existing seeded models (SVC-01..04, PRD-01..08, ECO-01..02, FND-01..06)
    await BusinessModel.bulkWrite(
      SEED_MODELS.map((m) => ({
        updateOne: {
          filter: { slug: m.slug },
          update: {
            $set: {
              code: m.code,
              title: m.title,
              order: m.order
            }
          }
        }
      }))
    );
    return 0;
  }

  // Star the first 12 core business models by default (Parts 1 + 2 = 12 models!)
  await BusinessModel.insertMany(
    SEED_MODELS.map((m) => ({
      ...m,
      planId: defaultPlan._id,
      isStarred: m.partId === "part-1" || m.partId === "part-2"
    }))
  );
  console.log(`[models] Seeded ${SEED_MODELS.length} verbatim business models.`);
  return SEED_MODELS.length;
}

export async function listModels(filters: {
  planId?: string;
  partId?: PartId;
  status?: ModelStatus;
  search?: string;
}): Promise<BusinessModelDoc[]> {
  const query: Record<string, unknown> = {};
  if (filters.planId) query.planId = filters.planId;
  if (filters.partId) query.partId = filters.partId;
  if (filters.status) query.status = filters.status;
  if (filters.search?.trim()) {
    const regex = new RegExp(
      filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );
    query.$or = [
      { title: regex },
      { code: regex },
      { what: regex },
      { which: regex },
      { how: regex }
    ];
  }
  return BusinessModel.find(query).sort({ order: 1, createdAt: 1 }).exec();
}

export async function getModelById(id: string): Promise<BusinessModelDoc> {
  const doc = await BusinessModel.findById(id).exec();
  if (!doc) throw new AppError(404, "Business model not found");
  return doc;
}

export async function createModel(input: {
  planId?: string;
  partId: PartId;
  code: string;
  title: string;
  status: ModelStatus;
  isStarred: boolean;
  what: string;
  which: string;
  how: string;
  goalNote: string;
}): Promise<BusinessModelDoc> {
  let resolvedPlanId = input.planId;
  if (!resolvedPlanId) {
    const def = await ensureDefaultPlan();
    resolvedPlanId = String(def._id);
  }

  // Keep sequential continuation strictly within the selected category
  const countInCategory = await BusinessModel.countDocuments({
    planId: resolvedPlanId,
    partId: input.partId
  });
  const nextIndex = countInCategory + 1;
  const prefix = CATEGORY_PREFIX[input.partId] ?? "CST";
  const autoCode = `${prefix}-${String(nextIndex).padStart(2, "0")}`;
  const order = (CATEGORY_ORDER[input.partId] ?? 5) * 1000 + nextIndex;
  const slug = `${input.partId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  return BusinessModel.create({
    ...input,
    planId: resolvedPlanId,
    code: input.code?.trim() ? input.code.trim() : autoCode,
    slug,
    order
  });
}

export async function updateModel(
  id: string,
  patch: Partial<{
    planId: string;
    partId: PartId;
    code: string;
    title: string;
    status: ModelStatus;
    isStarred: boolean;
    what: string;
    which: string;
    how: string;
    goalNote: string;
  }>
): Promise<BusinessModelDoc> {
  const doc = await BusinessModel.findByIdAndUpdate(id, patch, {
    new: true,
    runValidators: true
  }).exec();
  if (!doc) throw new AppError(404, "Business model not found");
  return doc;
}

export async function deleteModel(id: string): Promise<void> {
  const doc = await BusinessModel.findByIdAndDelete(id).exec();
  if (!doc) throw new AppError(404, "Business model not found");
  await Promise.all([
    TaskModel.deleteMany({ modelId: doc._id }),
    ResultModel.deleteMany({ modelId: doc._id }),
    WorkflowPositionModel.deleteMany({ modelId: doc._id }),
    WorkflowEdgeModel.deleteMany({
      $or: [{ fromModelId: doc._id }, { toModelId: doc._id }]
    })
  ]);
}
