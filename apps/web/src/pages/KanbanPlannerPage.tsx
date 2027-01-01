import { useState } from "react";
import {
  addDays,
  getISOWeekKey,
  getWeekStartDate,
  PARTS_META,
  shiftWeekKey,
  todayStr,
  type BusinessModelDTO,
  type SubtaskItem,
  type TaskDTO,
  type TaskPriority,
  type TaskStage
} from "@app/shared";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ListChecks,
  Plus,
  Trash2
} from "lucide-react";
import { ConfirmPopover } from "../components/ConfirmPopover";

const KANBAN_COLUMNS: Array<{
  id: TaskStage;
  label: string;
  accent: string;
  badgeBg: string;
}> = [
  { id: "backlog", label: "Task Backlog", accent: "#64748b", badgeBg: "bg-slate-100 text-slate-700" },
  { id: "this-week", label: "To Do", accent: "#1371f4", badgeBg: "bg-[#e8f2ff] text-[#1371f4]" },
  { id: "in-progress", label: "In Progress", accent: "#d97706", badgeBg: "bg-amber-50 text-amber-700" },
  { id: "review", label: "Review", accent: "#7c3aed", badgeBg: "bg-violet-50 text-violet-700" },
  { id: "done", label: "Done", accent: "#059669", badgeBg: "bg-emerald-50 text-emerald-700" }
];

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function formatShortDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso.slice(5);
  return d.toLocaleDateString(undefined, { month: "short", day: "2-digit" });
}

interface Props {
  models: BusinessModelDTO[];
  tasks: TaskDTO[];
  onMoveStage: (taskId: string, stage: TaskStage) => Promise<void>;
  onToggleTask: (task: TaskDTO) => Promise<void>;
  onUpdateSubtasks: (taskId: string, subtasks: SubtaskItem[]) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onOpenModel: (id: string) => void;
  onQuickAddTask: (opts: { date?: string; stage?: TaskStage; modelId?: string }) => void;
}

export function KanbanPlannerPage({
  models,
  tasks,
  onMoveStage,
  onToggleTask,
  onUpdateSubtasks,
  onDeleteTask,
  onOpenModel,
  onQuickAddTask
}: Props) {
  const [viewMode, setViewMode] = useState<"kanban" | "week" | "day">("kanban");
  // Default to Active Models Only so Parked models never clutter daily execution
  const [modelFilter, setModelFilter] = useState<string>("active-only");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "all">("all");
  const [weekKey, setWeekKey] = useState(getISOWeekKey(todayStr()));
  const [dateStr, setDateStr] = useState(todayStr());
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStage | null>(null);

  // Sub-task expansion & inline creation state
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [subtaskDraft, setSubtaskDraft] = useState("");

  const modelMap = new Map(models.map((m) => [m._id, m]));
  const activeModels = models.filter(
    (m) => m.status === "active" || m.status === "exploring"
  );
  const activeModelIds = new Set(activeModels.map((m) => m._id));
  const today = todayStr();

  const filteredTasks = tasks.filter((t) => {
    if (modelFilter === "active-only") {
      if (activeModelIds.size > 0 && !activeModelIds.has(t.modelId)) {
        return false;
      }
    } else if (modelFilter !== "all" && t.modelId !== modelFilter) {
      return false;
    }
    if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
    return true;
  });

  const weekMon = getWeekStartDate(weekKey);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekMon, i));

  const weekTasks = filteredTasks.filter(
    (t) =>
      t.weekKey === weekKey ||
      (t.date >= weekDays[0] && t.date <= weekDays[6]) ||
      (t.deadline && t.deadline >= weekDays[0] && t.deadline <= weekDays[6])
  );

  const dayTasks = filteredTasks.filter(
    (t) => t.date === dateStr || t.deadline === dateStr
  );

  async function handleAddSubtask(task: TaskDTO) {
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    const next: SubtaskItem[] = [
      ...(task.subtasks ?? []),
      { id: `sub-${Date.now()}`, title: trimmed, done: false }
    ];
    setSubtaskDraft("");
    await onUpdateSubtasks(task._id, next);
  }

  async function handleToggleSubtask(task: TaskDTO, subId: string) {
    const next = (task.subtasks ?? []).map((s) =>
      s.id === subId ? { ...s, done: !s.done } : s
    );
    await onUpdateSubtasks(task._id, next);
  }

  async function handleDeleteSubtask(task: TaskDTO, subId: string) {
    const next = (task.subtasks ?? []).filter((s) => s.id !== subId);
    await onUpdateSubtasks(task._id, next);
  }

  return (
    <div className="space-y-5">
      {/* Clean Editorial Header + Pill Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111317]">
            Kanban Board
          </h1>
          <span className="w-2.5 h-2.5 rounded-full bg-[#1371f4]" />
        </div>

        {/* Right Pill Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-full border border-[#e6eaf0] bg-white p-1">
            {(
              [
                ["kanban", "Kanban Board"],
                ["week", "Weekly (Mon–Sun)"],
                ["day", "Day-Wise Focus"]
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                className={`px-3.5 py-1.5 rounded-full font-semibold transition-colors ${
                  viewMode === id
                    ? "bg-[#111317] text-white"
                    : "text-[#64748b] hover:text-[#111317]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            aria-label="Filter tasks by model"
            className="px-3.5 py-2 rounded-full border border-[#e6eaf0] bg-white text-[#111317] font-medium max-w-[220px]"
          >
            <option value="active-only">
              Active Models Only ({activeModels.length})
            </option>
            <option value="all">All Models ({models.length})</option>
            {models.map((m) => (
              <option key={m._id} value={m._id}>
                {m.code} &middot; {m.title}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as TaskPriority | "all")
            }
            aria-label="Filter by priority"
            className="px-3.5 py-2 rounded-full border border-[#e6eaf0] bg-white text-[#111317] font-medium"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          {viewMode !== "kanban" && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  viewMode === "week"
                    ? setWeekKey(shiftWeekKey(weekKey, -1))
                    : setDateStr(addDays(dateStr, -1))
                }
                className="p-2 rounded-full border border-[#e6eaf0] bg-white hover:border-[#111317]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {viewMode === "week" ? (
                <span className="font-mono font-bold text-[#111317] px-1.5">
                  {weekKey}
                </span>
              ) : (
                <input
                  type="date"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className="px-3 py-1.5 rounded-full border border-[#e6eaf0] bg-white font-mono text-xs"
                />
              )}
              <button
                type="button"
                onClick={() =>
                  viewMode === "week"
                    ? setWeekKey(shiftWeekKey(weekKey, 1))
                    : setDateStr(addDays(dateStr, 1))
                }
                className="p-2 rounded-full border border-[#e6eaf0] bg-white hover:border-[#111317]"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              onQuickAddTask({
                date: viewMode === "day" ? dateStr : todayStr(),
                modelId:
                  modelFilter !== "all" && modelFilter !== "active-only"
                    ? modelFilter
                    : activeModels[0]?._id
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111317] text-white font-semibold hover:bg-[#27272a]"
          >
            <Plus className="w-3.5 h-3.5" />
            New Task
          </button>
        </div>
      </div>

      {/* VIEW 1: CLEAN MINIMALIST DRAG-AND-DROP KANBAN BOARD */}
      {viewMode === "kanban" && (
        <div className="flex xl:grid xl:grid-cols-5 gap-3.5 items-stretch overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar">
          {KANBAN_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter(
              (t) => (t.stage || (t.done ? "done" : "backlog")) === col.id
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
                  const droppedId =
                    e.dataTransfer.getData("text/plain") || dragTaskId;
                  if (droppedId) {
                    void onMoveStage(droppedId, col.id);
                  }
                  setDragTaskId(null);
                }}
                className={`min-w-[82vw] sm:min-w-[290px] xl:min-w-0 snap-start shrink-0 rounded-[20px] border transition-colors flex flex-col min-h-[480px] ${
                  isOver
                    ? "border-[#1371f4] bg-[#e8f2ff]/60"
                    : "border-[#eceef2] bg-[#f8f9fb]"
                }`}
              >
                {/* Clean Borderless Column Header */}
                <div className="px-4 pt-4 pb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-bold text-[#111317]">
                      {col.label}
                    </span>
                    <span className="w-5 h-5 rounded-full bg-[#eceef2] text-[#64748b] text-[11px] font-semibold flex items-center justify-center tabular-nums">
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onQuickAddTask({
                        stage: col.id,
                        modelId:
                          modelFilter !== "all" && modelFilter !== "active-only"
                            ? modelFilter
                            : activeModels[0]?._id
                      })
                    }
                    title={`Add task to ${col.label}`}
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[#64748b] hover:text-[#111317] hover:bg-[#e6eaf0] transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Cards */}
                <div className="px-3 pb-3 space-y-2.5 flex-1">
                  {colTasks.length === 0 ? (
                    <div className="text-xs text-[#94a3b8] text-center py-10 border border-dashed border-[#dce1e8] rounded-2xl bg-transparent">
                      Drop tasks here
                    </div>
                  ) : (
                    colTasks.map((t) => {
                      const m = modelMap.get(t.modelId);
                      const isOverdue = !t.done && t.deadline && t.deadline < today;
                      const subtasks = t.subtasks ?? [];
                      const doneSubs = subtasks.filter((s) => s.done).length;
                      const isExpanded = expandedTaskId === t._id;

                      return (
                        <div
                          key={t._id}
                          draggable
                          onDragStart={(e) => {
                            setDragTaskId(t._id);
                            e.dataTransfer.setData("text/plain", t._id);
                          }}
                          onDragEnd={() => {
                            setDragTaskId(null);
                            setDragOverCol(null);
                          }}
                          className="group rounded-2xl border border-[#eceef2] bg-white p-3.5 shadow-[0_1px_2px_rgba(17,19,23,0.03)] hover:border-[#111317] hover:shadow-sm cursor-grab active:cursor-grabbing space-y-2.5 text-xs transition-all"
                        >
                          {/* Top Pill: Model Code · Flow Step + Delete Confirm Popover */}
                          <div className="relative flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => m && onOpenModel(m._id)}
                              title={
                                m
                                  ? `${m.code} · ${m.title}${t.flowNodeTitle ? ` → ${t.flowNodeTitle}` : ""}`
                                  : t.flowNodeTitle || ""
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f2f4f7] text-[#475569] hover:text-[#111317] text-[10px] font-semibold max-w-full truncate"
                            >
                              {m ? m.code : ""}
                              {m && (t.flowNodeTitle || m.title) ? " · " : ""}
                              {t.flowNodeTitle || m?.title || t.phase}
                            </button>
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

                          {/* Task Title */}
                          <div
                            className={`text-[13px] font-bold leading-snug ${
                              t.done
                                ? "line-through text-[#94a3b8]"
                                : "text-[#111317]"
                            }`}
                          >
                            {t.title}
                          </div>

                          {/* Sub-tasks Pill Button + Inline Checklist */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTaskId(isExpanded ? null : t._id)
                                }
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#e6eaf0] bg-[#fcfcfd] hover:border-[#cbd5e1] text-[11px] font-medium text-[#475569] hover:text-[#111317] transition-colors"
                              >
                                <ListChecks className="w-3.5 h-3.5 text-[#64748b]" />
                                <span>
                                  {subtasks.length > 0
                                    ? `Sub-tasks: ${doneSubs}/${subtasks.length}`
                                    : "Add sub-tasks"}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                              {subtasks.length > 0 && (
                                <span className="text-[10px] font-mono font-semibold text-[#1371f4]">
                                  {Math.round((doneSubs / subtasks.length) * 100)}%
                                </span>
                              )}
                            </div>

                            {subtasks.length > 0 && (
                              <div className="w-full h-1 rounded-full bg-[#e6eaf0] overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{
                                    width: `${Math.round(
                                      (doneSubs / subtasks.length) * 100
                                    )}%`,
                                    backgroundColor:
                                      doneSubs === subtasks.length
                                        ? "#059669"
                                        : "#1371f4"
                                  }}
                                />
                              </div>
                            )}

                            {isExpanded && (
                              <div className="mt-2 pt-2 border-t border-[#f1f5f9] space-y-1.5">
                                {subtasks.map((sub) => (
                                  <div
                                    key={sub.id}
                                    className="flex items-center justify-between gap-1.5 text-[11px]"
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleToggleSubtask(t, sub.id)
                                      }
                                      className="flex items-center gap-1.5 text-left min-w-0 flex-1"
                                    >
                                      <span
                                        className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                                          sub.done
                                            ? "bg-[#111317] border-[#111317] text-white"
                                            : "border-[#cbd5e1] bg-white"
                                        }`}
                                      >
                                        {sub.done && (
                                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                                        )}
                                      </span>
                                      <span
                                        className={
                                          sub.done
                                            ? "line-through text-[#94a3b8] truncate"
                                            : "text-[#111317] truncate"
                                        }
                                      >
                                        {sub.title}
                                      </span>
                                    </button>
                                    <ConfirmPopover
                                      message="Remove this sub-task?"
                                      confirmLabel="Remove"
                                      onConfirm={() =>
                                        handleDeleteSubtask(t, sub.id)
                                      }
                                    >
                                      {({ toggle }) => (
                                        <button
                                          type="button"
                                          onClick={toggle}
                                          className="text-[#cbd5e1] hover:text-red-600"
                                        >
                                          &times;
                                        </button>
                                      )}
                                    </ConfirmPopover>
                                  </div>
                                ))}

                                <div className="flex items-center gap-1 pt-1">
                                  <input
                                    type="text"
                                    value={subtaskDraft}
                                    onChange={(e) =>
                                      setSubtaskDraft(e.target.value)
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        void handleAddSubtask(t);
                                      }
                                    }}
                                    placeholder="New sub-task..."
                                    className="flex-1 px-2 py-1 rounded-md border border-[#e2e8f0] text-[11px] text-[#111317] focus:outline-none focus:border-[#111317]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => void handleAddSubtask(t)}
                                    className="px-2 py-1 rounded-md bg-[#111317] text-white text-[10px] font-semibold"
                                  >
                                    Add
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Clean Metadata Footer */}
                          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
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

                            {t.deadline && (
                              <span
                                className={`text-[11px] font-medium ${
                                  t.done
                                    ? "text-emerald-600"
                                    : isOverdue
                                    ? "text-red-600 font-bold"
                                    : "text-[#64748b]"
                                }`}
                              >
                                {formatShortDate(t.deadline)}
                              </span>
                            )}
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

      {/* VIEW 2: WEEKLY (MON–SUN) */}
      {viewMode === "week" && (
        <div className="flex lg:grid lg:grid-cols-7 gap-3 overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar">
          {weekDays.map((d, idx) => {
            const isToday = d === today;
            const dTasks = weekTasks.filter(
              (t) => t.date === d || (!t.date && t.deadline === d)
            );
            return (
              <div
                key={d}
                className={`min-w-[74vw] sm:min-w-[220px] lg:min-w-0 snap-start shrink-0 rounded-2xl border ${
                  isToday
                    ? "border-[#1371f4] ring-1 ring-[#bfdbfe]"
                    : "border-[#e6eaf0]"
                } bg-white flex flex-col min-h-[240px] sm:min-h-[260px]`}
              >
                <div className="px-3 py-2 border-b border-[#e6eaf0] bg-[#f8fafc] flex items-center justify-between text-xs rounded-t-2xl">
                  <span
                    className={`font-bold ${
                      isToday ? "text-[#1371f4]" : "text-[#111317]"
                    }`}
                  >
                    {DAY_NAMES[idx]}
                  </span>
                  <span className="font-mono text-[#64748b]">{d.slice(5)}</span>
                </div>
                <div className="p-2.5 space-y-2 flex-1">
                  {dTasks.length === 0 ? (
                    <div className="text-xs text-[#94a3b8] italic py-6 text-center">
                      No tasks
                    </div>
                  ) : (
                    dTasks.map((t) => {
                      const m = modelMap.get(t.modelId);
                      const part =
                        PARTS_META.find((p) => p.id === m?.partId) ??
                        PARTS_META[4];
                      return (
                        <div
                          key={t._id}
                          className="rounded-lg border border-[#e6eaf0] bg-[#f8fafc] p-2 text-xs space-y-1"
                          style={{ borderLeft: `3px solid ${part.color}` }}
                        >
                          <label className="flex items-start gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={t.done}
                              onChange={() => void onToggleTask(t)}
                              className="mt-0.5 accent-[#111317]"
                            />
                            <span
                              className={
                                t.done
                                  ? "line-through text-[#94a3b8]"
                                  : "font-medium text-[#111317]"
                              }
                            >
                              {t.title}
                            </span>
                          </label>
                          {m && (
                            <button
                              type="button"
                              onClick={() => onOpenModel(m._id)}
                              className="text-xs font-mono text-[#64748b] hover:text-[#1371f4] truncate block max-w-full"
                            >
                              {m.code}
                            </button>
                          )}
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

      {/* VIEW 3: DAY-WISE FOCUS */}
      {viewMode === "day" && (
        <div className="rounded-2xl border border-[#e6eaf0] bg-white p-5 space-y-3">
          <div className="border-b border-[#e6eaf0] pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#111317]">
                Day-Wise Focus &middot; {dateStr}
              </h2>
              <p className="text-xs text-[#64748b]">
                {dayTasks.filter((t) => t.done).length} of {dayTasks.length} tasks completed
              </p>
            </div>
          </div>
          {dayTasks.length === 0 ? (
            <p className="text-xs text-[#64748b] py-8 text-center">
              No tasks scheduled or due on {dateStr}.
            </p>
          ) : (
            <div className="space-y-2">
              {dayTasks.map((t) => {
                const m = modelMap.get(t.modelId);
                const part =
                  PARTS_META.find((p) => p.id === m?.partId) ?? PARTS_META[4];
                return (
                  <div
                    key={t._id}
                    className="rounded-xl border border-[#e6eaf0] bg-[#f8fafc] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() => void onToggleTask(t)}
                        className="mt-0.5 accent-[#111317]"
                      />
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
                        {m && (
                          <button
                            type="button"
                            onClick={() => onOpenModel(m._id)}
                            className="font-mono font-bold hover:underline mt-0.5"
                            style={{ color: part.color }}
                          >
                            {m.code} &middot; {m.title}
                          </button>
                        )}
                      </div>
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        value={t.stage || (t.done ? "done" : "this-week")}
                        onChange={(e) =>
                          void onMoveStage(t._id, e.target.value as TaskStage)
                        }
                        className="px-2 py-1 rounded-md border border-[#e6eaf0] bg-white text-xs"
                      >
                        {KANBAN_COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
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
      )}
    </div>
  );
}
