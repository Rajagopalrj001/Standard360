import { useState } from "react";
import {
  PARTS_META,
  type BusinessModelDTO
} from "@app/shared";
import { ArrowRight, Plus } from "lucide-react";
import { ModelFlowCanvas } from "../components/ModelFlowCanvas";

interface Props {
  models: BusinessModelDTO[];
  onAddModel: () => void;
  onOpenModel: (id: string) => void;
  onCreateTaskFromStep: (
    modelId: string,
    stepTitle: string
  ) => Promise<void>;
}

export function FlowPlannerPage({
  models,
  onAddModel,
  onOpenModel,
  onCreateTaskFromStep
}: Props) {
  const [selectedModelId, setSelectedModelId] = useState<string>(
    models[0]?._id ?? ""
  );

  const activeModel =
    models.find((m) => m._id === selectedModelId) ?? models[0] ?? null;

  if (!activeModel) {
    return (
      <div className="bento-card p-12 text-center space-y-3">
        <div className="text-sm font-bold text-[#161618]">
          No business models in this plan yet
        </div>
        <button
          type="button"
          onClick={onAddModel}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#161618] text-white text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5" />
          Create First Model
        </button>
      </div>
    );
  }

  const part =
    PARTS_META.find((p) => p.id === activeModel.partId) ?? PARTS_META[4];

  return (
    <div className="space-y-4">
      {/* Header + Dedicated Model Selector (1 Model Flow at a Time!) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#161618]">
            Model Flow Diagrams
          </h1>
          <p className="text-xs text-[#8e8e93] mt-0.5">
            Each business model has its own dedicated, pre-connected flow diagram based on your ideas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full border border-[#e5e5e5] bg-white">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: part.color }}
            />
            <select
              value={activeModel._id}
              onChange={(e) => setSelectedModelId(e.target.value)}
              aria-label="Select business model flow"
              className="text-xs font-semibold text-[#161618] bg-transparent focus:outline-none cursor-pointer max-w-[260px] truncate"
            >
              {models.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.code} — {m.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onOpenModel(activeModel._id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1371f4] text-white text-xs font-semibold hover:bg-[#0d5fd6]"
          >
            Open Project Plan
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Dedicated Flow Diagram for the Selected Model */}
      <ModelFlowCanvas
        key={activeModel._id}
        model={activeModel}
        onCreateTaskFromStep={async (stepTitle) => {
          await onCreateTaskFromStep(activeModel._id, stepTitle);
        }}
      />
    </div>
  );
}
