import { useState } from "react";
import {
  addDays,
  getISOWeekKey,
  getWeekStartDate,
  PARTS_META,
  shiftWeekKey,
  todayStr,
  type BusinessModelDTO,
  type TaskDTO
} from "@app/shared";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";

interface Props {
  models: BusinessModelDTO[];
  tasks: TaskDTO[];
  onToggleTask: (task: TaskDTO) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onOpenModel: (id: string) => void;
  onQuickAddTask: (date: string) => void;
}

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function PlannerPage({
  models,
  tasks,
  onToggleTask,
  onDeleteTask,
  onOpenModel,
  onQuickAddTask
}: Props) {
  const [mode, setMode] = useState<"week" | "day">("week");
  const [weekKey, setWeekKey] = useState(getISOWeekKey(todayStr()));
  const [dateStr, setDateStr] = useState(todayStr());

  const modelMap = new Map(models.map((m) => [m._id, m]));
  const weekMon = getWeekStartDate(weekKey);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekMon, i));
  const today = todayStr();

  const weekTasks = tasks.filter(
    (t) =>
      t.weekKey === weekKey ||
      (t.date >= weekDays[0] && t.date <= weekDays[6]) ||
      (t.deadline && t.deadline >= weekDays[0] && t.deadline <= weekDays[6])
  );

  const dayTasks = tasks.filter(
    (t) => t.date === dateStr || t.deadline === dateStr
  );

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode("week")}
              className={`px-3 py-1.5 rounded-md font-medium ${
                mode === "week"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Weekly Board
            </button>
            <button
              type="button"
              onClick={() => setMode("day")}
              className={`px-3 py-1.5 rounded-md font-medium ${
                mode === "day"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Day-Wise View
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setDateStr(todayStr());
              setWeekKey(getISOWeekKey(todayStr()));
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:border-blue-400"
          >
            Today
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() =>
              mode === "week"
                ? setWeekKey(shiftWeekKey(weekKey, -1))
                : setDateStr(addDays(dateStr, -1))
            }
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-400"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {mode === "week" ? (
            <span className="font-mono font-bold text-slate-900 px-2">
              {weekKey} ({weekDays[0]} – {weekDays[6]})
            </span>
          ) : (
            <input
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs text-slate-900"
            />
          )}

          <button
            type="button"
            onClick={() =>
              mode === "week"
                ? setWeekKey(shiftWeekKey(weekKey, 1))
                : setDateStr(addDays(dateStr, 1))
            }
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-400"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onQuickAddTask(mode === "day" ? dateStr : todayStr())}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
        >
          <Plus className="w-3.5 h-3.5" />
          Assign Task
        </button>
      </div>

      {mode === "week" ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-7 gap-3">
            {weekDays.map((d, idx) => {
              const isToday = d === today;
              const dTasks = weekTasks.filter(
                (t) => t.date === d || (!t.date && t.deadline === d)
              );
              return (
                <div
                  key={d}
                  className={`rounded-xl border ${
                    isToday ? "border-blue-500 ring-1 ring-blue-100" : "border-slate-200"
                  } bg-white flex flex-col min-h-[210px] shadow-xs`}
                >
                  <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs rounded-t-xl">
                    <span className={`font-bold ${isToday ? "text-blue-600" : "text-slate-800"}`}>
                      {DAY_NAMES[idx]}
                    </span>
                    <span className="font-mono text-slate-500">{d.slice(5)}</span>
                  </div>
                  <div className="p-2.5 space-y-2 flex-1">
                    {dTasks.length === 0 ? (
                      <div className="text-xs text-slate-400 italic py-4 text-center">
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
                                onChange={() => onToggleTask(t)}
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
                                className="text-xs text-slate-500 hover:text-blue-600 truncate block max-w-full"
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

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              All Tasks for {weekKey} ({weekTasks.filter((t) => t.done).length}/{weekTasks.length} done)
            </h2>
            {weekTasks.length === 0 ? (
              <p className="text-xs text-slate-500">
                No tasks scheduled for this week yet.
              </p>
            ) : (
              <div className="space-y-2">
                {weekTasks.map((t) => {
                  const m = modelMap.get(t.modelId);
                  const part =
                    PARTS_META.find((p) => p.id === m?.partId) ?? PARTS_META[4];
                  return (
                    <div
                      key={t._id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={() => onToggleTask(t)}
                          className="mt-0.5 accent-blue-600"
                        />
                        <div className="min-w-0">
                          <div
                            className={
                              t.done
                                ? "line-through text-slate-400"
                                : "font-semibold text-slate-900"
                            }
                          >
                            {t.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-slate-500">
                            {m && (
                              <button
                                type="button"
                                onClick={() => onOpenModel(m._id)}
                                className="font-mono font-bold hover:underline"
                                style={{ color: part.color }}
                              >
                                {m.title}
                              </button>
                            )}
                            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 uppercase font-mono">
                              {t.cadence}
                            </span>
                            <span>Plan: {t.date}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">
                          {t.deadline ? `Due ${t.deadline}` : "No deadline"}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(t._id)}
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
        </>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              Day-Wise Plan &middot; {dateStr}
            </h2>
            <p className="text-xs text-slate-500">
              {dayTasks.filter((t) => t.done).length} of {dayTasks.length} tasks completed
            </p>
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
                        onChange={() => onToggleTask(t)}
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
                    <button
                      type="button"
                      onClick={() => onDeleteTask(t._id)}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
