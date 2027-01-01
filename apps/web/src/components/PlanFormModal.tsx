import { useState, type FormEvent } from "react";
import type { ProjectDomain } from "@app/shared";
import { X } from "lucide-react";

const DOMAINS: Array<{
  id: ProjectDomain;
  label: string;
  color: string;
  placeholderTitle: string;
  hasStarter: boolean;
}> = [
  {
    id: "business",
    label: "Business",
    color: "#2563eb",
    placeholderTitle: "e.g., Business — SaaS & Agency",
    hasStarter: false
  },
  {
    id: "career",
    label: "Job & Career",
    color: "#7c3aed",
    placeholderTitle: "e.g., Job & Career Growth",
    hasStarter: true
  },
  {
    id: "health",
    label: "Personal Health",
    color: "#059669",
    placeholderTitle: "e.g., Personal Health & Fitness",
    hasStarter: true
  },
  {
    id: "learning",
    label: "Learning & Skills",
    color: "#d97706",
    placeholderTitle: "e.g., AI & System Design Mastery",
    hasStarter: false
  },
  {
    id: "finance",
    label: "Finance & Wealth",
    color: "#0d9488",
    placeholderTitle: "e.g., Personal Finance Plan",
    hasStarter: false
  },
  {
    id: "personal",
    label: "Personal Pillar",
    color: "#db2777",
    placeholderTitle: "e.g., Personal Life Goals",
    hasStarter: false
  }
];

interface Props {
  defaultDomain?: ProjectDomain;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    domain: ProjectDomain;
    color: string;
    description: string;
    vision: string;
    targetModelCount: number;
    seedStarter: boolean;
  }) => Promise<void>;
}

export function PlanFormModal({ defaultDomain, onClose, onSubmit }: Props) {
  const initial =
    DOMAINS.find((d) => d.id === defaultDomain) ?? DOMAINS[1];

  const [domain, setDomain] = useState<ProjectDomain>(initial.id);
  const [color, setColor] = useState(initial.color);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [vision, setVision] = useState("");
  const [targetModelCount, setTargetModelCount] = useState(6);
  const [seedStarter, setSeedStarter] = useState(initial.hasStarter);
  const [saving, setSaving] = useState(false);

  const selectedDomainMeta =
    DOMAINS.find((d) => d.id === domain) ?? DOMAINS[0];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        domain,
        color,
        description: description.trim(),
        vision: vision.trim(),
        targetModelCount,
        seedStarter: selectedDomainMeta.hasStarter ? seedStarter : false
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
          <div>
            <h2 className="text-sm font-bold text-[#111317]">
              Create New Pillar
            </h2>
            <p className="text-[11px] text-[#64748b]">
              Business, Job &amp; Career, Personal Health, Learning, or any 360° life pillar
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#64748b] hover:bg-[#e6eaf0]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex-1 overflow-y-auto flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-4">
          {/* Domain Selector Pills */}
          <div className="space-y-1.5">
            <div className="font-semibold text-[#161618]">Pillar Domain</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DOMAINS.map((d) => {
                const active = domain === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setDomain(d.id);
                      setColor(d.color);
                      setSeedStarter(d.hasStarter);
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-left font-semibold transition-all ${
                      active
                        ? "border-[#1371f4] bg-[#e8f2ff] text-[#122b6d]"
                        : "border-[#e6eaf0] bg-white text-[#64748b] hover:border-[#1371f4]"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="truncate">{d.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex flex-col gap-1 font-semibold text-[#161618]">
            Pillar Name *
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={selectedDomainMeta.placeholderTitle}
              className="px-3.5 py-2.5 rounded-xl border border-[#e5e5e5] bg-white text-[#161618] font-normal focus:outline-none focus:border-[#161618]"
            />
          </label>

          <label className="flex flex-col gap-1 font-semibold text-[#161618]">
            Short Description
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What are you planning and tracking in this pillar?"
              className="px-3.5 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618] font-normal focus:outline-none focus:border-[#161618]"
            />
          </label>

          <label className="flex flex-col gap-1 font-semibold text-[#161618]">
            Vision / Target Outcome
            <textarea
              rows={2}
              value={vision}
              onChange={(e) => setVision(e.target.value)}
              placeholder="What does success look like for this pillar?"
              className="px-3.5 py-2 rounded-xl border border-[#e5e5e5] bg-white text-[#161618] font-normal focus:outline-none focus:border-[#161618]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <label className="flex flex-col gap-1 font-semibold text-[#161618]">
              Target Projects / Models
              <input
                type="number"
                min={1}
                max={100}
                value={targetModelCount}
                onChange={(e) => setTargetModelCount(Number(e.target.value) || 6)}
                className="px-3 py-2 rounded-xl border border-[#e5e5e5] bg-white font-mono text-[#161618] font-normal focus:outline-none focus:border-[#161618]"
              />
            </label>

            {selectedDomainMeta.hasStarter && (
              <label className="flex items-center gap-2 pt-4 cursor-pointer text-[#52525b]">
                <input
                  type="checkbox"
                  checked={seedStarter}
                  onChange={(e) => setSeedStarter(e.target.checked)}
                  className="accent-[#161618]"
                />
                <span>Include starter blueprint models</span>
              </label>
            )}
          </div>

          </div>

          <div className="pt-4 border-t border-[#f1f5f9] flex justify-end gap-2 shrink-0">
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
              {saving ? "Creating..." : "Create Pillar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
