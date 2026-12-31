import {
  addDays,
  getISOWeekKey,
  getMonthKey,
  shiftWeekKey,
  todayStr,
  type AnalyticsOverviewDTO,
  type ModelProgressSummary,
  type UpcomingDeadlineItem
} from "@app/shared";
import { BusinessModel } from "../models/model.schema.js";
import { TaskModel } from "../tasks/task.schema.js";
import { ResultModel } from "../results/result.schema.js";

export async function getAnalyticsOverview(
  planId?: string
): Promise<AnalyticsOverviewDTO> {
  const filter = planId ? { planId } : {};

  const [models, tasks, results] = await Promise.all([
    BusinessModel.find(filter).sort({ order: 1, createdAt: 1 }).lean().exec(),
    TaskModel.find(filter).lean().exec(),
    ResultModel.find(filter).sort({ date: -1, createdAt: -1 }).lean().exec()
  ]);

  const today = todayStr();
  const inThreeDays = addDays(today, 3);
  const thisWeekKey = getISOWeekKey(today);
  const modelNameMap = new Map(models.map((m) => [String(m._id), m.title]));

  const modelSummaries: ModelProgressSummary[] = models.map((m) => {
    const id = String(m._id);
    const mTasks = tasks.filter((t) => String(t.modelId) === id);
    const mResults = results.filter((r) => String(r.modelId) === id);
    const doneTasks = mTasks.filter((t) => t.done).length;

    let progress = 0;
    if (mTasks.length > 0) {
      progress = Math.round((doneTasks / mTasks.length) * 100);
    } else if (m.status === "completed") {
      progress = 100;
    } else if (m.status === "active") {
      progress = 15;
    } else if (m.status === "exploring") {
      progress = 5;
    }

    const nextDeadlineTask = mTasks
      .filter((t) => !t.done && t.deadline)
      .sort((a, b) => a.deadline.localeCompare(b.deadline))[0];

    const latestRaw = mResults[0];
    const latestResult = latestRaw
      ? {
          _id: String(latestRaw._id),
          planId: String(latestRaw.planId),
          modelId: String(latestRaw.modelId),
          date: latestRaw.date,
          metric: latestRaw.metric,
          outcome: latestRaw.outcome,
          createdAt: latestRaw.createdAt.toISOString(),
          updatedAt: latestRaw.updatedAt.toISOString()
        }
      : null;

    return {
      modelId: id,
      title: m.title,
      code: m.code,
      partId: m.partId,
      status: m.status,
      isStarred: Boolean(m.isStarred),
      progress,
      totalTasks: mTasks.length,
      doneTasks,
      resultsCount: mResults.length,
      latestResult,
      nextDeadline: nextDeadlineTask ? nextDeadlineTask.deadline : null
    };
  });

  // Last 8 weeks velocity
  const weekKeys = Array.from({ length: 8 }, (_, i) =>
    shiftWeekKey(thisWeekKey, i - 7)
  );
  const weeklyVelocity = weekKeys.map((wk) => {
    const assigned = tasks.filter(
      (t) => t.weekKey === wk || (t.date && getISOWeekKey(t.date) === wk)
    ).length;
    const completed = tasks.filter(
      (t) =>
        t.done &&
        ((t.completedAt && getISOWeekKey(t.completedAt) === wk) ||
          t.weekKey === wk)
    ).length;
    return { weekKey: wk, assigned, completed };
  });

  // Last 6 months progress
  const now = new Date();
  const monthKeys = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const monthlyProgress = monthKeys.map((mk) => {
    const tasksDone = tasks.filter(
      (t) =>
        t.done && getMonthKey(t.completedAt || t.date || t.deadline) === mk
    ).length;
    const resultsCount = results.filter(
      (r) => getMonthKey(r.date) === mk
    ).length;
    return { monthKey: mk, tasksDone, resultsCount };
  });

  const thisWeekTasksList = tasks.filter(
    (t) =>
      t.weekKey === thisWeekKey ||
      (t.deadline && getISOWeekKey(t.deadline) === thisWeekKey)
  );
  const thisWeekDone = thisWeekTasksList.filter((t) => t.done).length;
  const weeklyCompletionRate =
    thisWeekTasksList.length > 0
      ? Math.round((thisWeekDone / thisWeekTasksList.length) * 100)
      : 0;

  const averageProgress =
    modelSummaries.length > 0
      ? Math.round(
          modelSummaries.reduce((sum, s) => sum + s.progress, 0) /
            modelSummaries.length
        )
      : 0;

  // Smart Dashboard Insights
  const topCandidate = [...modelSummaries]
    .filter((s) => s.progress > 0 || s.resultsCount > 0)
    .sort((a, b) => b.progress + b.resultsCount * 15 - (a.progress + a.resultsCount * 15))[0];

  const topMomentumModel = topCandidate
    ? {
        modelId: topCandidate.modelId,
        title: topCandidate.title,
        progress: topCandidate.progress,
        resultsCount: topCandidate.resultsCount
      }
    : null;

  const stalledModels = modelSummaries
    .filter((s) => {
      const hasOverdue = tasks.some(
        (t) => String(t.modelId) === s.modelId && !t.done && t.deadline && t.deadline < today
      );
      const activeNoDone =
        (s.status === "active" || s.status === "exploring") && s.doneTasks === 0;
      return hasOverdue || activeNoDone;
    })
    .slice(0, 4)
    .map((s) => {
      const overdueCount = tasks.filter(
        (t) => String(t.modelId) === s.modelId && !t.done && t.deadline && t.deadline < today
      ).length;
      return {
        modelId: s.modelId,
        title: s.title,
        reason:
          overdueCount > 0
            ? `${overdueCount} overdue deadline${overdueCount > 1 ? "s" : ""}`
            : s.totalTasks === 0
            ? "Active model with no Kanban tasks yet"
            : "0 tasks completed so far"
      };
    });

  const upcomingDeadlines: UpcomingDeadlineItem[] = tasks
    .filter((t) => !t.done && t.deadline && t.deadline <= inThreeDays)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 6)
    .map((t) => ({
      taskId: String(t._id),
      modelId: String(t.modelId),
      modelTitle: modelNameMap.get(String(t.modelId)) ?? "Business Model",
      title: t.title,
      deadline: t.deadline,
      priority: t.priority,
      isOverdue: t.deadline < today
    }));

  const activeCount = models.filter(
    (m) => m.status === "active" || m.status === "exploring"
  ).length;

  let focusRecommendation =
    "Star 1–2 priority models and move 3–5 concrete tasks into 'This Week' on the Kanban board to build momentum.";
  if (upcomingDeadlines.some((d) => d.isOverdue)) {
    focusRecommendation = `Clear ${upcomingDeadlines.filter((d) => d.isOverdue).length} overdue task(s) first before pulling new work into In Progress.`;
  } else if (activeCount > 3) {
    focusRecommendation = `You have ${activeCount} models active simultaneously — consider focusing daily execution on your top 2–3 starred models this week.`;
  } else if (topMomentumModel) {
    focusRecommendation = `${topMomentumModel.title} is leading at ${topMomentumModel.progress}% — ship its next milestone and log a measurable result.`;
  }

  return {
    kpis: {
      totalModels: models.length,
      starredModels: models.filter((m) => m.isStarred).length,
      activeModels: activeCount,
      completedModels: models.filter((m) => m.status === "completed").length,
      totalTasks: tasks.length,
      doneTasks: tasks.filter((t) => t.done).length,
      overdueTasks: tasks.filter(
        (t) => !t.done && t.deadline && t.deadline < today
      ).length,
      thisWeekKey,
      thisWeekTasks: thisWeekTasksList.length,
      thisWeekDone,
      totalResults: results.length,
      averageProgress
    },
    insights: {
      topMomentumModel,
      stalledModels,
      upcomingDeadlines,
      weeklyCompletionRate,
      focusRecommendation
    },
    weeklyVelocity,
    monthlyProgress,
    modelSummaries
  };
}
