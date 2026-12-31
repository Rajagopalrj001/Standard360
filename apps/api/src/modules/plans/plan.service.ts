import {
  DOCUMENT_VISION,
  todayStr,
  type PlanStatus,
  type ProjectDomain,
  type ProjectSummaryDTO
} from "@app/shared";
import { PlanModel, type PlanDoc } from "./plan.schema.js";
import { BusinessModel } from "../models/model.schema.js";
import { TaskModel } from "../tasks/task.schema.js";
import { ResultModel } from "../results/result.schema.js";
import { WorkflowEdgeModel } from "../workflow/workflow.schema.js";
import { AppError } from "../../shared/http.js";

const DOMAIN_STARTER_MODELS: Partial<
  Record<
    ProjectDomain,
    Array<{
      code: string;
      title: string;
      what: string;
      which: string;
      how: string;
    }>
  >
> = {
  career: [
    {
      code: "CST-01",
      title: "1. Resume, Portfolio & Positioning",
      what: "Position technical skills and past work clearly for high-impact engineering roles.",
      which: "Target tech companies, startups, and hiring managers.",
      how: "Audit past projects, quantify impact metrics, update resume and portfolio, and publish case studies."
    },
    {
      code: "CST-02",
      title: "2. Interview & System Design Prep",
      what: "Build consistent readiness for coding, architecture, and behavioral interviews.",
      which: "DSA, TypeScript/MERN architecture, system design, and leadership stories.",
      how: "Practice daily problems, review system design patterns weekly, run mock interviews, and log feedback."
    },
    {
      code: "CST-03",
      title: "3. Outreach & Application Pipeline",
      what: "Run a structured weekly outreach and referral pipeline for target roles.",
      which: "Recruiters, engineering managers, LinkedIn network, and direct referrals.",
      how: "Shortlist target companies, request warm referrals, send tailored applications, and follow up weekly."
    }
  ],
  health: [
    {
      code: "CST-01",
      title: "1. Weekly Strength & Cardio Routine",
      what: "Build sustainable physical fitness and daily energy through structured workouts.",
      which: "Strength training, walking/running, mobility, and active recovery.",
      how: "Schedule weekly workout days, track sessions completed, increase intensity gradually, and review monthly consistency."
    },
    {
      code: "CST-02",
      title: "2. Nutrition & Hydration Habits",
      what: "Maintain clean daily nutrition, protein intake, and hydration habits.",
      which: "Meal prep, whole foods, water intake, and mindful eating.",
      how: "Plan weekly meals, track daily hydration, reduce processed snacks, and review weekly energy levels."
    },
    {
      code: "CST-03",
      title: "3. Sleep & Recovery System",
      what: "Protect deep sleep and mental recovery for sustained focus and longevity.",
      which: "Consistent bedtime, screen wind-down, and rest days.",
      how: "Set a fixed sleep schedule, wind down 45 minutes before bed, track sleep hours, and adjust weekly."
    }
  ]
};

export async function ensureDefaultPlan(): Promise<PlanDoc> {
  let plan = await PlanModel.findOne({ slug: "default-software-business-plan" }).exec();
  if (!plan) {
    plan = await PlanModel.create({
      slug: "default-software-business-plan",
      title: "Business — Software Models & Growth",
      domain: "business",
      color: "#2563eb",
      description: DOCUMENT_VISION.subtitle,
      vision: DOCUMENT_VISION.longTermVision,
      targetModelCount: 12,
      status: "active"
    });
    console.log(`[plans] Created default project: ${plan.title}`);
  } else if (!plan.domain || !plan.color) {
    plan.domain = "business";
    plan.color = "#2563eb";
    await plan.save();
  }

  // Backfill any legacy records missing planId
  await Promise.all([
    BusinessModel.updateMany({ planId: { $exists: false } }, { $set: { planId: plan._id } }),
    TaskModel.updateMany({ planId: { $exists: false } }, { $set: { planId: plan._id } }),
    ResultModel.updateMany({ planId: { $exists: false } }, { $set: { planId: plan._id } })
  ]);

  return plan;
}

export async function listPlans(): Promise<PlanDoc[]> {
  return PlanModel.find().sort({ createdAt: 1 }).exec();
}

export async function listProjectsOverview(): Promise<ProjectSummaryDTO[]> {
  const [plans, models, tasks, results] = await Promise.all([
    PlanModel.find().sort({ createdAt: 1 }).lean().exec(),
    BusinessModel.find().lean().exec(),
    TaskModel.find().lean().exec(),
    ResultModel.find().lean().exec()
  ]);

  const today = todayStr();

  return plans.map((p) => {
    const pid = String(p._id);
    const pModels = models.filter((m) => String(m.planId) === pid);
    const pTasks = tasks.filter((t) => String(t.planId) === pid);
    const pResults = results.filter((r) => String(r.planId) === pid);

    const activeModels = pModels.filter(
      (m) => m.status === "active" || m.status === "exploring"
    ).length;

    const doneTasks = pTasks.filter((t) => t.done).length;
    const overdueTasks = pTasks.filter(
      (t) => !t.done && t.deadline && t.deadline < today
    ).length;

    let averageProgress = 0;
    if (pModels.length > 0) {
      const sumPct = pModels.reduce((acc, m) => {
        const mid = String(m._id);
        const mTasks = pTasks.filter((t) => String(t.modelId) === mid);
        if (mTasks.length > 0) {
          return acc + Math.round((mTasks.filter((t) => t.done).length / mTasks.length) * 100);
        }
        if (m.status === "completed") return acc + 100;
        if (m.status === "active") return acc + 15;
        if (m.status === "exploring") return acc + 5;
        return acc;
      }, 0);
      averageProgress = Math.round(sumPct / pModels.length);
    }

    return {
      _id: pid,
      slug: p.slug,
      title: p.title,
      domain: p.domain ?? "personal",
      color: p.color ?? "#2563eb",
      description: p.description,
      vision: p.vision,
      targetModelCount: p.targetModelCount,
      status: p.status,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      totalModels: pModels.length,
      activeModels,
      totalTasks: pTasks.length,
      doneTasks,
      overdueTasks,
      totalResults: pResults.length,
      averageProgress
    };
  });
}

export async function createPlan(input: {
  title: string;
  domain: ProjectDomain;
  color: string;
  description: string;
  vision: string;
  targetModelCount: number;
  seedStarter?: boolean;
}): Promise<PlanDoc> {
  const slug = `project-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const plan = await PlanModel.create({
    slug,
    title: input.title,
    domain: input.domain,
    color: input.color,
    description: input.description,
    vision: input.vision,
    targetModelCount: input.targetModelCount,
    status: "active"
  });

  if (input.seedStarter) {
    const starters = DOMAIN_STARTER_MODELS[input.domain];
    if (starters && starters.length > 0) {
      await BusinessModel.insertMany(
        starters.map((s, idx) => ({
          planId: plan._id,
          slug: `${slug}-starter-${idx + 1}`,
          partId: "custom",
          code: s.code,
          title: s.title,
          status: idx === 0 ? "active" : "not-started",
          isStarred: true,
          what: s.what,
          which: s.which,
          how: s.how,
          goalNote: "",
          order: 5001 + idx
        }))
      );
    }
  }

  return plan;
}

export async function updatePlan(
  id: string,
  patch: Partial<{
    title: string;
    domain: ProjectDomain;
    color: string;
    description: string;
    vision: string;
    targetModelCount: number;
    status: PlanStatus;
  }>
): Promise<PlanDoc> {
  const doc = await PlanModel.findByIdAndUpdate(id, patch, {
    new: true,
    runValidators: true
  }).exec();
  if (!doc) throw new AppError(404, "Project not found");
  return doc;
}

export async function deletePlan(id: string): Promise<void> {
  const count = await PlanModel.countDocuments();
  if (count <= 1) {
    throw new AppError(400, "Cannot delete the last remaining project");
  }
  const doc = await PlanModel.findByIdAndDelete(id).exec();
  if (!doc) throw new AppError(404, "Project not found");

  await Promise.all([
    BusinessModel.deleteMany({ planId: doc._id }),
    TaskModel.deleteMany({ planId: doc._id }),
    ResultModel.deleteMany({ planId: doc._id }),
    WorkflowEdgeModel.deleteMany({ planId: doc._id })
  ]);
}
