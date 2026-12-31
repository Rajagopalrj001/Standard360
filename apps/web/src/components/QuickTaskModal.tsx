import { useState, type FormEvent } from "react";
import {
  addDays,
  todayStr,
  type BusinessModelDTO,
  type TaskCadence,
  type TaskPriority,
  type TaskStage
} from "@app/shared";
import { X } from "lucide-react";

const STAGES: Array<{ id: TaskStage; label: string }> = [
  { id: "backlog", label: "Backlog" },
  { id: "this-week", label: "This Week" },
  { id: "in-progress", label: "In Progress" },
  { id: "review", label: "Review" },
  { id: "done", label: "Done" }
];

interface Props {
  models: BusinessModelDTO[];
  defaultModelId?: string;
  defaultDate?: string;
  defaultStage?: TaskStage;
  onClose: () => void;
  onSubmit: (payload: {
    modelId: string;
    title: string;
    stage: TaskStage;
    cadence: TaskCadence;
    date: string;
    deadline: string;
    priority: TaskPriority;
  }) => Promise<void>;
}

export function QuickTaskModal({
  models,
  defaultModelId,
  defaultDate,
  defaultStage,
  onClose,
  onSubmit
}: Props) {
  const baseDate = defaultDate || todayStr();
  const [modelId, setModelId] = useState(defaultModelId || models[0]?._id || "");
  const [title, setTitle] = useState("");
  const [stage, setStage] = useState<TaskStage>(defaultStage ?? "this-week");
  const [cadence, setCadence] = useState<TaskCadence>("weekly");
  const [date, setDate] = useState(baseDate);
  const [deadline, setDeadline] = useState(addDays(baseDate, 3));
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!modelId || !title.trim()) return;
    setSaving(true);
    try {
      await onSubmit({
        modelId,
        title: title.trim(),
        stage,
        cadence,
        date,
        deadline,
        priority
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Assign Weekly / Day-Wise Task
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          <label className="flex flex-col gap-1 font-medium text-slate-700">
            Business Model *
            <select
              required
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
            >
              {models.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.title}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 font-medium text-slate-700">
            Task Description *
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ship landing page & collect 5 user interviews"
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1 font-medium text-slate-700">
              Kanban Column
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as TaskStage)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
              >
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 font-medium text-slate-700">
              Cadence
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value as TaskCadence)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
              >
                <option value="weekly">Weekly Task</option>
                <option value="daily">Day-Wise Task</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 font-medium text-slate-700">
              Priority
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 font-medium text-slate-700">
              Scheduled Date
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
              />
            </label>
            <label className="flex flex-col gap-1 font-medium text-slate-700">
              Deadline
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
              />
            </label>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Assigning..." : "Assign Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
