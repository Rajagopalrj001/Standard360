export type PartId = "part-1" | "part-2" | "part-3" | "part-4" | "custom";

export type PlanStatus = "active" | "archived";
export type ProjectDomain =
  | "business"
  | "career"
  | "health"
  | "learning"
  | "finance"
  | "personal";

export type ModelStatus =
  | "not-started"
  | "exploring"
  | "active"
  | "completed"
  | "paused";

export type TaskCadence = "weekly" | "daily";
export type TaskPriority = "high" | "medium" | "low";
export type TaskStage =
  | "backlog"
  | "this-week"
  | "in-progress"
  | "review"
  | "done";

export interface PartMeta {
  id: PartId;
  label: string;
  short: string;
  color: string;
  intro?: string;
}

export interface PlanDTO {
  _id: string;
  slug: string;
  title: string;
  domain: ProjectDomain;
  color: string;
  description: string;
  vision: string;
  targetModelCount: number;
  status: PlanStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummaryDTO extends PlanDTO {
  totalModels: number;
  activeModels: number;
  totalTasks: number;
  doneTasks: number;
  overdueTasks: number;
  totalResults: number;
  averageProgress: number;
}

export interface BusinessModelDTO {
  _id: string;
  planId: string;
  slug: string;
  partId: PartId;
  code: string;
  title: string;
  status: ModelStatus;
  isStarred: boolean;
  what: string;
  which: string;
  how: string;
  goalNote: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskDTO {
  _id: string;
  planId: string;
  modelId: string;
  flowNodeId?: string;
  flowNodeTitle?: string;
  title: string;
  phase: string;
  stage: TaskStage;
  cadence: TaskCadence;
  weekKey: string;
  date: string;
  startTime?: string;
  endTime?: string;
  deadline: string;
  priority: TaskPriority;
  order: number;
  done: boolean;
  completedAt: string | null;
  subtasks: SubtaskItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ResultLogDTO {
  _id: string;
  planId: string;
  modelId: string;
  date: string;
  metric: string;
  outcome: string;
  createdAt: string;
  updatedAt: string;
}

export interface ModelDocDTO {
  _id: string;
  planId: string;
  modelId: string;
  folder: string;
  title: string;
  content: string;
  isFolder: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowNodePosition {
  modelId: string;
  x: number;
  y: number;
}

export interface WorkflowEdgeDTO {
  _id: string;
  planId: string;
  fromModelId: string;
  toModelId: string;
  label: string;
}

export type FlowStepKind = "target" | "step" | "outcome" | "custom";

export interface FlowStepNode {
  id: string;
  kind: FlowStepKind;
  label: string;
  detail: string;
  x: number;
  y: number;
}

export interface FlowStepEdge {
  id: string;
  from: string;
  to: string;
  label: string;
}

export interface ModelFlowDTO {
  modelId: string;
  nodes: FlowStepNode[];
  edges: FlowStepEdge[];
}

export interface WeeklyVelocityPoint {
  weekKey: string;
  assigned: number;
  completed: number;
}

export interface MonthlyProgressPoint {
  monthKey: string;
  tasksDone: number;
  resultsCount: number;
}

export interface ModelProgressSummary {
  modelId: string;
  title: string;
  code: string;
  partId: PartId;
  status: ModelStatus;
  isStarred: boolean;
  progress: number;
  totalTasks: number;
  doneTasks: number;
  resultsCount: number;
  latestResult: ResultLogDTO | null;
  nextDeadline: string | null;
}

export interface UpcomingDeadlineItem {
  taskId: string;
  modelId: string;
  modelTitle: string;
  title: string;
  deadline: string;
  priority: TaskPriority;
  isOverdue: boolean;
}

export interface DashboardInsightsDTO {
  topMomentumModel: {
    modelId: string;
    title: string;
    progress: number;
    resultsCount: number;
  } | null;
  stalledModels: Array<{
    modelId: string;
    title: string;
    reason: string;
  }>;
  upcomingDeadlines: UpcomingDeadlineItem[];
  weeklyCompletionRate: number;
  focusRecommendation: string;
}

export interface AnalyticsOverviewDTO {
  kpis: {
    totalModels: number;
    starredModels: number;
    activeModels: number;
    completedModels: number;
    totalTasks: number;
    doneTasks: number;
    overdueTasks: number;
    thisWeekKey: string;
    thisWeekTasks: number;
    thisWeekDone: number;
    totalResults: number;
    averageProgress: number;
  };
  insights: DashboardInsightsDTO;
  weeklyVelocity: WeeklyVelocityPoint[];
  monthlyProgress: MonthlyProgressPoint[];
  modelSummaries: ModelProgressSummary[];
}
