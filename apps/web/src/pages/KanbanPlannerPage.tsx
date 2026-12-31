import { useState } from "react";
import {
  addDays,
  getISOWeekKey,
  getWeekStartDate,
  PARTS_META,
  shiftWeekKey,
  todayStr,
  type BusinessModelDTO,
  type TaskDTO,
  type TaskPriority,
  type TaskStage
} from "@app/shared";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";

const KANBAN_COLUMNS: Array<{
  id: TaskStage;
  label: string;
  accent: string;
  badgeBg: string;
}> = [
  { id: "backlog", label: "Backlog", accent: "#64748b", badgeBg: "bg-slate-100 text-slate-700" },
  { id: "this-week", label: "This Week", accent: "#2563eb", badgeBg: "bg-blue-50 text-blue-700" },
  { id: "in-progress", label: "In Progress", accent: "#d97706", badgeBg: "bg-amber-50 text-amber-700" },
  { id: "review", label: "Review", accent: "#7c3aed", badgeBg: "bg-violet-50 text-violet-700" },
  { id: "done", label: "Done", accent: "#059669", badgeBg: "bg-emerald-50 text-emerald-700" }
];

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface Props {
  models: BusinessModelDTO[];
  tasks: TaskDTO[];
  onMoveStage: (taskId: string, stage: TaskStage) => Promise<void>;
  onToggleTask: (task: TaskDTO) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onOpenModel: (id: string) => void;
  onQuickAddTask: (opts: { date?: string; stage?: TaskStage; modelId?: string }) => void;
}

export function KanbanPlannerPage({
  models,
  tasks,
  onMoveStage,
  onToggleTask,
  onDeleteTask,
  onOpenModel,
  onQuickAddTask
}: Props) {
  const [viewMode, setViewMode] = useState<"kanban" | "week" | "day">("kanban");
  const [modelFilter, setModelFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "all">("all");
  const [weekKey, setWeekKey] = useState(getISOWeekKey(todayStr()));
  const [dateStr, setDateStr] = useState(todayStr());
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStage | null>(null);

  const modelMap = new Map(models.map((m) => [m._id, m]));
  const today = todayStr();

  const filteredTasks = tasks.filter((t) => {
    if (modelFilter !== "all" && t.modelId !== modelFilter) return false;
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

  return (
    <div className="space-y-4">
      {/* Unified Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#fafafa] border border-[#eaeaea] rounded-[20px] p-3">
        {/* View Mode Switcher */}
        <div className="inline-flex rounded-full border border-[#eaeaea] bg-white p-1 text-xs">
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

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 max-w-[220px]"
          >
            <option value="all">All Models ({models.length})</option>
            {models.map((m) => (
              <option key={m._id} value={m._id}>
                {m.title}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | "all")}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800"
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
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-400"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {viewMode === "week" ? (
                <span className="font-mono font-bold text-slate-800 px-1.5">
                  {weekKey}
                </span>
              ) : (
                <input
                  type="date"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-300 bg-white font-mono text-xs"
                />
              )}
              <button
                type="button"
                onClick={() =>
                  viewMode === "week"
                    ? setWeekKey(shiftWeekKey(weekKey, 1))
                    : setDateStr(addDays(dateStr, 1))
                }
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-400"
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
                modelId: modelFilter !== "all" ? modelFilter : undefined
              })
            }
            className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#161618] text-white font-semibold hover:bg-[#27272a]"
          >
            <Plus className="w-3.5 h-3.5" />
            New Task
          </button>
        </div>
      </div>

      {/* VIEW 1: DRAG-AND-DROP KANBAN BOARD (Snap-Scroll on Mobile/Tablet, 5-Col Grid on XL) */}
      {viewMode === "kanban" && (
        <div className="flex xl:grid xl:grid-cols-5 gap-3.5 items-start overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar">
          {KANBAN_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter(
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
                  const droppedId = e.dataTransfer.getData("text/plain") || dragTaskId;
                  if (droppedId) {
                    void onMoveStage(droppedId, col.id);
                  }
                  setDragTaskId(null);
                }}
                className={`min-w-[82vw] sm:min-w-[300px] xl:min-w-0 snap-start shrink-0 rounded-2xl border transition-colors flex flex-col min-h-[380px] sm:min-h-[420px] ${
                  isOver
                    ? "border-[#1371f4] bg-[#e8f2ff]"
                    : "border-[#e6eaf0] bg-[#f8fafc]"
                }`}
              >
                {/* Column Header */}
                <div
                  className="px-3.5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl flex items-center justify-between"
                  style={{ borderTop: `3px solid ${col.accent}` }}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {col.label}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-xs font-mono font-bold ${col.badgeBg}`}
                    >
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onQuickAddTask({
                        stage: col.id,
                        modelId: modelFilter !== "all" ? modelFilter : undefined
                      })
                    }
                    title={`Add task to ${col.label}`}
                    className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-slate-100"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Cards */}
                <div className="p-2.5 space-y-2.5 flex-1">
                  {colTasks.length === 0 ? (
                    <div className="text-xs text-slate-400 text-center py-8 border border-dashed border-slate-300 rounded-lg">
                      Drop tasks here
                    </div>
                  ) : (
                    colTasks.map((t) => {
                      const m = modelMap.get(t.modelId);
                      const part =
                        PARTS_META.find((p) => p.id === m?.partId) ??
                        PARTS_META[4];
                      const isOverdue = !t.done && t.deadline && t.deadline < today;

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
                          className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs hover:border-blue-400 hover:shadow-sm cursor-grab active:cursor-grabbing space-y-2 text-xs"
                          style={{ borderLeft: `3.5px solid ${part.color}` }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`font-semibold leading-snug ${
                                t.done ? "line-through text-slate-400" : "text-slate-900"
                              }`}
                            >
                              {t.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => void onDeleteTask(t._id)}
                              className="text-slate-300 hover:text-red-600 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {m && (
                            <button
                              type="button"
                              onClick={() => onOpenModel(m._id)}
                              className="text-xs font-mono font-semibold hover:underline truncate block max-w-full"
                              style={{ color: part.color }}
                            >
                              {m.code} &middot; {m.title}
                            </button>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-100">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-1.5 py-0.5 rounded font-medium capitalize ${
                                  t.priority === "high"
                                    ? "bg-red-50 text-red-700"
                                    : t.priority === "medium"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {t.priority}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 uppercase font-mono">
                                {t.cadence}
                              </span>
                            </div>

                            {t.deadline && (
                              <span
                                className={`font-mono ${
                                  t.done
                                    ? "text-emerald-600"
                                    : isOverdue
                                    ? "text-red-600 font-bold"
                                    : "text-slate-500"
                                }`}
                              >
                                {t.deadline.slice(5)}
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

      {/* VIEW 2: WEEKLY (MON–SUN — Snap-Scroll on Mobile/Tablet, 7-Col on LG) */}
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
                  isToday ? "border-[#1371f4] ring-1 ring-[#bfdbfe]" : "border-[#e6eaf0]"
                } bg-white flex flex-col min-h-[240px] sm:min-h-[260px]`}
              >
                <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs rounded-t-xl">
                  <span className={`font-bold ${isToday ? "text-blue-600" : "text-slate-800"}`}>
                    {DAY_NAMES[idx]}
                  </span>
                  <span className="font-mono text-slate-500">{d.slice(5)}</span>
                </div>
                <div className="p-2.5 space-y-2 flex-1">
                  {dTasks.length === 0 ? (
                    <div className="text-xs text-slate-400 italic py-6 text-center">
                      No tasks
                    </div>
                  ) : (
                    dTasks.map((t) => {
                      const m = modelMap.get(t.modelId);
                      const part =
                        PARTS_META.find((p) => p.id === m?.partId) ?? PARTS_META[4];
                      return (
                        <div
                          key={t._id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-xs space-y-1"
                          style={{ borderLeft: `3px solid ${part.color}` }}
                        >
                          <label className="flex items-start gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={t.done}
                              onChange={() => void onToggleTask(t)}
                              className="mt-0.5 accent-blue-600"
                            />
                            <span
                              className={
                                t.done
                                  ? "line-through text-slate-400"
                                  : "font-medium text-slate-900"
                              }
                            >
                              {t.title}
                            </span>
                          </label>
                          {m && (
                            <button
                              type="button"
                              onClick={() => onOpenModel(m._id)}
                              className="text-xs font-mono text-slate-500 hover:text-blue-600 truncate block max-w-full"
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
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Day-Wise Focus &middot; {dateStr}
              </h2>
              <p className="text-xs text-slate-500">
                {dayTasks.filter((t) => t.done).length} of {dayTasks.length} tasks completed
              </p>
            </div>
          </div>
          {dayTasks.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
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
                    className="rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() => void onToggleTask(t)}
                        className="mt-0.5 accent-blue-600"
                      />
                      <div>
                        <div
                          className={
                            t.done
                              ? "line-through text-slate-400"
                              : "font-semibold text-slate-900"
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
                            {m.title}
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
                        className="px-2 py-1 rounded-md border border-slate-200 bg-white text-xs"
                      >
                        {KANBAN_COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void onDeleteTask(t._id)}
                        className="text-slate-400 hover:text-red-600"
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
      )}
    </div>
  );
}
