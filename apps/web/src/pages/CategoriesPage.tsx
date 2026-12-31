import { useState } from "react";
import {
  PARTS_META,
  type AnalyticsOverviewDTO,
  type BusinessModelDTO,
  type ModelStatus,
  type PartId
} from "@app/shared";
import { ArrowRight, PlayCircle, Plus } from "lucide-react";

const SHORT_NAMES: Record<PartId, string> = {
  "part-1": "Services",
  "part-2": "Products",
  "part-3": "Ecosystem",
  "part-4": "Foundations",
  custom: "Custom"
};

interface Props {
  models: BusinessModelDTO[];
  analytics: AnalyticsOverviewDTO | null;
  onOpenModel: (id: string) => void;
  onActivateModel: (id: string) => Promise<void>;
  onNewModel: () => void;
  onStatusChange: (id: string, status: ModelStatus) => Promise<void>;
}

export function CategoriesPage({
  models,
  analytics,
  onOpenModel,
  onActivateModel,
  onNewModel
}: Props) {
  const [selectedCategory, setSelectedCategory] = useState<PartId | "all">("all");

  const summaryMap = new Map(
    (analytics?.modelSummaries ?? []).map((s) => [s.modelId, s])
  );

  const categoryGroups = PARTS_META.map((part) => {
    const items = models
      .filter((m) => m.partId === part.id)
      .sort((a, b) => a.order - b.order);
    const activeCount = items.filter(
      (m) => m.status === "active" || m.status === "exploring"
    ).length;
    const avgProgress = items.length
      ? Math.round(
          items.reduce(
            (sum, m) => sum + (summaryMap.get(m._id)?.progress ?? 0),
            0
          ) / items.length
        )
      : 0;
    const totalTasks = items.reduce(
      (sum, m) => sum + (summaryMap.get(m._id)?.totalTasks ?? 0),
      0
    );
    const doneTasks = items.reduce(
      (sum, m) => sum + (summaryMap.get(m._id)?.doneTasks ?? 0),
      0
    );

    return {
      part,
      items,
      activeCount,
      avgProgress,
      totalTasks,
      doneTasks
    };
  }).filter((g) => g.part.id !== "custom" || g.items.length > 0);

  const visibleGroups =
    selectedCategory === "all"
      ? categoryGroups
      : categoryGroups.filter((g) => g.part.id === selectedCategory);

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <section className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#161618]">
            Categories Overview
          </h1>
          <p className="text-xs text-[#8e8e93] mt-0.5">
            Explore all {categoryGroups.length} categories and every business model grouped sequentially inside each category
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedCategory !== "all" && (
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className="px-3.5 py-2 rounded-full border border-[#e5e5e5] bg-white text-xs font-semibold text-[#161618] hover:border-[#161618]"
            >
              Show All Categories
            </button>
          )}
          <button
            type="button"
            onClick={onNewModel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#161618] text-white text-xs font-semibold hover:bg-[#27272a]"
          >
            <Plus className="w-3.5 h-3.5" />
            New Model
          </button>
        </div>
      </section>

      {/* Category Summary Selector Cards */}
      <section className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {categoryGroups.map((g) => {
          const isSelected = selectedCategory === g.part.id;
          return (
            <button
              key={g.part.id}
              type="button"
              onClick={() =>
                setSelectedCategory(isSelected ? "all" : g.part.id)
              }
              className={`text-left rounded-2xl border p-4 transition-all flex flex-col justify-between gap-3 ${
                isSelected
                  ? "border-[#111317] bg-[#f2f4f7] shadow-xs"
                  : "border-[#e6eaf0] bg-white hover:border-[#111317]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[#161618]">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: g.part.color }}
                  />
                  {SHORT_NAMES[g.part.id]}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#f4f5f3] text-[11px] font-bold text-[#161618] tabular-nums">
                  {g.items.length}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#8e8e93]">
                    {g.activeCount} active &middot; {g.doneTasks}/{g.totalTasks} tasks
                  </span>
                  <span className="font-bold text-[#161618] tabular-nums">
                    {g.avgProgress}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#eceeed] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${g.avgProgress}%`,
                      backgroundColor: g.part.color
                    }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Separated Category Sections with All Models Underneath */}
      <div className="space-y-5">
        {visibleGroups.map((g) => (
          <section
            key={g.part.id}
            className="bento-card p-5 space-y-4"
          >
            {/* Category Section Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#eaeaea]">
              <div className="space-y-1 max-w-3xl">
                <div className="inline-flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: g.part.color }}
                  />
                  <h2 className="text-sm sm:text-base font-bold text-[#161618]">
                    {g.part.label}
                  </h2>
                </div>
                {g.part.intro && (
                  <p className="text-xs text-[#71717a] italic">
                    {g.part.intro}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-3 py-1 rounded-full bg-white border border-[#e5e5e5] font-semibold text-[#161618] tabular-nums">
                  {g.items.length} models
                </span>
                <span className="px-3 py-1 rounded-full bg-[#111317] font-bold text-white tabular-nums">
                  {g.avgProgress}% avg
                </span>
              </div>
            </div>

            {/* Models Ordered Sequentially Under This Category */}
            {g.items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#dcdcdc] bg-white p-6 text-center text-xs text-[#8e8e93]">
                No models in this category yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {g.items.map((m) => {
                  const sum = summaryMap.get(m._id);
                  const progress = sum?.progress ?? 0;
                  const done = sum?.doneTasks ?? 0;
                  const total = sum?.totalTasks ?? 0;
                  const resultsCount = sum?.resultsCount ?? 0;
                  const isBacklog =
                    m.status === "not-started" || m.status === "paused";

                  return (
                    <article
                      key={m._id}
                      onClick={() => onOpenModel(m._id)}
                      className="group rounded-2xl border border-[#eaeaea] bg-white hover:border-[#161618] hover:shadow-xs transition-all cursor-pointer p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold"
                            style={{ color: g.part.color }}
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: g.part.color }}
                            />
                            {m.code}
                          </span>

                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                              isBacklog
                                ? "bg-[#f2f4f7] text-[#64748b]"
                                : "bg-[#e8f2ff] text-[#1371f4]"
                            }`}
                          >
                            {isBacklog
                              ? "Backlog"
                              : m.status.replace("-", " ")}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-sm font-bold text-[#161618] leading-snug mb-1">
                            {m.title}
                          </h3>
                          <p className="text-xs text-[#71717a] leading-relaxed line-clamp-2">
                            {m.what}
                          </p>
                        </div>

                        <div className="space-y-1 pt-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-[#8e8e93]">Progress</span>
                            <span className="font-semibold text-[#161618] tabular-nums">
                              {progress}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#ededed] overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${progress}%`,
                                backgroundColor: g.part.color
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-[#f4f4f5] flex items-center justify-between text-xs">
                        <span className="text-[#8e8e93] tabular-nums">
                          {done}/{total} tasks &middot; {resultsCount} results
                        </span>

                        {isBacklog ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void onActivateModel(m._id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#161618] text-white text-[11px] font-semibold hover:bg-[#27272a]"
                          >
                            <PlayCircle className="w-3 h-3" />
                            Activate
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-blue-600">
                            Open Plan
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
