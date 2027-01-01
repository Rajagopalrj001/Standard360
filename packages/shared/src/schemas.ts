import { z } from "zod";

export const partIdSchema = z.enum([
  "part-1",
  "part-2",
  "part-3",
  "part-4",
  "custom"
]);

export const planStatusSchema = z.enum(["active", "archived"]);
export const projectDomainSchema = z.enum([
  "business",
  "career",
  "health",
  "learning",
  "finance",
  "personal"
]);

export const modelStatusSchema = z.enum([
  "not-started",
  "exploring",
  "active",
  "completed",
  "paused"
]);

export const taskCadenceSchema = z.enum(["weekly", "daily"]);
export const taskPrioritySchema = z.enum(["high", "medium", "low"]);
export const taskStageSchema = z.enum([
  "backlog",
  "this-week",
  "in-progress",
  "review",
  "done"
]);

export const createPlanSchema = z.object({
  title: z.string().trim().min(1, "Project title is required").max(160),
  domain: projectDomainSchema.default("personal"),
  color: z.string().trim().default("#2563eb"),
  description: z.string().trim().default(""),
  vision: z.string().trim().default(""),
  targetModelCount: z.number().int().min(1).max(100).default(12),
  seedStarter: z.boolean().default(false)
});

export const updatePlanSchema = createPlanSchema
  .omit({ seedStarter: true })
  .partial()
  .extend({
    status: planStatusSchema.optional()
  });

export const createModelSchema = z.object({
  planId: z.string().trim().min(1).optional(),
  partId: partIdSchema.default("custom"),
  code: z.string().trim().min(1).max(24).default("MOD"),
  title: z.string().trim().min(1, "Model title is required").max(160),
  status: modelStatusSchema.default("not-started"),
  isStarred: z.boolean().default(false),
  what: z.string().trim().min(1, "What description is required"),
  which: z.string().trim().default(""),
  how: z.string().trim().default(""),
  goalNote: z.string().trim().default("")
});

export const updateModelSchema = createModelSchema.partial();

export const subtaskItemSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1).max(200),
  done: z.boolean().default(false)
});

export const createTaskSchema = z.object({
  modelId: z.string().trim().min(1, "Model ID is required"),
  flowNodeId: z.string().trim().max(120).optional(),
  flowNodeTitle: z.string().trim().max(200).optional(),
  title: z.string().trim().min(1, "Task title is required").max(240),
  phase: z.string().trim().max(120).default("Phase 1: Planning"),
  stage: taskStageSchema.default("backlog"),
  cadence: taskCadenceSchema.default("weekly"),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  startTime: z.string().trim().max(10).default("09:00"),
  endTime: z.string().trim().max(10).default("10:00"),
  deadline: z
    .string()
    .trim()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Deadline must be YYYY-MM-DD or empty")
    .default(""),
  priority: taskPrioritySchema.default("medium"),
  subtasks: z.array(subtaskItemSchema).default([])
});

export const updateTaskSchema = z.object({
  flowNodeId: z.string().trim().max(120).optional(),
  flowNodeTitle: z.string().trim().max(200).optional(),
  title: z.string().trim().min(1).max(240).optional(),
  phase: z.string().trim().max(120).optional(),
  stage: taskStageSchema.optional(),
  cadence: taskCadenceSchema.optional(),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  startTime: z.string().trim().max(10).optional(),
  endTime: z.string().trim().max(10).optional(),
  deadline: z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/).optional(),
  priority: taskPrioritySchema.optional(),
  order: z.number().int().min(0).optional(),
  done: z.boolean().optional(),
  subtasks: z.array(subtaskItemSchema).optional()
});

export const createResultSchema = z.object({
  modelId: z.string().trim().min(1, "Model ID is required"),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  metric: z.string().trim().min(1, "Metric / result title is required").max(160),
  outcome: z.string().trim().min(1, "Outcome description is required").max(2000)
});

export const createDocSchema = z.object({
  modelId: z.string().trim().min(1, "Model ID is required"),
  folder: z.string().trim().max(120).default("General"),
  title: z.string().trim().min(1, "Document title is required").max(200),
  content: z.string().default(""),
  isFolder: z.boolean().default(false)
});

export const updateDocSchema = z.object({
  folder: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().optional()
});

export const updateWorkflowPositionsSchema = z.object({
  positions: z.array(
    z.object({
      modelId: z.string().trim().min(1),
      x: z.number(),
      y: z.number()
    })
  )
});

export const createWorkflowEdgeSchema = z.object({
  planId: z.string().trim().min(1).optional(),
  fromModelId: z.string().trim().min(1),
  toModelId: z.string().trim().min(1),
  label: z.string().trim().max(80).default("")
});

export const flowStepKindSchema = z.enum(["target", "step", "outcome", "custom"]);

export const saveModelFlowSchema = z.object({
  nodes: z.array(
    z.object({
      id: z.string().trim().min(1),
      kind: flowStepKindSchema.default("step"),
      label: z.string().trim().min(1).max(200),
      detail: z.string().trim().max(1000).default(""),
      x: z.number(),
      y: z.number()
    })
  ),
  edges: z.array(
    z.object({
      id: z.string().trim().min(1),
      from: z.string().trim().min(1),
      to: z.string().trim().min(1),
      label: z.string().trim().max(80).default("")
    })
  )
});
