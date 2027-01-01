import { useState, type FormEvent } from "react";
import {
  CATEGORY_PREFIX,
  PARTS_META,
  type BusinessModelDTO,
  type ModelStatus,
  type PartId
} from "@app/shared";
import { X, Trash2 } from "lucide-react";
import { ConfirmPopover } from "./ConfirmPopover";

const STATUSES: Array<{ id: ModelStatus; label: string }> = [
  { id: "not-started", label: "Not Started" },
  { id: "exploring", label: "Exploring" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "paused", label: "Paused" }
];

interface Props {
  existing?: BusinessModelDTO | null;
  allModels: BusinessModelDTO[];
  onClose: () => void;
  onSubmit: (payload: {
    partId: PartId;
    code: string;
    title: string;
    status: ModelStatus;
    what: string;
    which: string;
    how: string;
    goalNote: string;
  }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

function getNextCodeForCategory(
  allModels: BusinessModelDTO[],
  partId: PartId
): string {
  const count = allModels.filter((m) => m.partId === partId).length;
  const prefix = CATEGORY_PREFIX[partId] ?? "CST";
  return `${prefix}-${String(count + 1).padStart(2, "0")}`;
}

export function ModelFormModal({
  existing,
  allModels,
  onClose,
  onSubmit,
  onDelete
}: Props) {
  const initialPart: PartId = existing?.partId ?? "part-1";
  const [title, setTitle] = useState(existing?.title ?? "");
  const [partId, setPartId] = useState<PartId>(initialPart);
  const [code, setCode] = useState(
    existing?.code ?? getNextCodeForCategory(allModels, initialPart)
  );
  const [status, setStatus] = useState<ModelStatus>(existing?.status ?? "not-started");
  const [what, setWhat] = useState(existing?.what ?? "");
  const [which, setWhich] = useState(existing?.which ?? "");
  const [how, setHow] = useState(existing?.how ?? "");
  const [goalNote, setGoalNote] = useState(existing?.goalNote ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        partId,
        code: code.trim() || "MOD",
        title: title.trim(),
        status,
        what: what.trim(),
        which: which.trim(),
        how: how.trim(),
        goalNote: goalNote.trim()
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
      <div className="drawer-panel bg-white border-l border-[#e6eaf0] shadow-2xl w-full max-w-lg h-full flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#f1f5f9] bg-[#f8fafc] flex items-center justify-between shrink-0">
          <h2 className="text-sm font-bold text-[#111317]">
            {existing ? "Edit Business Model" : "Create New Business Model"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#64748b] hover:bg-[#e6eaf0] hover:text-[#111317]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex-1 overflow-y-auto space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="sm:col-span-2 flex flex-col gap-1 font-medium text-slate-700">
              Model Title *
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., AI Workflow Automation Agency"
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </label>
            <label className="flex flex-col gap-1 font-medium text-slate-700">
              Code
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 font-medium text-slate-700">
              Category / Part
              <select
                value={partId}
                onChange={(e) => {
                  const nextPart = e.target.value as PartId;
                  setPartId(nextPart);
                  if (!existing) {
                    setCode(getNextCodeForCategory(allModels, nextPart));
                  }
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {PARTS_META.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 font-medium text-slate-700">
              Status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ModelStatus)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1 font-medium text-slate-700">
            What (Description) *
            <textarea
              required
              rows={2}
              value={what}
              onChange={(e) => setWhat(e.target.value)}
              placeholder="What this model delivers..."
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </label>

          <label className="flex flex-col gap-1 font-medium text-slate-700">
            Which (Target Audience / Market)
            <textarea
              rows={2}
              value={which}
              onChange={(e) => setWhich(e.target.value)}
              placeholder="Who this serves..."
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </label>

          <label className="flex flex-col gap-1 font-medium text-slate-700">
            How (Execution Plan)
            <textarea
              rows={2}
              value={how}
              onChange={(e) => setHow(e.target.value)}
              placeholder="How you build, distribute, and monetise..."
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </label>

          <label className="flex flex-col gap-1 font-medium text-slate-700">
            Personal Goal / Target Notes
            <textarea
              rows={2}
              value={goalNote}
              onChange={(e) => setGoalNote(e.target.value)}
              placeholder="Target milestone, revenue goal, or launch target..."
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </label>

          <div className="pt-2 flex items-center justify-between gap-2">
            {existing && onDelete ? (
              <ConfirmPopover
                message="Delete this business model?"
                align="left"
                onConfirm={async () => {
                  await onDelete(existing._id);
                  onClose();
                }}
              >
                {({ toggle }) => (
                  <button
                    type="button"
                    onClick={toggle}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Model
                  </button>
                )}
              </ConfirmPopover>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-full bg-[#111317] text-white font-semibold hover:bg-[#27272a] disabled:opacity-50"
            >
              {saving ? "Saving..." : existing ? "Save Changes" : "Create Model"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
