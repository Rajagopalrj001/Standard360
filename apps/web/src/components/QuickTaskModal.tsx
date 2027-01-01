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
  { id: "this-week", label: "To Do" },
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
  const [stage, setStage] = useState<TaskStage>(defaultStage ?? "backlog");
  const [cadence, setCadence] = useState<TaskCadence>("weekly");
  const [date, setDate] = useState(baseDate);
  const [deadline, setDeadline] = useState(addDays(baseDate, 3));
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!modelId) {
      setFormError("Please select a business model.");
      return;
    }
    if (!title.trim()) {
      setFormError("Please enter a task description.");
      return;
    }
    setFormError(null);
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
      className="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel bg-white border-l border-[#e6eaf0] shadow-2xl w-full max-w-md h-full flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#f1f5f9] bg-[#f8fafc] flex items-center justify-between shrink-0">
          <h2 className="text-sm font-bold text-[#111317]">
            Assign Weekly / Day-Wise Task
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#64748b] hover:bg-[#e6eaf0]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          noValidate
          onSubmit={handleSubmit}
          className="p-6 flex-1 overflow-y-auto space-y-3.5 text-xs"
        >
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
              {formError}
            </div>
          )}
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

          <div className="pt-3 border-t border-[#f1f5f9] flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-[#e6eaf0] bg-white font-semibold text-[#64748b]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-full bg-[#111317] text-white font-semibold hover:bg-[#27272a] disabled:opacity-50"
            >
              {saving ? "Assigning..." : "Assign Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
