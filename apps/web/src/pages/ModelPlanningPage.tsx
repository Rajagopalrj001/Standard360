import { useState, type FormEvent } from "react";
import {
  addDays,
  PARTS_META,
  todayStr,
  type BusinessModelDTO,
  type ModelStatus,
  type ResultLogDTO,
  type TaskCadence,
  type TaskDTO,
  type TaskPriority,
  type TaskStage
} from "@app/shared";
import {
  ArrowLeft,
  Check,
  Edit3,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2
} from "lucide-react";
import { ModelFlowCanvas } from "../components/ModelFlowCanvas";

const KANBAN_COLS: Array<{ id: TaskStage; label: string; accent: string }> = [
  { id: "backlog", label: "Backlog", accent: "#71717a" },
  { id: "this-week", label: "This Week", accent: "#2563eb" },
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
  onDeleteTask: (taskId: string) => Promise<void>;
  onCreateResult: (payload: {
    modelId: string;
    date: string;
    metric: string;
    outcome: string;
  }) => Promise<void>;
  onDeleteResult: (resultId: string) => Promise<void>;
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
  onDeleteTask,
  onCreateResult,
  onDeleteResult
}: Props) {
  const [innerTab, setInnerTab] = useState<
    "flow" | "phases" | "kanban" | "schedule" | "results"
  >("flow");

  // Task creation form state
  const [title, setTitle] = useState("");
  const [phase, setPhase] = useState(DEFAULT_PHASES[0]);
  const [stage, setStage] = useState<TaskStage>("this-week");
  const [cadence, setCadence] = useState<TaskCadence>("weekly");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [date, setDate] = useState(todayStr());
  const [deadline, setDeadline] = useState(addDays(todayStr(), 4));

  // Result form state
  const [metric, setMetric] = useState("");
  const [resDate, setResDate] = useState(todayStr());
  const [outcome, setOutcome] = useState("");

  // Kanban drag state
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStage | null>(null);

  const part = PARTS_META.find((p) => p.id === model.partId) ?? PARTS_META[4];
  const isActivated = model.status === "active" || model.status === "exploring";
  const today = todayStr();

  // Build unique phases list (default phases + any custom phases on tasks)
  const existingPhases = Array.from(
    new Set([
      ...DEFAULT_PHASES,
      ...tasks.map((t) => t.phase || DEFAULT_PHASES[0])
    ])
  );

  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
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
    if (!metric.trim() || !outcome.trim()) return;
    await onCreateResult({
      modelId: model._id,
      date: resDate,
      metric: metric.trim(),
      outcome: outcome.trim()
    });
    setMetric("");
    setOutcome("");
  }

  const ringRadius = 32;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (progress / 100) * ringCirc;

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb + Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#e5e5e5] bg-white text-xs font-semibold text-[#161618] hover:border-[#161618] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Overview
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              isActivated
                ? "bg-[#e8f2ff] text-[#1371f4]"
                : "bg-[#f2f4f7] text-[#64748b]"
            }`}
          >
            {isActivated
              ? "Activated (In Active Phase)"
              : "Backlog (Not Assigned to Start)"}
          </span>

          <button
            type="button"
            onClick={() =>
              void onStatusChange(isActivated ? "not-started" : "active")
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              isActivated
                ? "bg-white border border-[#e5e5e5] text-[#52525b] hover:border-[#161618]"
                : "bg-[#161618] text-white hover:bg-[#27272a]"
            }`}
          >
            {isActivated ? (
              <>
                <PauseCircle className="w-3.5 h-3.5" />
                Move to Backlog
              </>
            ) : (
              <>
                <PlayCircle className="w-3.5 h-3.5" />
                Activate for Dashboard
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onEditModel}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#e5e5e5] bg-white text-xs font-semibold text-[#161618] hover:border-[#161618]"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Model
          </button>
        </div>
      </div>

      {/* Project Hero Header Card */}
      <section className="bento-card p-6 flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#71717a]">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: part.color }}
            />
            <span>{model.code}</span>
            <span>&middot;</span>
            <span>{part.label}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#161618] tracking-tight">
            {model.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#52525b] leading-relaxed">
            {model.what}
          </p>
        </div>

        {/* Live Progress Ring + Counts */}
        <div className="flex items-center gap-4">
          <div className="text-right text-xs space-y-1">
            <div className="font-semibold text-[#161618]">
              {tasks.filter((t) => t.done).length} / {tasks.length} Tasks Done
            </div>
            <div className="text-[#8e8e93]">{results.length} Logged Results</div>
          </div>
          <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r={ringRadius}
                fill="none"
                stroke="#eaeaea"
                strokeWidth="7"
              />
              <circle
                cx="40"
                cy="40"
                r={ringRadius}
                fill="none"
                stroke="#1371f4"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="absolute text-sm font-bold text-[#161618] tabular-nums">
              {progress}%
            </span>
          </div>
        </div>
      </section>

      {/* Internal Model Planning Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[#eaeaea] bg-[#fafafa] p-1 text-xs overflow-x-auto max-w-full">
          {(
            [
              ["flow", "Flow Diagram"],
              ["phases", "Phases & Project Plan"],
              ["kanban", `Project Kanban (${tasks.length})`],
              ["schedule", "Weekly & Day-Wise"],
              ["results", `Results (${results.length})`]
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setInnerTab(id)}
              className={`px-4 py-1.5 rounded-full font-semibold transition-colors ${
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

      {/* TAB 0: DEDICATED MODEL FLOW DIAGRAM */}
      {innerTab === "flow" && (
        <ModelFlowCanvas
          model={model}
          onCreateTaskFromStep={async (stepTitle) => {
            await onCreateTask({
              modelId: model._id,
              title: stepTitle,
              phase: DEFAULT_PHASES[0],
              stage: "this-week",
              cadence: "weekly",
              date: todayStr(),
              deadline: addDays(todayStr(), 4),
              priority: "medium"
            });
          }}
        />
      )}

      {/* TAB 1: PHASES & PROJECT PLAN */}
      {innerTab === "phases" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Phase-by-Phase Plan + Quick Add Task */}
          <div className="lg:col-span-8 space-y-4">
            {/* Inline Create Task inside Phase */}
            <form
              onSubmit={handleAddTask}
              className="bento-card p-5 space-y-3 text-xs"
            >
              <div className="font-bold text-[#161618] text-sm">
                Plan a New Task Inside This Model
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Task title (e.g., Interview 5 target customers, build MVP auth...)"
                  className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#e5e5e5] bg-white text-[#161618] focus:outline-none focus:border-[#161618]"
                />
                <label className="flex flex-col gap-1 text-[#71717a]">
                  Project Phase
                  <input
                    list="model-phases-list"
                    value={phase}
                    onChange={(e) => setPhase(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618]"
                  />
                  <datalist id="model-phases-list">
                    {existingPhases.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </label>
                <label className="flex flex-col gap-1 text-[#71717a]">
                  Kanban Stage
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as TaskStage)}
                    className="px-3 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618]"
                  >
                    {KANBAN_COLS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-[#71717a]">
                  Cadence &amp; Priority
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={cadence}
                      onChange={(e) => setCadence(e.target.value as TaskCadence)}
                      className="px-2.5 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618]"
                    >
                      <option value="weekly">Weekly</option>
                      <option value="daily">Day-Wise</option>
                    </select>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as TaskPriority)}
                      className="px-2.5 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618]"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </label>
                <label className="flex flex-col gap-1 text-[#71717a]">
                  Plan Date &amp; Deadline
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="px-2.5 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618]"
                    />
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="px-2.5 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618]"
                    />
                  </div>
                </label>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#161618] text-white font-semibold hover:bg-[#27272a]"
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
                    className="rounded-2xl border border-[#eaeaea] bg-white p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#161618]">
                          {phaseName}
                        </h3>
                        <div className="text-xs text-[#8e8e93]">
                          {doneCount}/{phaseTasks.length} tasks completed
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <div className="w-24 h-1.5 rounded-full bg-[#ededed] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#161618]"
                            style={{ width: `${phasePct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold tabular-nums text-[#161618]">
                          {phasePct}%
                        </span>
                      </div>
                    </div>

                    {phaseTasks.length === 0 ? (
                      <div className="text-xs text-[#a1a1aa] italic py-2">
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
                              className="rounded-xl border border-[#f0f0f0] bg-[#fafafa] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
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
                                  {t.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                </button>
                                <span
                                  className={
                                    t.done
                                      ? "line-through text-[#a1a1aa]"
                                      : "font-semibold text-[#161618]"
                                  }
                                >
                                  {t.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="px-2 py-0.5 rounded-full bg-white border border-[#e5e5e5] uppercase text-[10px] font-mono">
                                  {t.cadence}
                                </span>
                                {t.deadline && (
                                  <span
                                    className={`font-mono ${
                                      isOverdue
                                        ? "text-red-600 font-bold"
                                        : "text-[#8e8e93]"
                                    }`}
                                  >
                                    Due {t.deadline}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void onDeleteTask(t._id)}
                                  className="text-[#a1a1aa] hover:text-red-600"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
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

          {/* Right: Project Charter (Verbatim What / Which / How / Goal Note) */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="bento-card p-5 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8e8e93]">
                Model Blueprint &amp; Charter
              </div>
              <div className="space-y-3 text-xs leading-relaxed">
                <div className="rounded-xl bg-white border border-[#eaeaea] p-3.5">
                  <div className="font-bold text-[#161618] mb-1">What</div>
                  <p className="text-[#52525b]">{model.what}</p>
                </div>
                <div className="rounded-xl bg-white border border-[#eaeaea] p-3.5">
                  <div className="font-bold text-[#161618] mb-1">Which</div>
                  <p className="text-[#52525b]">{model.which || "—"}</p>
                </div>
                <div className="rounded-xl bg-white border border-[#eaeaea] p-3.5">
                  <div className="font-bold text-[#161618] mb-1">How</div>
                  <p className="text-[#52525b]">{model.how || "—"}</p>
                </div>
                {model.goalNote && (
                  <div className="rounded-xl bg-[#e8f2ff] border border-[#bfdbfe] p-3.5">
                    <div className="font-bold text-[#161618] mb-1">
                      Personal Goal / Target
                    </div>
                    <p className="text-[#161618]">{model.goalNote}</p>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: SCOPED PROJECT KANBAN BOARD */}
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
                className={`min-w-[82vw] sm:min-w-[300px] xl:min-w-0 snap-start shrink-0 rounded-2xl border min-h-[360px] flex flex-col transition-colors ${
                  isOver
                    ? "border-[#1371f4] bg-[#e8f2ff]"
                    : "border-[#e6eaf0] bg-[#f8fafc]"
                }`}
              >
                <div className="px-3.5 py-2.5 border-b border-[#eaeaea] bg-white rounded-t-2xl flex items-center justify-between text-xs">
                  <span className="font-bold text-[#161618]">{col.label}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#f4f5f3] font-mono font-bold text-[#161618]">
                    {colTasks.length}
                  </span>
                </div>
                <div className="p-2.5 space-y-2.5 flex-1">
                  {colTasks.length === 0 ? (
                    <div className="text-xs text-[#a1a1aa] text-center py-8 border border-dashed border-[#e5e5e5] rounded-xl">
                      Drop tasks here
                    </div>
                  ) : (
                    colTasks.map((t) => (
                      <div
                        key={t._id}
                        draggable
                        onDragStart={(e) => {
                          setDragTaskId(t._id);
                          e.dataTransfer.setData("text/plain", t._id);
                        }}
                        className="rounded-xl border border-[#eaeaea] bg-white p-3 cursor-grab active:cursor-grabbing space-y-2 text-xs hover:border-[#161618]"
                      >
                        <div className="font-semibold text-[#161618]">
                          {t.title}
                        </div>
                        <div className="text-[11px] text-[#8e8e93] truncate">
                          {t.phase || DEFAULT_PHASES[0]}
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-[#f4f4f5] text-[11px]">
                          <span className="uppercase font-mono text-[#71717a]">
                            {t.cadence}
                          </span>
                          <span className="font-mono text-[#71717a]">
                            {t.deadline || t.date}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: SCOPED WEEKLY & DAY-WISE SCHEDULE */}
      {innerTab === "schedule" && (
        <div className="bento-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#161618]">
            Scheduled Weekly &amp; Day-Wise Tasks for {model.title}
          </h2>
          {tasks.length === 0 ? (
            <p className="text-xs text-[#8e8e93] py-6 text-center">
              No tasks scheduled yet. Add tasks in the Phases &amp; Project Plan tab.
            </p>
          ) : (
            <div className="space-y-2">
              {tasks.map((t) => (
                <div
                  key={t._id}
                  className="rounded-xl border border-[#eaeaea] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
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
                            ? "line-through text-[#a1a1aa]"
                            : "font-semibold text-[#161618]"
                        }
                      >
                        {t.title}
                      </div>
                      <div className="text-[#8e8e93] mt-0.5">
                        {t.phase || DEFAULT_PHASES[0]} &middot; {t.weekKey} &middot; Plan:{" "}
                        {t.date}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#f2f4f7] text-[#111317] font-bold uppercase text-[10px]">
                      {t.cadence}
                    </span>
                    <span className="font-mono text-[#52525b]">
                      {t.deadline ? `Due ${t.deadline}` : "No deadline"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: RESULTS & OUTCOMES */}
      {innerTab === "results" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddResult}
            className="bento-card p-5 space-y-3 text-xs"
          >
            <div className="text-sm font-bold text-[#161618]">
              Log Measurable Result for {model.title}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
                placeholder="Key Result / Metric (e.g., First paying client, $1,200 revenue)"
                className="px-3.5 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618]"
              />
              <input
                type="date"
                required
                value={resDate}
                onChange={(e) => setResDate(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618]"
              />
              <textarea
                required
                rows={2}
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                placeholder="Describe what worked, user feedback, and concrete outcomes..."
                className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618]"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-[#161618] text-white font-semibold hover:bg-[#27272a]"
              >
                + Log Result
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {results.length === 0 ? (
              <div className="bento-card p-8 text-center text-xs text-[#8e8e93]">
                No results logged for this model yet.
              </div>
            ) : (
              results.map((r) => (
                <div
                  key={r._id}
                  className="rounded-2xl border border-[#eaeaea] bg-white p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#e8f2ff] text-[#1371f4] font-bold">
                        {r.metric}
                      </span>
                      <span className="font-mono text-[#8e8e93]">{r.date}</span>
                    </div>
                    <p className="text-xs text-[#52525b] leading-relaxed">
                      {r.outcome}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteResult(r._id)}
                    className="text-[#a1a1aa] hover:text-red-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
