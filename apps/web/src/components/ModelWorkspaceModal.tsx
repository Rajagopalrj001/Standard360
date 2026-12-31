import { useState, type FormEvent } from "react";
import {
  addDays,
  PARTS_META,
  todayStr,
  type BusinessModelDTO,
  type ResultLogDTO,
  type TaskCadence,
  type TaskDTO,
  type TaskPriority
} from "@app/shared";
import { X, Trash2, Edit3, Plus } from "lucide-react";

interface Props {
  model: BusinessModelDTO;
  tasks: TaskDTO[];
  results: ResultLogDTO[];
  progress: number;
  onClose: () => void;
  onEditModel: () => void;
  onCreateTask: (payload: {
    modelId: string;
    title: string;
    cadence: TaskCadence;
    date: string;
    deadline: string;
    priority: TaskPriority;
  }) => Promise<void>;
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

export function ModelWorkspaceModal({
  model,
  tasks,
  results,
  progress,
  onClose,
  onEditModel,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onCreateResult,
  onDeleteResult
}: Props) {
  const [subTab, setSubTab] = useState<"tasks" | "results" | "details">("tasks");
  const [taskTitle, setTaskTitle] = useState("");
  const [cadence, setCadence] = useState<TaskCadence>("weekly");
  const [date, setDate] = useState(todayStr());
  const [deadline, setDeadline] = useState(addDays(todayStr(), 4));

  const [metric, setMetric] = useState("");
  const [resDate, setResDate] = useState(todayStr());
  const [outcome, setOutcome] = useState("");

  const part = PARTS_META.find((p) => p.id === model.partId) ?? PARTS_META[4];
  const today = todayStr();

  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await onCreateTask({
      modelId: model._id,
      title: taskTitle.trim(),
      cadence,
      date,
      deadline,
      priority: "medium"
    });
    setTaskTitle("");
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono font-bold mb-1" style={{ color: part.color }}>
              <span>{model.code}</span>
              <span>&middot; {part.label}</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              {model.title}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onEditModel}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:border-blue-500"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress + Sub-tabs */}
        <div className="px-5 py-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-[200px]">
            <div className="flex-1 h-2.5 rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${progress}%`, backgroundColor: part.color }}
              />
            </div>
            <span className="text-xs font-mono font-bold text-slate-900">{progress}%</span>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
            {(["tasks", "results", "details"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSubTab(t)}
                className={`px-3 py-1 rounded-md font-medium capitalize transition-colors ${
                  subTab === t
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t === "tasks"
                  ? `Tasks (${tasks.length})`
                  : t === "results"
                  ? `Results (${results.length})`
                  : "Details"}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {subTab === "tasks" && (
            <>
              <form
                onSubmit={handleAddTask}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3"
              >
                <div className="text-xs font-bold text-slate-800">
                  Assign New Weekly or Day-Wise Task
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <input
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Task title (e.g., Ship MVP landing page)"
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  <label className="flex flex-col gap-1 text-slate-600">
                    Cadence
                    <select
                      value={cadence}
                      onChange={(e) => setCadence(e.target.value as TaskCadence)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                    >
                      <option value="weekly">Weekly Task</option>
                      <option value="daily">Day-Wise Task</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-slate-600">
                    Scheduled Date
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-slate-600">
                    Deadline
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                    />
                  </label>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Task
                    </button>
                  </div>
                </div>
              </form>

              <div className="space-y-2">
                {tasks.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">
                    No tasks assigned to this model yet.
                  </p>
                ) : (
                  tasks.map((t) => {
                    const isOverdue = !t.done && t.deadline && t.deadline < today;
                    return (
                      <div
                        key={t._id}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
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
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 uppercase font-mono">
                                {t.cadence}
                              </span>
                              <span className="font-mono">{t.weekKey}</span>
                              <span>Plan: {t.date}</span>
                            </div>
                          </div>
                        </label>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span
                            className={`font-medium ${
                              t.done
                                ? "text-emerald-600"
                                : isOverdue
                                ? "text-red-600"
                                : "text-slate-500"
                            }`}
                          >
                            {t.done
                              ? "Done"
                              : t.deadline
                              ? isOverdue
                                ? `Overdue (${t.deadline})`
                                : `Due ${t.deadline}`
                              : "No deadline"}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(t._id)}
                            className="text-slate-400 hover:text-red-600 p-1"
                            title="Delete task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {subTab === "results" && (
            <>
              <form
                onSubmit={handleAddResult}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3 text-xs"
              >
                <div className="font-bold text-slate-800">
                  Log Result / Outcome for This Model
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    value={metric}
                    onChange={(e) => setMetric(e.target.value)}
                    placeholder="Key Result / Metric (e.g., First 2 clients, $800 revenue)"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                  <input
                    type="date"
                    required
                    value={resDate}
                    onChange={(e) => setResDate(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                  <textarea
                    required
                    rows={2}
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                    placeholder="Describe what worked, user feedback, and measurable outcome..."
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
                >
                  + Log Result
                </button>
              </form>

              <div className="space-y-2.5">
                {results.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">
                    No results logged yet.
                  </p>
                ) : (
                  results.map((r) => (
                    <div
                      key={r._id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-slate-900">{r.metric}</span>
                          <span className="font-mono text-slate-500">{r.date}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {r.outcome}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteResult(r._id)}
                        className="text-slate-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {subTab === "details" && (
            <div className="space-y-3 text-sm leading-relaxed">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-mono font-bold uppercase mb-1" style={{ color: part.color }}>
                  What
                </div>
                <p className="text-slate-800">{model.what}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-mono font-bold uppercase text-slate-500 mb-1">
                  Which
                </div>
                <p className="text-slate-800">{model.which}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-mono font-bold uppercase text-blue-600 mb-1">
                  How
                </div>
                <p className="text-slate-800">{model.how}</p>
              </div>
              {model.goalNote && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <div className="text-xs font-mono font-bold uppercase text-emerald-700 mb-1">
                    Personal Goal / Target Notes
                  </div>
                  <p className="text-slate-800">{model.goalNote}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
