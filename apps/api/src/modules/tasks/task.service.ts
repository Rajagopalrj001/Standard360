import {
  addDays,
  getISOWeekKey,
  getWeekStartDate,
  todayStr,
  type SubtaskItem,
  type TaskCadence,
  type TaskPriority,
  type TaskStage
} from "@app/shared";
import { TaskModel, type TaskDoc } from "./task.schema.js";
import { BusinessModel } from "../models/model.schema.js";
import { AppError } from "../../shared/http.js";

export async function listTasks(filters: {
  planId?: string;
  modelId?: string;
  weekKey?: string;
  date?: string;
  stage?: TaskStage;
}): Promise<TaskDoc[]> {
  const query: Record<string, unknown> = {};
  if (filters.planId) query.planId = filters.planId;
  if (filters.modelId) query.modelId = filters.modelId;
  if (filters.stage) query.stage = filters.stage;

  if (filters.weekKey) {
    const mon = getWeekStartDate(filters.weekKey);
    const sun = addDays(mon, 6);
    query.$or = [
      { weekKey: filters.weekKey },
      { date: { $gte: mon, $lte: sun } },
      { deadline: { $gte: mon, $lte: sun } }
    ];
  } else if (filters.date) {
    query.$or = [{ date: filters.date }, { deadline: filters.date }];
  }

  return TaskModel.find(query)
    .sort({ order: 1, done: 1, deadline: 1, date: 1, createdAt: -1 })
    .exec();
}

export async function createTask(input: {
  modelId: string;
  flowNodeId?: string;
  flowNodeTitle?: string;
  title: string;
  phase?: string;
  stage: TaskStage;
  cadence: TaskCadence;
  date: string;
  startTime?: string;
  endTime?: string;
  deadline: string;
  priority: TaskPriority;
  subtasks?: SubtaskItem[];
}): Promise<TaskDoc> {
  const parent = await BusinessModel.findById(input.modelId).exec();
  if (!parent) throw new AppError(404, "Parent business model not found");

  const weekKey = getISOWeekKey(input.date);
  const isDone = input.stage === "done";
  const countInStage = await TaskModel.countDocuments({
    planId: parent.planId,
    stage: input.stage
  });

  const task = await TaskModel.create({
    planId: parent.planId,
    modelId: parent._id,
    flowNodeId: input.flowNodeId || "",
    flowNodeTitle: input.flowNodeTitle || "",
    title: input.title,
    phase: input.phase || "Phase 1: Planning",
    stage: input.stage,
    cadence: input.cadence,
    weekKey,
    date: input.date,
    startTime: input.startTime || "09:00",
    endTime: input.endTime || "10:00",
    deadline: input.deadline,
    priority: input.priority,
    order: countInStage,
    done: isDone,
    completedAt: isDone ? todayStr() : null,
    subtasks: input.subtasks ?? []
  });

  if (parent.status === "not-started") {
    parent.status = "active";
    await parent.save();
  }

  return task;
}

export async function updateTask(
  id: string,
  patch: Partial<{
    flowNodeId: string;
    flowNodeTitle: string;
    title: string;
    phase: string;
    stage: TaskStage;
    cadence: TaskCadence;
    date: string;
    startTime: string;
    endTime: string;
    deadline: string;
    priority: TaskPriority;
    order: number;
    done: boolean;
    subtasks: SubtaskItem[];
  }>
): Promise<TaskDoc> {
  const task = await TaskModel.findById(id).exec();
  if (!task) throw new AppError(404, "Task not found");

  if (patch.flowNodeId !== undefined) task.flowNodeId = patch.flowNodeId;
  if (patch.flowNodeTitle !== undefined) task.flowNodeTitle = patch.flowNodeTitle;
  if (patch.title !== undefined) task.title = patch.title;
  if (patch.phase !== undefined) task.phase = patch.phase;
  if (patch.cadence !== undefined) task.cadence = patch.cadence;
  if (patch.date !== undefined) {
    task.date = patch.date;
    task.weekKey = getISOWeekKey(patch.date);
  }
  if (patch.startTime !== undefined) task.startTime = patch.startTime;
  if (patch.endTime !== undefined) task.endTime = patch.endTime;
  if (patch.deadline !== undefined) task.deadline = patch.deadline;
  if (patch.priority !== undefined) task.priority = patch.priority;
  if (patch.order !== undefined) task.order = patch.order;
  if (patch.subtasks !== undefined) task.subtasks = patch.subtasks;

  // Keep Kanban stage and done boolean tightly synchronized
  if (patch.stage !== undefined) {
    task.stage = patch.stage;
    task.done = patch.stage === "done";
    task.completedAt = task.done ? todayStr() : null;
  } else if (patch.done !== undefined) {
    task.done = patch.done;
    task.completedAt = patch.done ? todayStr() : null;
    if (patch.done) {
      task.stage = "done";
    } else if (task.stage === "done") {
      task.stage = "in-progress";
    }
  }

  await task.save();
  return task;
}

export async function deleteTask(id: string): Promise<void> {
  const doc = await TaskModel.findByIdAndDelete(id).exec();
  if (!doc) throw new AppError(404, "Task not found");
}
