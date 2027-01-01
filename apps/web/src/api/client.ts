import type {
  AnalyticsOverviewDTO,
  BusinessModelDTO,
  FlowStepEdge,
  FlowStepNode,
  ModelDocDTO,
  ModelFlowDTO,
  ModelStatus,
  PartId,
  PlanDTO,
  ProjectDomain,
  ProjectSummaryDTO,
  ResultLogDTO,
  SubtaskItem,
  TaskCadence,
  TaskDTO,
  TaskPriority,
  TaskStage,
  WorkflowEdgeDTO,
  WorkflowNodePosition
} from "@app/shared";

const BASE = import.meta.env.VITE_API_URL || "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  if (res.status === 204) return undefined as T;
  const json = await res.json();
  return json.data as T;
}

export const api = {
  // Plans / Projects
  listPlans: () => request<PlanDTO[]>("/plans"),
  listProjectsOverview: () => request<ProjectSummaryDTO[]>("/plans/overview"),
  createPlan: (payload: {
    title: string;
    domain: ProjectDomain;
    color: string;
    description: string;
    vision: string;
    targetModelCount: number;
    seedStarter?: boolean;
  }) =>
    request<PlanDTO>("/plans", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  deletePlan: (id: string) =>
    request<void>(`/plans/${id}`, { method: "DELETE" }),

  // Models
  listModels: (planId?: string) =>
    request<BusinessModelDTO[]>(planId ? `/models?planId=${planId}` : "/models"),
  createModel: (payload: {
    planId?: string;
    partId: PartId;
    code: string;
    title: string;
    status: ModelStatus;
    isStarred?: boolean;
    what: string;
    which: string;
    how: string;
    goalNote: string;
  }) =>
    request<BusinessModelDTO>("/models", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  updateModel: (
    id: string,
    patch: Partial<{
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
  ) =>
    request<BusinessModelDTO>(`/models/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    }),
  deleteModel: (id: string) =>
    request<void>(`/models/${id}`, { method: "DELETE" }),

  // Tasks
  listTasks: (params?: {
    planId?: string;
    modelId?: string;
    weekKey?: string;
    date?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.planId) qs.set("planId", params.planId);
    if (params?.modelId) qs.set("modelId", params.modelId);
    if (params?.weekKey) qs.set("weekKey", params.weekKey);
    if (params?.date) qs.set("date", params.date);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<TaskDTO[]>(`/tasks${suffix}`);
  },
  createTask: (payload: {
    modelId: string;
    flowNodeId?: string;
    flowNodeTitle?: string;
    title: string;
    phase?: string;
    stage?: TaskStage;
    cadence: TaskCadence;
    date: string;
    startTime?: string;
    endTime?: string;
    deadline: string;
    priority: TaskPriority;
    subtasks?: SubtaskItem[];
  }) =>
    request<TaskDTO>("/tasks", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  updateTask: (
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
  ) =>
    request<TaskDTO>(`/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    }),
  deleteTask: (id: string) =>
    request<void>(`/tasks/${id}`, { method: "DELETE" }),

  // Results
  listResults: (params?: { planId?: string; modelId?: string }) => {
    const qs = new URLSearchParams();
    if (params?.planId) qs.set("planId", params.planId);
    if (params?.modelId) qs.set("modelId", params.modelId);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<ResultLogDTO[]>(`/results${suffix}`);
  },
  createResult: (payload: {
    modelId: string;
    date: string;
    metric: string;
    outcome: string;
  }) =>
    request<ResultLogDTO>("/results", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  deleteResult: (id: string) =>
    request<void>(`/results/${id}`, { method: "DELETE" }),

  // Analytics & Insights
  getAnalyticsOverview: (planId?: string) =>
    request<AnalyticsOverviewDTO>(
      planId ? `/analytics/overview?planId=${planId}` : "/analytics/overview"
    ),

  // Workflow Positions & Custom Edges
  getWorkflowPositions: () => request<WorkflowNodePosition[]>("/workflow/positions"),
  saveWorkflowPositions: (positions: WorkflowNodePosition[]) =>
    request<{ ok: boolean }>("/workflow/positions", {
      method: "PUT",
      body: JSON.stringify({ positions })
    }),
  resetWorkflowPositions: () =>
    request<void>("/workflow/positions", { method: "DELETE" }),
  listWorkflowEdges: (planId?: string) =>
    request<WorkflowEdgeDTO[]>(
      planId ? `/workflow/edges?planId=${planId}` : "/workflow/edges"
    ),
  createWorkflowEdge: (payload: {
    planId?: string;
    fromModelId: string;
    toModelId: string;
    label?: string;
  }) =>
    request<WorkflowEdgeDTO>("/workflow/edges", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  deleteWorkflowEdge: (id: string) =>
    request<void>(`/workflow/edges/${id}`, { method: "DELETE" }),

  // Per-Model Notes & Docs
  listDocs: (modelId: string) =>
    request<ModelDocDTO[]>(`/docs?modelId=${modelId}`),
  createDoc: (payload: {
    modelId: string;
    folder?: string;
    title: string;
    content?: string;
    isFolder?: boolean;
  }) =>
    request<ModelDocDTO>("/docs", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  updateDoc: (
    id: string,
    patch: Partial<{ folder: string; title: string; content: string }>
  ) =>
    request<ModelDocDTO>(`/docs/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    }),
  deleteDoc: (id: string) =>
    request<void>(`/docs/${id}`, { method: "DELETE" }),

  // Per-Model Dedicated Flow Diagrams
  getModelFlow: (modelId: string) =>
    request<ModelFlowDTO>(`/workflow/model/${modelId}`),
  saveModelFlow: (
    modelId: string,
    payload: { nodes: FlowStepNode[]; edges: FlowStepEdge[] }
  ) =>
    request<ModelFlowDTO>(`/workflow/model/${modelId}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    }),
  resetModelFlow: (modelId: string) =>
    request<ModelFlowDTO>(`/workflow/model/${modelId}`, {
      method: "DELETE"
    })
};
