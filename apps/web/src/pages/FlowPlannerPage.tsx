import { useState } from "react";
import {
  PARTS_META,
  type BusinessModelDTO,
  type SubtaskItem,
  type TaskDTO
} from "@app/shared";
import { ArrowRight, Plus } from "lucide-react";
import { ModelFlowCanvas } from "../components/ModelFlowCanvas";

interface Props {
  models: BusinessModelDTO[];
  tasks: TaskDTO[];
  onAddModel: () => void;
  onOpenModel: (id: string) => void;
  onCreateStepTask: (payload: {
    modelId: string;
    title: string;
    flowNodeId: string;
    flowNodeTitle: string;
  }) => Promise<void>;
  onToggleTask: (task: TaskDTO) => Promise<void>;
  onUpdateSubtasks: (taskId: string, subtasks: SubtaskItem[]) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onGoToKanban: () => void;
  onNotify?: (title: string, subtitle?: string) => void;
}

export function FlowPlannerPage({
  models,
  tasks,
  onAddModel,
  onOpenModel,
  onCreateStepTask,
  onToggleTask,
  onUpdateSubtasks,
  onDeleteTask,
  onGoToKanban,
  onNotify
}: Props) {
  const [selectedModelId, setSelectedModelId] = useState<string>(
    models[0]?._id ?? ""
  );

  const activeModel =
    models.find((m) => m._id === selectedModelId) ?? models[0] ?? null;

  if (!activeModel) {
    return (
      <div className="bento-card p-12 text-center space-y-3">
        <div className="text-sm font-bold text-[#111317]">
          No business models in this pillar yet
        </div>
        <button
          type="button"
          onClick={onAddModel}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111317] text-white text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5" />
          Create First Model
        </button>
      </div>
    );
  }

  const part =
    PARTS_META.find((p) => p.id === activeModel.partId) ?? PARTS_META[4];
  const modelTasks = tasks.filter((t) => t.modelId === activeModel._id);

  return (
    <div className="space-y-4">
      {/* Header + Dedicated Model Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111317]">
            Model Flow Diagrams
          </h1>
          <p className="text-xs text-[#64748b] mt-0.5">
            Click any flow step to open its Step Workspace Drawer, manage tasks &amp; sub-tasks, and track live progress
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full border border-[#e6eaf0] bg-white">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: part.color }}
            />
            <select
              value={activeModel._id}
              onChange={(e) => setSelectedModelId(e.target.value)}
              aria-label="Select business model flow"
              className="text-xs font-semibold text-[#111317] bg-transparent focus:outline-none cursor-pointer max-w-[260px] truncate"
            >
              {models.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.code} &mdash; {m.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onOpenModel(activeModel._id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111317] text-white text-xs font-semibold hover:bg-[#27272a]"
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
        tasks={modelTasks}
        onCreateStepTask={async ({ title, flowNodeId, flowNodeTitle }) => {
          await onCreateStepTask({
            modelId: activeModel._id,
            title,
            flowNodeId,
            flowNodeTitle
          });
        }}
        onToggleTask={onToggleTask}
        onUpdateSubtasks={onUpdateSubtasks}
        onDeleteTask={onDeleteTask}
        onViewInKanban={onGoToKanban}
        onNotify={onNotify}
      />
    </div>
  );
}
