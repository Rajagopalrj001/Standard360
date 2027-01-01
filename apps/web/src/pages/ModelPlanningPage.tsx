import { useEffect, useState, type FormEvent } from "react";
import {
  addDays,
  getISOWeekKey,
  PARTS_META,
  todayStr,
  type BusinessModelDTO,
  type FlowStepNode,
  type ModelStatus,
  type ResultLogDTO,
  type SubtaskItem,
  type TaskCadence,
  type TaskDTO,
  type TaskPriority,
  type TaskStage
} from "@app/shared";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2
} from "lucide-react";
import { api } from "../api/client";
import { ConfirmPopover } from "../components/ConfirmPopover";
import { ModelDocsWorkspace } from "../components/ModelDocsWorkspace";
import { ModelFlowCanvas } from "../components/ModelFlowCanvas";

const KANBAN_COLS: Array<{ id: TaskStage; label: string; accent: string }> = [
  { id: "backlog", label: "Backlog", accent: "#71717a" },
  { id: "this-week", label: "To Do", accent: "#1371f4" },
  { id: "in-progress", label: "In Progress", accent: "#d97706" },
  { id: "review", label: "Review", accent: "#7c3aed" },
  { id: "done", label: "Done", accent: "#059669" }
];

const DEFAULT_PHASES = [
  "Phase 1: Research & Validation",
  "Phase 2: Architecture & MVP",
  "Phase 3: Launch & First Users",
  "Phase 4: Growth & Revenue"
];

interface Props {
  model: BusinessModelDTO;
  tasks: TaskDTO[];
  results: ResultLogDTO[];
  progress: number;
  onBack: () => void;
  onEditModel: () => void;
  onStatusChange: (status: ModelStatus) => Promise<void>;
  onCreateTask: (payload: {
    modelId: string;
    flowNodeId?: string;
    flowNodeTitle?: string;
    title: string;
    phase: string;
    stage: TaskStage;
    cadence: TaskCadence;
    date: string;
    deadline: string;
    priority: TaskPriority;
  }) => Promise<void>;
  onMoveStage: (taskId: string, stage: TaskStage) => Promise<void>;
  onToggleTask: (task: TaskDTO) => Promise<void>;
  onUpdateSubtasks: (taskId: string, subtasks: SubtaskItem[]) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onCreateResult: (payload: {
    modelId: string;
    date: string;
    metric: string;
    outcome: string;
  }) => Promise<void>;
  onDeleteResult: (resultId: string) => Promise<void>;
  onNotify?: (title: string, subtitle?: string) => void;
}

export function ModelPlanningPage({
  model,
  tasks,
  results,
  progress,
  onBack,
  onEditModel,
  onStatusChange,
  onCreateTask,
  onMoveStage,
  onToggleTask,
  onUpdateSubtasks,
  onDeleteTask,
  onCreateResult,
  onDeleteResult,
  onNotify
}: Props) {
  const [innerTab, setInnerTab] = useState<
    "overview" | "flow" | "phases" | "kanban" | "schedule" | "docs" | "results"
  >("overview");
  const [inspectFlowNodeId, setInspectFlowNodeId] = useState<string | null>(
    null
  );
  const [flowNodes, setFlowNodes] = useState<FlowStepNode[]>([]);

  // Quick 1-line Result Logger on Overview tab
  const [quickResultText, setQuickResultText] = useState("");
  const [quickResultError, setQuickResultError] = useState<string | null>(null);
  const [savingQuickResult, setSavingQuickResult] = useState(false);

  // Task creation form state (custom inline validation — no native browser tooltip)
  const [title, setTitle] = useState("");
  const [taskFormError, setTaskFormError] = useState<string | null>(null);
  const [phase, setPhase] = useState(DEFAULT_PHASES[0]);
  const [stage, setStage] = useState<TaskStage>("backlog");
  const [cadence, setCadence] = useState<TaskCadence>("weekly");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [date, setDate] = useState(todayStr());
  const [deadline, setDeadline] = useState(addDays(todayStr(), 4));

  // Result form state
  const [metric, setMetric] = useState("");
  const [resDate, setResDate] = useState(todayStr());
  const [outcome, setOutcome] = useState("");
  const [resultFormError, setResultFormError] = useState<string | null>(null);

  // Kanban drag state
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStage | null>(null);

  useEffect(() => {
    let active = true;
    void api.getModelFlow(model._id).then((flow) => {
      if (active) setFlowNodes(flow.nodes);
    });
    return () => {
      active = false;
    };
  }, [model._id]);

  const part = PARTS_META.find((p) => p.id === model.partId) ?? PARTS_META[4];
  const isActivated = model.status === "active" || model.status === "exploring";
  const today = todayStr();
  const thisWeekKey = getISOWeekKey(today);

  const existingPhases = Array.from(
    new Set([
      ...DEFAULT_PHASES,
      ...tasks.map((t) => t.phase || DEFAULT_PHASES[0])
    ])
  );

  // Overview KPI calculations
  const doneTasksCount = tasks.filter((t) => t.done).length;
  const thisWeekTasks = tasks.filter(
    (t) => t.weekKey === thisWeekKey || t.stage === "this-week" || t.stage === "in-progress"
  );
  const thisWeekDone = thisWeekTasks.filter((t) => t.done).length;
  const overdueCount = tasks.filter(
    (t) => !t.done && t.deadline && t.deadline < today
  ).length;

  // Determine current active phase
  const phaseStats = existingPhases.map((pName) => {
    const pTasks = tasks.filter((t) => (t.phase || DEFAULT_PHASES[0]) === pName);
    const pDone = pTasks.filter((t) => t.done).length;
    const pPct = pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0;
    return { name: pName, total: pTasks.length, done: pDone, pct: pPct };
  });
  const activePhaseObj =
    phaseStats.find((p) => p.total > 0 && p.done < p.total) ??
    phaseStats.find((p) => p.total > 0) ??
    phaseStats[0];

  // Next Best Unblocked Action
  const nextBestTask =
    tasks.find((t) => !t.done && t.stage === "in-progress") ??
    tasks.find((t) => !t.done && t.priority === "high") ??
    tasks.find((t) => !t.done && t.stage === "this-week") ??
    tasks.find((t) => !t.done) ??
    null;

  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setTaskFormError("Please enter a task title before adding.");
      return;
    }
    setTaskFormError(null);
    await onCreateTask({
      modelId: model._id,
      title: title.trim(),
      phase: phase.trim() || DEFAULT_PHASES[0],
      stage,
      cadence,
      date,
      deadline,
      priority
    });
    setTitle("");
  }

  async function handleAddResult(e: FormEvent) {
    e.preventDefault();
    if (!metric.trim() || !outcome.trim()) {
      setResultFormError("Please enter both a result metric and outcome description.");
      return;
    }
    setResultFormError(null);
    await onCreateResult({
      modelId: model._id,
      date: resDate,
      metric: metric.trim(),
      outcome: outcome.trim()
    });
    setMetric("");
    setOutcome("");
  }

  async function handleQuickLogResult(e: FormEvent) {
    e.preventDefault();
    const text = quickResultText.trim();
    if (!text) {
      setQuickResultError("Type a quick result or milestone to log.");
      return;
    }
    setQuickResultError(null);
    setSavingQuickResult(true);
    try {
      await onCreateResult({
        modelId: model._id,
        date: todayStr(),
        metric: text.length > 48 ? `${text.slice(0, 48)}...` : text,
        outcome: text
      });
      setQuickResultText("");
    } finally {
      setSavingQuickResult(false);
    }
  }

  function handleOpenFlowStep(nodeId: string) {
    setInspectFlowNodeId(nodeId);
    setInnerTab("flow");
  }

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb + Model Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#e6eaf0] bg-white text-xs font-semibold text-[#111317] hover:border-[#111317] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Overview
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              isActivated
                ? "bg-[#e8f2ff] text-[#1371f4]"
                : "bg-[#f2f4f7] text-[#64748b]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isActivated ? "bg-[#1371f4]" : "bg-[#94a3b8]"
              }`}
            />
            {isActivated ? "Activated" : "Parked (Not Started)"}
          </span>

          <button
            type="button"
            onClick={() =>
              void onStatusChange(isActivated ? "not-started" : "active")
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              isActivated
                ? "bg-white border border-[#e6eaf0] text-[#64748b] hover:border-[#111317] hover:text-[#111317]"
                : "bg-[#111317] text-white hover:bg-[#27272a]"
            }`}
          >
            {isActivated ? (
              <>
                <PauseCircle className="w-3.5 h-3.5" />
                Park Model
              </>
            ) : (
              <>
                <PlayCircle className="w-3.5 h-3.5" />
                Activate Model
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onEditModel}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#e6eaf0] bg-white text-xs font-semibold text-[#111317] hover:border-[#111317]"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Model
          </button>
        </div>
      </div>

      {/* Model Title Header */}
      <section className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#64748b]">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: part.color }}
          />
          <span>{model.code}</span>
          <span>&middot;</span>
          <span>{part.label}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#111317] tracking-tight">
          {model.title}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748b] leading-relaxed max-w-3xl">
          {model.what}
        </p>
      </section>

      {/* Internal Model Planning Navigation (Overview as 1st Default Tab) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[#e6eaf0] bg-[#f8fafc] p-1 text-xs overflow-x-auto max-w-full">
          {(
            [
              ["overview", "Overview"],
              ["flow", "Flow Diagram"],
              ["phases", "Phases & Plan"],
              ["kanban", `Project Kanban (${tasks.length})`],
              ["schedule", "Weekly & Day-Wise"],
              ["docs", "Notes & Docs"],
              ["results", `Results (${results.length})`]
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setInnerTab(id)}
              className={`px-4 py-1.5 rounded-full font-semibold whitespace-nowrap transition-colors ${
                innerTab === id
                  ? "bg-[#111317] text-white"
                  : "text-[#64748b] hover:text-[#111317]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 0: DEDICATED BUSINESS MODEL-WISE OVERVIEW DASHBOARD */}
      {innerTab === "overview" && (
        <div className="space-y-5">
          {/* Row 1 — 4 Model KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* KPI 1: Overall Completion */}
            <div className="bento-card-white p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="text-xs font-medium text-[#64748b]">
                Overall Completion
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#111317] tabular-nums">
                  {progress}%
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#e8f2ff] text-[#1371f4] text-[11px] font-bold">
                  {doneTasksCount}/{tasks.length} tasks
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#e6eaf0] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#111317] transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* KPI 2: Active Phase */}
            <div className="bento-card-white p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="text-xs font-medium text-[#64748b]">
                Active Phase
              </div>
              <div>
                <div className="text-base sm:text-lg font-bold text-[#111317] truncate">
                  {activePhaseObj?.name.split(":")[0] ?? "Phase 1"}
                </div>
                <div className="text-xs text-[#64748b] truncate mt-0.5">
                  {activePhaseObj?.name.includes(":")
                    ? activePhaseObj.name.split(":")[1].trim()
                    : activePhaseObj?.name}{" "}
                  &middot; {activePhaseObj?.pct ?? 0}%
                </div>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#e6eaf0] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#1371f4] transition-all"
                  style={{ width: `${activePhaseObj?.pct ?? 0}%` }}
                />
              </div>
            </div>

            {/* KPI 3: This Week */}
            <div className="bento-card-white p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="text-xs font-medium text-[#64748b]">
                This Week
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#111317] tabular-nums">
                  {thisWeekDone}/{thisWeekTasks.length}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    overdueCount > 0 ? "text-red-600" : "text-[#64748b]"
                  }`}
                >
                  {overdueCount > 0
                    ? `${overdueCount} overdue`
                    : "On track"}
                </span>
              </div>
              <div className="text-[11px] text-[#64748b]">
                {thisWeekTasks.length - thisWeekDone} remaining this week
              </div>
            </div>

            {/* KPI 4: Real-World Results */}
            <div className="bento-card-white p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="text-xs font-medium text-[#64748b]">
                Real Results
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-[#1371f4] tabular-nums">
                {results.length}{" "}
                <span className="text-sm font-semibold text-[#111317]">
                  {results.length === 1 ? "Outcome" : "Outcomes"}
                </span>
              </div>
              <div className="text-[11px] text-[#64748b] truncate">
                {results[0]
                  ? `Latest: ${results[0].metric}`
                  : "Log leads, revenue, or learnings"}
              </div>
            </div>
          </section>

          {/* Row 2 — 2 Wide Cards: Active Flow Step Progress | Next Best Action & Quick Log */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Active Flow Step Progress */}
            <div className="bento-card lg:col-span-7 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#111317]">
                    Active Flow Step Progress
                  </h2>
                  <p className="text-xs text-[#64748b]">
                    Progress across every step in {model.code}&apos;s Flow Blueprint
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInnerTab("flow")}
                  className="text-xs font-semibold text-[#1371f4] hover:underline"
                >
                  Full Canvas &rarr;
                </button>
              </div>

              {flowNodes.length === 0 ? (
                <div className="text-xs text-[#64748b] py-6 text-center">
                  Loading flow steps...
                </div>
              ) : (
                <div className="space-y-3">
                  {flowNodes.map((node) => {
                    const labelNorm = node.label.trim().toLowerCase();
                    const nodeTasks = tasks.filter(
                      (t) =>
                        t.flowNodeId === node.id ||
                        (!t.flowNodeId &&
                          t.title.trim().toLowerCase() === labelNorm)
                    );
                    const done = nodeTasks.filter((t) => t.done).length;
                    const pct =
                      nodeTasks.length > 0
                        ? Math.round((done / nodeTasks.length) * 100)
                        : 0;
                    const isComplete =
                      nodeTasks.length > 0 && done === nodeTasks.length;

                    return (
                      <div
                        key={node.id}
                        className="rounded-xl border border-[#e6eaf0] bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#111317] truncate">
                              {node.label}
                            </span>
                            <span className="font-mono font-bold text-[#111317] shrink-0 tabular-nums">
                              {pct}%
                              <span className="font-normal text-[#64748b] ml-1.5">
                                ({done}/{nodeTasks.length})
                              </span>
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#e6eaf0] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: isComplete
                                  ? "#059669"
                                  : "#1371f4"
                              }}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenFlowStep(node.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111317] text-white text-xs font-semibold hover:bg-[#27272a] shrink-0"
                        >
                          Open Step
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Next Best Action & Quick Log Result */}
            <div className="bento-card lg:col-span-5 p-5 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-[#111317]">
                    Next Best Action &amp; Quick Log
                  </h2>
                  <p className="text-xs text-[#64748b]">
                    Your immediate unblocked step + 1-line real-world result log
                  </p>
                </div>

                {/* Next Unblocked Task Box */}
                <div className="rounded-2xl border border-[#e6eaf0] bg-white p-4 flex items-center justify-between gap-3">
                  {nextBestTask ? (
                    <>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                          Next Unblocked
                        </div>
                        <div className="text-sm font-bold text-[#111317] mt-0.5 truncate">
                          {nextBestTask.title}
                        </div>
                        {nextBestTask.flowNodeTitle && (
                          <div className="text-[11px] text-[#1371f4] font-medium mt-0.5 truncate">
                            {model.code} &middot; {nextBestTask.flowNodeTitle}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          nextBestTask.stage === "in-progress"
                            ? void onToggleTask(nextBestTask)
                            : void onMoveStage(nextBestTask._id, "in-progress")
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111317] text-white text-xs font-semibold hover:bg-[#27272a] shrink-0"
                      >
                        {nextBestTask.stage === "in-progress" ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Complete
                          </>
                        ) : (
                          <>
                            Start
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center justify-between w-full gap-3">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                          Next Unblocked
                        </div>
                        <div className="text-xs text-[#64748b] mt-0.5">
                          No pending tasks yet — open any flow step to add one.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInnerTab("flow")}
                        className="px-3.5 py-2 rounded-full bg-[#111317] text-white text-xs font-semibold shrink-0"
                      >
                        Open Flow
                      </button>
                    </div>
                  )}
                </div>

                {/* Quick 1-Line Log Result */}
                <form
                  noValidate
                  onSubmit={(e) => void handleQuickLogResult(e)}
                  className="space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      value={quickResultText}
                      onChange={(e) => {
                        setQuickResultText(e.target.value);
                        if (quickResultError) setQuickResultError(null);
                      }}
                      placeholder="e.g., Spoke to 2 leads today, closed 1 demo..."
                      className={`flex-1 px-4 py-2.5 rounded-full border bg-white text-xs text-[#111317] focus:outline-none ${
                        quickResultError
                          ? "border-red-400"
                          : "border-[#e6eaf0] focus:border-[#111317]"
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={savingQuickResult}
                      className="px-4 py-2.5 rounded-full bg-[#111317] text-white text-xs font-semibold hover:bg-[#27272a] shrink-0 disabled:opacity-50"
                    >
                      {savingQuickResult ? "Saving..." : "Log Result"}
                    </button>
                  </div>
                  {quickResultError && (
                    <p className="text-[11px] text-red-600 pl-3">
                      {quickResultError}
                    </p>
                  )}
                </form>
              </div>

              {/* Recent Results Mini List */}
              {results.length > 0 && (
                <div className="pt-3 border-t border-[#e6eaf0] space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Recent Logged Outcomes
                  </div>
                  {results.slice(0, 2).map((r) => (
                    <div
                      key={r._id}
                      className="rounded-xl bg-white border border-[#e6eaf0] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-medium text-[#111317] truncate">
                        {r.metric}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748b] shrink-0">
                        {r.date}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 1: DEDICATED MODEL FLOW DIAGRAM */}
      {innerTab === "flow" && (
        <ModelFlowCanvas
          model={model}
          tasks={tasks}
          initialInspectNodeId={inspectFlowNodeId}
          onCreateStepTask={async ({ title: stepTaskTitle, flowNodeId, flowNodeTitle }) => {
            await onCreateTask({
              modelId: model._id,
              flowNodeId,
              flowNodeTitle,
              title: stepTaskTitle,
              phase: DEFAULT_PHASES[0],
              stage: "backlog",
              cadence: "weekly",
              date: todayStr(),
              deadline: addDays(todayStr(), 4),
              priority: "medium"
            });
          }}
          onToggleTask={onToggleTask}
          onUpdateSubtasks={onUpdateSubtasks}
          onDeleteTask={onDeleteTask}
          onViewInKanban={() => setInnerTab("kanban")}
          onNotify={onNotify}
        />
      )}

      {/* TAB 2: PHASES & PROJECT PLAN */}
      {innerTab === "phases" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-4">
            <form
              noValidate
              onSubmit={(e) => void handleAddTask(e)}
              className="bento-card p-5 space-y-3 text-xs"
            >
              <div className="font-bold text-[#111317] text-sm">
                Plan a New Task Inside This Model
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2 space-y-1">
                  <input
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (taskFormError) setTaskFormError(null);
                    }}
                    placeholder="Task title (e.g., Interview 5 target customers, build MVP auth...)"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-[#111317] focus:outline-none ${
                      taskFormError
                        ? "border-red-400"
                        : "border-[#e6eaf0] focus:border-[#111317]"
                    }`}
                  />
                  {taskFormError && (
                    <p className="text-[11px] text-red-600">{taskFormError}</p>
                  )}
                </div>

                <label className="flex flex-col gap-1 text-[#64748b]">
                  Project Phase
                  <input
                    list="model-phases-list"
                    value={phase}
                    onChange={(e) => setPhase(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#e6eaf0] bg-white text-[#111317]"
                  />
                  <datalist id="model-phases-list">
                    {existingPhases.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </label>
                <label className="flex flex-col gap-1 text-[#64748b]">
                  Kanban Stage
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as TaskStage)}
                    className="px-3 py-2 rounded-xl border border-[#e6eaf0] bg-white text-[#111317]"
                  >
                    {KANBAN_COLS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-[#64748b]">
                  Cadence &amp; Priority
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={cadence}
                      onChange={(e) => setCadence(e.target.value as TaskCadence)}
                      className="px-2.5 py-2 rounded-xl border border-[#e6eaf0] bg-white text-[#111317]"
                    >
                      <option value="weekly">Weekly</option>
                      <option value="daily">Day-Wise</option>
                    </select>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as TaskPriority)}
                      className="px-2.5 py-2 rounded-xl border border-[#e6eaf0] bg-white text-[#111317]"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </label>
                <label className="flex flex-col gap-1 text-[#64748b]">
                  Plan Date &amp; Deadline
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="px-2.5 py-2 rounded-xl border border-[#e6eaf0] bg-white text-[#111317]"
                    />
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="px-2.5 py-2 rounded-xl border border-[#e6eaf0] bg-white text-[#111317]"
                    />
                  </div>
                </label>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111317] text-white font-semibold hover:bg-[#27272a]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Task to Phase
                </button>
              </div>
            </form>

            {/* Phase Roadmap Groups */}
            <div className="space-y-3">
              {existingPhases.map((phaseName) => {
                const phaseTasks = tasks.filter(
                  (t) => (t.phase || DEFAULT_PHASES[0]) === phaseName
                );
                const doneCount = phaseTasks.filter((t) => t.done).length;
                const phasePct = phaseTasks.length
                  ? Math.round((doneCount / phaseTasks.length) * 100)
                  : 0;

                return (
                  <div
                    key={phaseName}
                    className="rounded-2xl border border-[#e6eaf0] bg-white p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#111317]">
                          {phaseName}
                        </h3>
                        <div className="text-xs text-[#64748b]">
                          {doneCount}/{phaseTasks.length} tasks completed
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <div className="w-24 h-1.5 rounded-full bg-[#e6eaf0] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#111317]"
                            style={{ width: `${phasePct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold tabular-nums text-[#111317]">
                          {phasePct}%
                        </span>
                      </div>
                    </div>

                    {phaseTasks.length === 0 ? (
                      <div className="text-xs text-[#94a3b8] italic py-2">
                        No tasks planned in this phase yet.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {phaseTasks.map((t) => {
                          const isOverdue =
                            !t.done && t.deadline && t.deadline < today;
                          return (
                            <div
                              key={t._id}
                              className="rounded-xl border border-[#f1f5f9] bg-[#f8fafc] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={() => void onToggleTask(t)}
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                    t.done
                                      ? "bg-[#111317] border-[#111317] text-white"
                                      : "bg-white border-[#cbd5e1]"
                                  }`}
                                >
                                  {t.done && (
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  )}
                                </button>
                                <div className="min-w-0">
                                  <span
                                    className={
                                      t.done
                                        ? "line-through text-[#94a3b8]"
                                        : "font-semibold text-[#111317]"
                                    }
                                  >
                                    {t.title}
                                  </span>
                                  {t.flowNodeTitle && (
                                    <div className="text-[10px] text-[#1371f4] font-medium">
                                      Step: {t.flowNodeTitle}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="px-2 py-0.5 rounded-full bg-white border border-[#e6eaf0] uppercase text-[10px] font-mono">
                                  {t.cadence}
                                </span>
                                {t.deadline && (
                                  <span
                                    className={`font-mono ${
                                      isOverdue
                                        ? "text-red-600 font-bold"
                                        : "text-[#64748b]"
                                    }`}
                                  >
                                    Due {t.deadline}
                                  </span>
                                )}
                                <ConfirmPopover
                                  message="Delete this task?"
                                  onConfirm={() => onDeleteTask(t._id)}
                                >
                                  {({ toggle }) => (
                                    <button
                                      type="button"
                                      onClick={toggle}
                                      className="text-[#94a3b8] hover:text-red-600"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </ConfirmPopover>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Project Charter */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="bento-card p-5 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                Model Blueprint &amp; Charter
              </div>
              <div className="space-y-3 text-xs leading-relaxed">
                <div className="rounded-xl bg-white border border-[#e6eaf0] p-3.5">
                  <div className="font-bold text-[#111317] mb-1">What</div>
                  <p className="text-[#475569]">{model.what}</p>
                </div>
                <div className="rounded-xl bg-white border border-[#e6eaf0] p-3.5">
                  <div className="font-bold text-[#111317] mb-1">Which</div>
                  <p className="text-[#475569]">{model.which || "—"}</p>
                </div>
                <div className="rounded-xl bg-white border border-[#e6eaf0] p-3.5">
                  <div className="font-bold text-[#111317] mb-1">How</div>
                  <p className="text-[#475569]">{model.how || "—"}</p>
                </div>
                {model.goalNote && (
                  <div className="rounded-xl bg-[#e8f2ff] border border-[#bfdbfe] p-3.5">
                    <div className="font-bold text-[#111317] mb-1">
                      Personal Goal / Target
                    </div>
                    <p className="text-[#111317]">{model.goalNote}</p>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 3: SCOPED PROJECT KANBAN BOARD */}
      {innerTab === "kanban" && (
        <div className="flex xl:grid xl:grid-cols-5 gap-3.5 items-start overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar">
          {KANBAN_COLS.map((col) => {
            const colTasks = tasks.filter(
              (t) => (t.stage || (t.done ? "done" : "this-week")) === col.id
            );
            const isOver = dragOverCol === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.id);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverCol(null);
                  const id = e.dataTransfer.getData("text/plain") || dragTaskId;
                  if (id) void onMoveStage(id, col.id);
                  setDragTaskId(null);
                }}
                className={`min-w-[82vw] sm:min-w-[290px] xl:min-w-0 snap-start shrink-0 rounded-[20px] border min-h-[420px] flex flex-col transition-colors ${
                  isOver
                    ? "border-[#1371f4] bg-[#e8f2ff]/60"
                    : "border-[#eceef2] bg-[#f8f9fb]"
                }`}
              >
                <div className="px-4 pt-4 pb-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-bold text-[#111317]">
                      {col.label}
                    </span>
                    <span className="w-5 h-5 rounded-full bg-[#eceef2] text-[#64748b] text-[11px] font-semibold flex items-center justify-center tabular-nums">
                      {colTasks.length}
                    </span>
                  </div>
                </div>
                <div className="px-3 pb-3 space-y-2.5 flex-1">
                  {colTasks.length === 0 ? (
                    <div className="text-xs text-[#94a3b8] text-center py-10 border border-dashed border-[#dce1e8] rounded-2xl">
                      Drop tasks here
                    </div>
                  ) : (
                    colTasks.map((t) => {
                      const subs = t.subtasks ?? [];
                      const doneSubs = subs.filter((s) => s.done).length;
                      return (
                        <div
                          key={t._id}
                          draggable
                          onDragStart={(e) => {
                            setDragTaskId(t._id);
                            e.dataTransfer.setData("text/plain", t._id);
                          }}
                          className="group rounded-2xl border border-[#eceef2] bg-white p-3.5 shadow-[0_1px_2px_rgba(17,19,23,0.03)] cursor-grab active:cursor-grabbing space-y-2.5 text-xs hover:border-[#111317]"
                        >
                          <div className="relative flex items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f2f4f7] text-[#475569] text-[10px] font-semibold max-w-full truncate">
                              {model.code} &middot;{" "}
                              {t.flowNodeTitle || t.phase || DEFAULT_PHASES[0]}
                            </div>
                            <ConfirmPopover
                              message="Delete this task?"
                              onConfirm={() => onDeleteTask(t._id)}
                            >
                              {({ isOpen, toggle }) => (
                                <button
                                  type="button"
                                  onClick={toggle}
                                  title="Delete task"
                                  className={`p-1 rounded-md transition-all ${
                                    isOpen
                                      ? "opacity-100 text-red-600 bg-red-50"
                                      : "opacity-0 group-hover:opacity-100 text-[#cbd5e1] hover:text-red-600 hover:bg-red-50"
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </ConfirmPopover>
                          </div>
                          <div className="text-[13px] font-bold text-[#111317]">
                            {t.title}
                          </div>
                          {subs.length > 0 && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-[#64748b]">
                                <span>Sub-tasks</span>
                                <span className="font-mono font-semibold text-[#1371f4]">
                                  {doneSubs}/{subs.length}
                                </span>
                              </div>
                              <div className="w-full h-1 rounded-full bg-[#e6eaf0] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#1371f4]"
                                  style={{
                                    width: `${Math.round(
                                      (doneSubs / subs.length) * 100
                                    )}%`
                                  }}
                                />
                              </div>
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1 text-[11px]">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded-full font-semibold capitalize text-[10px] ${
                                  t.priority === "high"
                                    ? "bg-red-50 text-red-700"
                                    : t.priority === "medium"
                                    ? "bg-[#fef3c7] text-[#b45309]"
                                    : "bg-[#f2f4f7] text-[#64748b]"
                                }`}
                              >
                                {t.priority}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#f2f4f7] text-[#64748b] uppercase font-semibold text-[10px]">
                                {t.cadence}
                              </span>
                            </div>
                            <span className="text-[#64748b] font-medium">
                              {t.deadline || t.date}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: SCOPED WEEKLY & DAY-WISE SCHEDULE */}
      {innerTab === "schedule" && (
        <div className="bento-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#111317]">
            Scheduled Weekly &amp; Day-Wise Tasks for {model.title}
          </h2>
          {tasks.length === 0 ? (
            <p className="text-xs text-[#64748b] py-6 text-center">
              No tasks scheduled yet. Add tasks in the Flow Diagram or Phases &amp; Plan tab.
            </p>
          ) : (
            <div className="space-y-2">
              {tasks.map((t) => (
                <div
                  key={t._id}
                  className="rounded-xl border border-[#e6eaf0] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void onToggleTask(t)}
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        t.done
                          ? "bg-[#111317] border-[#111317] text-white"
                          : "border-[#cbd5e1]"
                      }`}
                    >
                      {t.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </button>
                    <div>
                      <div
                        className={
                          t.done
                            ? "line-through text-[#94a3b8]"
                            : "font-semibold text-[#111317]"
                        }
                      >
                        {t.title}
                      </div>
                      <div className="text-[#64748b] mt-0.5">
                        {t.flowNodeTitle ? `${t.flowNodeTitle} · ` : ""}
                        {t.phase || DEFAULT_PHASES[0]} &middot; {t.weekKey} &middot; Plan:{" "}
                        {t.date}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#f2f4f7] text-[#111317] font-bold uppercase text-[10px]">
                      {t.cadence}
                    </span>
                    <span className="font-mono text-[#64748b]">
                      {t.deadline ? `Due ${t.deadline}` : "No deadline"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: MODEL-WISE NOTES & DOCS (FOLDER + WORD EDITOR) */}
      {innerTab === "docs" && (
        <ModelDocsWorkspace model={model} onNotify={onNotify} />
      )}

      {/* TAB 6: RESULTS & OUTCOMES */}
      {innerTab === "results" && (
        <div className="space-y-4">
          <form
            noValidate
            onSubmit={(e) => void handleAddResult(e)}
            className="bento-card p-5 space-y-3 text-xs"
          >
            <div className="text-sm font-bold text-[#111317]">
              Log Measurable Result for {model.title}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={metric}
                onChange={(e) => {
                  setMetric(e.target.value);
                  if (resultFormError) setResultFormError(null);
                }}
                placeholder="Key Result / Metric (e.g., First paying client, ₹25,000 revenue)"
                className="px-3.5 py-2 rounded-xl border border-[#e6eaf0] bg-white text-[#111317]"
              />
              <input
                type="date"
                value={resDate}
                onChange={(e) => setResDate(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-[#e6eaf0] bg-white text-[#111317]"
              />
              <textarea
                rows={2}
                value={outcome}
                onChange={(e) => {
                  setOutcome(e.target.value);
                  if (resultFormError) setResultFormError(null);
                }}
                placeholder="Describe what worked, user feedback, and concrete outcomes..."
                className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-[#e6eaf0] bg-white text-[#111317]"
              />
            </div>
            {resultFormError && (
              <p className="text-[11px] text-red-600">{resultFormError}</p>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-[#111317] text-white font-semibold hover:bg-[#27272a]"
              >
                + Log Result
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {results.length === 0 ? (
              <div className="bento-card p-8 text-center text-xs text-[#64748b]">
                No results logged for this model yet.
              </div>
            ) : (
              results.map((r) => (
                <div
                  key={r._id}
                  className="rounded-2xl border border-[#e6eaf0] bg-white p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#e8f2ff] text-[#1371f4] font-bold">
                        {r.metric}
                      </span>
                      <span className="font-mono text-[#64748b]">{r.date}</span>
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {r.outcome}
                    </p>
                  </div>
                  <ConfirmPopover
                    message="Delete this logged result?"
                    onConfirm={() => onDeleteResult(r._id)}
                  >
                    {({ toggle }) => (
                      <button
                        type="button"
                        onClick={toggle}
                        className="text-[#94a3b8] hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </ConfirmPopover>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
