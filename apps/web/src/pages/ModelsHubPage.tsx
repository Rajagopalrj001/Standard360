import { useState } from "react";
import {
  PARTS_META,
  type AnalyticsOverviewDTO,
  type BusinessModelDTO,
  type ModelStatus,
  type PartId
} from "@app/shared";
import { ArrowRight, Plus, Search } from "lucide-react";

const STATUSES: Array<{ id: ModelStatus; label: string }> = [
  { id: "not-started", label: "Not Started" },
  { id: "exploring", label: "Exploring" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "paused", label: "Paused" }
];

const SHORT_CATEGORY_LABELS: Record<PartId, string> = {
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
  onEditModel: (model: BusinessModelDTO) => void;
  onNewModel: () => void;
  onStatusChange: (id: string, status: ModelStatus) => Promise<void>;
}

export function ModelsHubPage({
  models,
  analytics,
  onOpenModel,
  onEditModel,
  onNewModel,
  onStatusChange
}: Props) {
  const [partFilter, setPartFilter] = useState<PartId | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ModelStatus | "all">("all");
  const [search, setSearch] = useState("");

  const summaryMap = new Map(
    (analytics?.modelSummaries ?? []).map((s) => [s.modelId, s])
  );

  const q = search.trim().toLowerCase();
  const filtered = models.filter((m) => {
    if (partFilter !== "all" && m.partId !== partFilter) return false;
    if (statusFilter !== "all" && m.status !== statusFilter) return false;
    if (q) {
      return (
        m.title.toLowerCase().includes(q) ||
        m.what.toLowerCase().includes(q) ||
        m.which.toLowerCase().includes(q) ||
        m.how.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const kpis = analytics?.kpis;
  const distinctCategories = new Set(models.map((m) => m.partId)).size;

  return (
    <div className="space-y-5">
      {/* Top Header Row: Title + Search + Status + New Model */}
      <section className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#161618]">
            Models Catalogue
          </h1>
          <p className="text-xs text-[#8e8e93] mt-0.5">
            {models.length} models across {distinctCategories}{" "}
            {distinctCategories === 1 ? "category" : "categories"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#9ca3af] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search models..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#e5e5e5] bg-white text-xs text-[#161618] placeholder:text-[#9ca3af] focus:outline-none focus:border-[#161618]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as ModelStatus | "all")
            }
            aria-label="Filter by status"
            className="px-3 py-2 rounded-xl border border-[#e5e5e5] bg-white text-xs font-medium text-[#161618] focus:outline-none focus:border-[#161618]"
          >
            <option value="all">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onNewModel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#161618] text-white text-xs font-semibold hover:bg-[#27272a] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Model</span>
          </button>
        </div>
      </section>

      {/* 5 Minimalist KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-[#eaeaea] bg-white px-4 py-3.5">
          <div className="text-xs text-[#8e8e93] mb-1">Active</div>
          <div className="text-lg font-bold text-[#161618] tabular-nums">
            {kpis?.activeModels ?? 0}/{kpis?.totalModels ?? models.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[#eaeaea] bg-white px-4 py-3.5">
          <div className="text-xs text-[#8e8e93] mb-1">Tasks</div>
          <div className="text-lg font-bold text-[#161618] tabular-nums">
            {kpis?.doneTasks ?? 0}/{kpis?.totalTasks ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border border-[#eaeaea] bg-white px-4 py-3.5">
          <div className="text-xs text-[#8e8e93] mb-1">This Week</div>
          <div className="text-lg font-bold text-[#161618] tabular-nums">
            {kpis?.thisWeekDone ?? 0}/{kpis?.thisWeekTasks ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border border-[#eaeaea] bg-white px-4 py-3.5">
          <div className="text-xs text-[#8e8e93] mb-1">Overdue</div>
          <div
            className={`text-lg font-bold tabular-nums ${
              (kpis?.overdueTasks ?? 0) > 0 ? "text-red-600" : "text-[#161618]"
            }`}
          >
            {kpis?.overdueTasks ?? 0}
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-[#eaeaea] bg-white px-4 py-3.5">
          <div className="text-xs text-[#8e8e93] mb-1">Results</div>
          <div className="text-lg font-bold text-[#161618] tabular-nums">
            {kpis?.totalResults ?? 0}
          </div>
        </div>
      </section>

      {/* Category Filter Pills (Horizontal Scroll on Mobile, Wrap on Desktop) */}
      <section className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
        <button
          type="button"
          onClick={() => setPartFilter("all")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
            partFilter === "all"
              ? "bg-[#111317] text-white"
              : "bg-white border border-[#e6eaf0] text-[#64748b] hover:border-[#111317]"
          }`}
        >
          All ({models.length})
        </button>

        {PARTS_META.map((p) => {
          const count = models.filter((m) => m.partId === p.id).length;
          if (p.id === "custom" && count === 0) return null;
          const active = partFilter === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPartFilter(p.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#111317] text-white"
                  : "bg-white border border-[#e6eaf0] text-[#111317] hover:border-[#111317]"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              <span>
                {SHORT_CATEGORY_LABELS[p.id]} ({count})
              </span>
            </button>
          );
        })}
      </section>

      {/* 3-Column Clean White Model Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-[#eaeaea] bg-white p-10 text-center text-xs text-[#8e8e93]">
            No models match your current filter. Click{" "}
            <strong className="text-[#161618]">+ New Model</strong> to create one.
          </div>
        ) : (
          filtered.map((m) => {
            const part =
              PARTS_META.find((p) => p.id === m.partId) ?? PARTS_META[4];
            const sum = summaryMap.get(m._id);
            const progress = sum?.progress ?? 0;
            const done = sum?.doneTasks ?? 0;
            const total = sum?.totalTasks ?? 0;
            const resultsCount = sum?.resultsCount ?? 0;

            return (
              <article
                key={m._id}
                onClick={() => onOpenModel(m._id)}
                className="group rounded-2xl border border-[#eaeaea] bg-white hover:border-[#161618] hover:shadow-[0_10px_28px_-14px_rgba(0,0,0,0.12)] transition-all cursor-pointer p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  {/* Top Meta Row: Dot + Code · Category | Status Pill */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-[11px] text-[#8e8e93] font-medium min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: part.color }}
                      />
                      <span className="font-mono font-semibold text-[#71717a]">
                        {m.code}
                      </span>
                      <span>&middot;</span>
                      <span className="truncate">
                        {SHORT_CATEGORY_LABELS[m.partId]}
                      </span>
                    </div>

                    <select
                      value={m.status}
                      aria-label="Model status"
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        void onStatusChange(m._id, e.target.value as ModelStatus)
                      }
                      className="shrink-0 px-2.5 py-1 rounded-full border border-[#eaeaea] bg-[#f7f7f7] text-[11px] font-medium text-[#52525b] hover:border-[#161618] focus:outline-none cursor-pointer"
                    >
                      {STATUSES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Title & What */}
                  <div>
                    <h3 className="text-sm font-bold text-[#161618] leading-snug mb-1">
                      {m.title}
                    </h3>
                    <p className="text-xs text-[#71717a] leading-relaxed line-clamp-2">
                      {m.what}
                    </p>
                  </div>

                  {/* Progress Row */}
                  <div className="pt-1 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[#52525b]">Progress</span>
                      <span className="font-semibold text-[#161618] tabular-nums">
                        {progress}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#ededed] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${progress}%`,
                          backgroundColor: progress > 0 ? part.color : "#161618"
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Row */}
                <div className="pt-3 border-t border-[#f1f1f1] flex items-center justify-between gap-2 text-xs">
                  <div className="text-[#8e8e93] tabular-nums">
                    <strong className="font-semibold text-[#161618]">
                      {done}/{total}
                    </strong>{" "}
                    tasks &middot;{" "}
                    <strong className="font-semibold text-[#161618]">
                      {resultsCount}
                    </strong>{" "}
                    results
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditModel(m);
                      }}
                      className="text-[#8e8e93] hover:text-[#161618] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                    >
                      Edit
                    </button>
                    <span className="inline-flex items-center gap-1 font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                      Open
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
