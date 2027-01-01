import { useState } from "react";
import {
  addDays,
  getWeekStartDate,
  PARTS_META,
  todayStr,
  type AnalyticsOverviewDTO,
  type PartId,
  type PlanDTO,
  type TaskDTO
} from "@app/shared";
import {
  ArrowRight,
  Check,
  Plus,
  Search
} from "lucide-react";

interface Props {
  activePlan: PlanDTO | null;
  analytics: AnalyticsOverviewDTO | null;
  tasks: TaskDTO[];
  onOpenModel: (id: string) => void;
  onActivateModel: (modelId: string) => Promise<void>;
  onToggleStar: (modelId: string, nextStarred: boolean) => Promise<void>;
  onToggleTask: (task: TaskDTO) => Promise<void>;
  onNewPlan: () => void;
  onNewModel: () => void;
  onQuickAddTask: () => void;
  onGoToKanban: () => void;
  onGoToFlow: () => void;
}

const CATEGORY_TABS: Array<{ id: PartId; label: string }> = [
  { id: "part-1", label: "Services" },
  { id: "part-2", label: "Products" },
  { id: "part-3", label: "Ecosystem" },
  { id: "part-4", label: "Foundations" },
  { id: "custom", label: "Custom" }
];

const WEEK_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

export function DashboardPage({
  activePlan,
  analytics,
  tasks,
  onOpenModel,
  onActivateModel,
  onToggleTask,
  onNewPlan,
  onNewModel,
  onQuickAddTask,
  onGoToKanban,
  onGoToFlow
}: Props) {
  const [scope, setScope] = useState<"all" | "active" | "parked">("all");
  const [activeCategory, setActiveCategory] = useState<PartId>("part-1");
  const [modelSearch, setModelSearch] = useState("");

  if (!analytics) {
    return (
      <div className="bento-card p-12 text-center text-sm text-[#64748b]">
        Loading Dashboard...
      </div>
    );
  }

  const { kpis, insights, weeklyVelocity, modelSummaries } = analytics;
  const today = todayStr();
  const modelMap = new Map(modelSummaries.map((m) => [m.modelId, m]));

  const activatedModels = modelSummaries.filter(
    (m) =>
      m.status === "active" ||
      m.status === "exploring" ||
      m.status === "completed"
  );
  const parkedModels = modelSummaries.filter(
    (m) => m.status === "not-started" || m.status === "paused"
  );

  const q = modelSearch.trim().toLowerCase();
  const displayedModels = (
    scope === "all"
      ? modelSummaries
      : scope === "active"
      ? activatedModels
      : parkedModels
  ).filter(
    (m) =>
      !q ||
      m.code.toLowerCase().includes(q) ||
      m.title.toLowerCase().includes(q)
  );

  // Today's Focus tasks (top 3 actionable tasks)
  const sortedFocusTasks = [...tasks]
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const score = (t: TaskDTO) => {
        let s = 0;
        if (t.deadline && t.deadline < today) s += 50;
        if (t.date === today || t.deadline === today) s += 40;
        if (t.stage === "in-progress") s += 30;
        if (t.priority === "high") s += 20;
        if (t.stage === "this-week") s += 10;
        return s;
      };
      return score(b) - score(a);
    })
    .slice(0, 3);

  // Live Smart Insight headline
  const stalledModel =
    activatedModels.find((m) => m.doneTasks === 0) ??
    activatedModels.find((m) => m.progress < 25) ??
    null;

  const smartInsightText = stalledModel
    ? `Stalled: ${stalledModel.code} (${stalledModel.doneTasks} tasks done)`
    : kpis.overdueTasks > 0
    ? `${kpis.overdueTasks} overdue task${kpis.overdueTasks > 1 ? "s" : ""} need attention`
    : "All active models are moving smoothly";

  // Structured Velocity Bar Chart data for selected category
  const categoryModels = modelSummaries.filter(
    (m) => m.partId === activeCategory
  );
  const velocityBars =
    categoryModels.length > 0
      ? categoryModels.slice(0, 8).map((m) => ({
          label: m.code,
          pct: m.progress,
          assignedPct: m.totalTasks > 0 && m.progress === 0 ? 12 : m.progress,
          hasDone: m.doneTasks > 0,
          tooltip: `${m.code} · ${m.title}: ${m.doneTasks}/${m.totalTasks} tasks (${m.progress}%)`
        }))
      : weeklyVelocity.map((w) => {
          const pct =
            w.assigned > 0 ? Math.round((w.completed / w.assigned) * 100) : 0;
          return {
            label: w.weekKey.slice(5),
            pct,
            assignedPct: w.assigned > 0 && pct === 0 ? 12 : pct,
            hasDone: w.completed > 0,
            tooltip: `${w.weekKey}: ${w.completed}/${w.assigned} tasks done (${pct}%)`
          };
        });

  // Daily Activity (M-T-W-T-F-S-S)
  const monStr = getWeekStartDate(kpis.thisWeekKey);
  const dailyBars = WEEK_LETTERS.map((letter, idx) => {
    const dayStr = addDays(monStr, idx);
    const count = tasks.filter(
      (t) =>
        t.date === dayStr || t.deadline === dayStr || t.completedAt === dayStr
    ).length;
    return {
      letter,
      count,
      heightPct: count > 0 ? Math.min(100, Math.max(24, count * 28 + 20)) : 0,
      active: count > 0
    };
  });

  // Input vs Output Donut Ring
  const inputPct =
    kpis.totalTasks > 0
      ? Math.round((kpis.doneTasks / kpis.totalTasks) * 100)
      : 0;
  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (inputPct / 100) * ringCircumference;

  // Services / Products active percentage for Card 6
  function getCategoryActiveShare(partId: PartId): number {
    const list = modelSummaries.filter((m) => m.partId === partId);
    if (list.length === 0) return 0;
    const act = list.filter(
      (m) => m.status === "active" || m.status === "exploring" || m.status === "completed"
    ).length;
    return Math.round((act / list.length) * 100);
  }

  const servicesActivePct = getCategoryActiveShare("part-1");
  const productsActivePct = getCategoryActiveShare("part-2");
  const activeRatioPct =
    kpis.totalModels > 0
      ? Math.round((activatedModels.length / kpis.totalModels) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Top Editorial Header Row */}
      <section className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2.5">
          <div>
            <div className="text-xs font-medium text-[#64748b]">
              {activePlan?.title ?? "Standard360"}
            </div>
            <div className="flex items-center gap-2.5">
              <h1 className="fluid-display font-bold text-[#111317] tracking-tight">
                Dashboard
              </h1>
              <span className="w-2.5 h-2.5 rounded-full bg-[#1371f4]" />
            </div>
          </div>
        </div>

        {/* Right Filter Segment + Matte Black New Pillar CTA */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-full border border-[#e6eaf0] bg-[#f8fafc] p-1 text-xs">
            {(
              [
                ["all", "All", modelSummaries.length],
                ["active", "Active", activatedModels.length],
                ["parked", "Parked", parkedModels.length]
              ] as const
            ).map(([id, label, count]) => {
              const isSel = scope === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setScope(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-medium transition-colors ${
                    isSel
                      ? "bg-white text-[#111317] font-semibold shadow-xs"
                      : "text-[#64748b] hover:text-[#111317]"
                  }`}
                >
                  <span>{label}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#f2f4f7] text-[10px] font-bold text-[#111317] tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onNewPlan}
            className="inline-flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full bg-[#111317] text-white text-xs font-semibold hover:bg-[#27272a] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Pillar</span>
            <span className="w-6 h-6 rounded-full bg-white text-[#111317] flex items-center justify-center">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </section>

      {/* BENTO ROW 1: Progress (3) | Velocity (6) | Today's Focus (3) */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
        {/* Card 1: Progress */}
        <div className="bento-card-white md:col-span-1 xl:col-span-3 p-5 flex flex-col justify-between min-h-[248px]">
          <div className="space-y-4">
            <div className="text-sm font-semibold text-[#111317]">Progress</div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111317] tabular-nums">
                {kpis.averageProgress}.0%
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#e8f2ff] text-[#1371f4] text-xs font-bold tabular-nums">
                +{insights.weeklyCompletionRate}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#eef1f6] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1371f4] transition-all"
                style={{ width: `${kpis.averageProgress}%` }}
              />
            </div>
          </div>

          <div className="pt-5">
            <div className="text-[10px] font-bold tracking-wider text-[#64748b] uppercase pb-2.5 border-b border-[#eceef2]">
              Model Completion
            </div>
            <div className="grid grid-cols-2 pt-3">
              <div className="pr-3 border-r border-[#eceef2]">
                <div className="text-2xl font-bold text-[#111317] tabular-nums">
                  {activatedModels.length}
                </div>
                <div className="text-[11px] text-[#64748b] mt-0.5">
                  Active Models
                </div>
              </div>
              <div className="pl-4">
                <div className="text-2xl font-bold text-[#111317] tabular-nums">
                  {kpis.totalResults}
                </div>
                <div className="text-[11px] text-[#64748b] mt-0.5">
                  Logged Results
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Velocity */}
        <div className="bento-card-white md:col-span-2 xl:col-span-6 p-5 flex flex-col justify-between gap-4 min-h-[256px]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="text-sm font-semibold text-[#111317]">Velocity</div>
            <div className="flex items-center gap-6 mx-auto sm:mx-0">
              <div className="pr-6 border-r border-[#eceef2]">
                <div className="text-xl font-bold text-[#111317] tabular-nums">
                  {kpis.doneTasks}
                  <span className="text-base font-normal text-[#94a3b8]">
                    /{kpis.totalTasks}
                  </span>
                </div>
                <div className="text-[11px] text-[#64748b]">Tasks Done</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-bold text-[#111317] tabular-nums">
                    {insights.weeklyCompletionRate}%
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#e8f2ff] text-[#1371f4] text-[10px] font-bold">
                    +{kpis.thisWeekDone}%
                  </span>
                </div>
                <div className="text-[11px] text-[#64748b]">Weekly</div>
              </div>
            </div>
          </div>

          {/* Clean Capsule Bar Graph with Full-Height Tracks & Labels */}
          <div className="px-1">
            <div className="flex items-end justify-between gap-2 h-28 pb-1">
              {velocityBars.map((bar, idx) => (
                <div
                  key={`${bar.label}-${idx}`}
                  title={bar.tooltip}
                  className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full"
                >
                  <div className="w-3.5 sm:w-4 flex-1 rounded-full bg-[#f1f5f9] flex items-end overflow-hidden">
                    {bar.assignedPct > 0 && (
                      <div
                        className={`w-full rounded-full transition-all duration-300 ${
                          bar.hasDone ? "bg-[#1371f4]" : "bg-[#181a1f]"
                        }`}
                        style={{ height: `${bar.assignedPct}%` }}
                      />
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-[#94a3b8] truncate max-w-full">
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Full-Width 5-Column Category Pill Tabs */}
          <div className="grid grid-cols-5 gap-1.5">
            {CATEGORY_TABS.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`py-1.5 px-2 rounded-full text-xs font-medium text-center truncate transition-colors ${
                    active
                      ? "bg-[#1371f4] text-white font-semibold"
                      : "bg-white border border-[#e6eaf0] text-[#64748b] hover:border-[#111317] hover:text-[#111317]"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Card 3: Today's Focus */}
        <div className="bento-card-white md:col-span-1 xl:col-span-3 p-5 flex flex-col justify-between gap-3 min-h-[248px]">
          <div className="space-y-3">
            <div>
              <div className="text-sm font-semibold text-[#111317] mb-1.5">
                Today&apos;s Focus
              </div>
              <div className="flex items-baseline gap-1.5 pb-3 border-b border-[#eceef2]">
                <span className="text-3xl font-bold text-[#111317] tabular-nums">
                  {kpis.doneTasks}/{kpis.totalTasks}
                </span>
                <span className="text-xs font-medium text-[#64748b]">Done</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#111317]">Tasks</div>
              {sortedFocusTasks.length === 0 ? (
                <div className="text-xs text-[#94a3b8] py-2">
                  No tasks yet. Add your first focus item below.
                </div>
              ) : (
                <div className="space-y-2">
                  {sortedFocusTasks.map((t) => {
                    const m = modelMap.get(t.modelId);
                    return (
                      <div
                        key={t._id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => void onToggleTask(t)}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left group"
                        >
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              t.done
                                ? "bg-[#111317] border-[#111317] text-white"
                                : "border-[#cbd5e1] bg-white group-hover:border-[#111317]"
                            }`}
                          >
                            {t.done && (
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            )}
                          </span>
                          <span
                            className={`truncate ${
                              t.done
                                ? "line-through text-[#94a3b8]"
                                : "text-[#111317] font-medium"
                            }`}
                          >
                            {t.title}
                          </span>
                        </button>
                        {m && (
                          <button
                            type="button"
                            onClick={() => onOpenModel(m.modelId)}
                            className="px-2 py-0.5 rounded-full bg-[#f2f4f7] text-[#475569] hover:text-[#111317] font-mono text-[10px] font-semibold shrink-0"
                          >
                            {m.code}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onQuickAddTask}
            className="w-full py-2 rounded-xl border border-dashed border-[#d8dee6] hover:border-[#111317] text-xs font-medium text-[#64748b] hover:text-[#111317] inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add task
          </button>
        </div>
      </section>

      {/* BENTO ROW 2: Input vs Output (4) | SMART INSIGHTS + Daily Bars (5) | Active Models (3) */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
        {/* Card 4: Input vs Output Progress */}
        <div className="bento-card-white md:col-span-1 xl:col-span-4 p-5 flex items-center justify-between gap-4">
          <div className="space-y-2.5 max-w-[220px]">
            <h2 className="text-base font-bold text-[#111317] leading-snug">
              Input vs. Output Progress
            </h2>
            <p className="text-xs text-[#64748b] leading-relaxed">
              Track completed tasks alongside real-world leads and revenue.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onGoToFlow}
                className="px-4 py-2 rounded-full bg-[#111317] text-white text-xs font-semibold hover:bg-[#27272a] transition-colors"
              >
                Open Flow
              </button>
              <button
                type="button"
                onClick={onGoToKanban}
                className="px-4 py-2 rounded-full bg-white border border-[#e6eaf0] text-[#111317] text-xs font-semibold hover:border-[#111317] transition-colors"
              >
                Kanban
              </button>
            </div>
          </div>

          <div className="relative w-[96px] h-[96px] shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="#e8f2ff"
                strokeWidth="9"
              />
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="#1371f4"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="absolute text-base font-bold text-[#111317] tabular-nums">
              {inputPct}%
            </span>
          </div>
        </div>

        {/* Card 5: Split Column — SMART INSIGHTS Card on Top + M-T-W-T-F-S-S Daily Bars Below */}
        <div className="md:col-span-2 xl:col-span-5 flex flex-col justify-between gap-3">
          <div className="bento-card-white p-5 space-y-2.5">
            <div className="text-xs font-bold tracking-wider uppercase text-[#111317]">
              Smart Insights
            </div>
            <button
              type="button"
              onClick={() =>
                stalledModel
                  ? onOpenModel(stalledModel.modelId)
                  : onGoToKanban()
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#eceef2] bg-[#f8fafc] hover:border-[#111317] text-xs font-medium text-[#111317] transition-colors max-w-full"
            >
              <span className="w-2 h-2 rounded-full bg-[#1371f4] shrink-0" />
              <span className="truncate">{smartInsightText}</span>
            </button>
          </div>

          <div className="flex items-end justify-end gap-3.5 sm:gap-4 h-24 px-2 pt-1">
            {dailyBars.map((d, i) => (
              <div
                key={i}
                title={`${d.count} task(s)`}
                className="flex flex-col items-center justify-end gap-1.5 h-full w-6"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    d.active ? "bg-[#1371f4]" : "bg-[#dbeafe]"
                  }`}
                />
                <div className="w-2 rounded-full bg-[#eef1f6] h-14 flex items-end overflow-hidden">
                  {d.heightPct > 0 && (
                    <div
                      className="w-full rounded-full bg-[#111317]"
                      style={{ height: `${d.heightPct}%` }}
                    />
                  )}
                </div>
                <span className="text-[11px] font-medium text-[#64748b]">
                  {d.letter}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Card 6: Active Models */}
        <div className="bento-card-white md:col-span-1 xl:col-span-3 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-[#111317]">
              Active Models
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-2xl font-bold text-[#111317] tabular-nums">
                  {activatedModels.length}
                  <span className="text-sm font-normal text-[#94a3b8]">
                    /{kpis.totalModels}
                  </span>
                </div>
                <div className="text-[11px] text-[#64748b]">
                  Active models tracked
                </div>
              </div>
              <div className="w-16 h-1.5 rounded-full bg-[#eef1f6] overflow-hidden shrink-0">
                <div
                  className="h-full rounded-full bg-[#111317]"
                  style={{ width: `${Math.max(8, activeRatioPct)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 pt-3 border-t border-[#eceef2]">
            <div className="pr-3 border-r border-[#eceef2]">
              <div className="text-xl font-bold text-[#111317] tabular-nums">
                {servicesActivePct}%
              </div>
              <div className="text-[11px] text-[#64748b]">Services</div>
            </div>
            <div className="pl-4">
              <div className="text-xl font-bold text-[#111317] tabular-nums">
                {productsActivePct}%
              </div>
              <div className="text-[11px] text-[#64748b]">Products</div>
            </div>
          </div>
        </div>
      </section>

      {/* BENTO ROW 3: ALL MODELS & PARKED BACKLOG (COMPACT 5-COLUMN FLOW GRID) */}
      <section className="bento-card-white p-5 space-y-4">
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-[#111317]">
            All Models &amp; Parked Backlog ({modelSummaries.length})
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={modelSearch}
                onChange={(e) => setModelSearch(e.target.value)}
                placeholder="Search models..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[#e6eaf0] bg-white text-xs text-[#111317] focus:outline-none focus:border-[#111317]"
              />
            </div>

            {/* Filter Pills + Add Model */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  ["all", `All (${modelSummaries.length})`],
                  ["active", `Active (${activatedModels.length})`],
                  ["parked", `Parked (${parkedModels.length})`]
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setScope(id)}
                  className={`px-3 py-1.5 rounded-full font-semibold transition-colors ${
                    scope === id
                      ? "bg-[#111317] text-white"
                      : "bg-[#f8fafc] border border-[#e6eaf0] text-[#64748b] hover:border-[#111317] hover:text-[#111317]"
                  }`}
                >
                  {label}
                </button>
              ))}

              <button
                type="button"
                onClick={onNewModel}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-[#e6eaf0] bg-white text-[#111317] font-semibold hover:border-[#111317]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Model
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Compact 5-Column Models & Parked Backlog Cards */}
        {displayedModels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#dce1e8] p-8 text-center text-xs text-[#64748b]">
            No models match your current filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
            {displayedModels.map((m) => {
              const part =
                PARTS_META.find((p) => p.id === m.partId) ?? PARTS_META[4];
              const isParked =
                m.status === "not-started" || m.status === "paused";
              return (
                <div
                  key={m.modelId}
                  onClick={() => onOpenModel(m.modelId)}
                  className="rounded-xl border border-[#eceef2] bg-white hover:border-[#111317] px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-all"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#111317]">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: part.color }}
                      />
                      <span>{m.code}</span>
                    </div>
                    <div className="text-xs text-[#475569] truncate mt-0.5">
                      {m.title}
                    </div>
                  </div>

                  {isParked ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void onActivateModel(m.modelId);
                      }}
                      className="px-2.5 py-1 rounded-full border border-[#e6eaf0] bg-white hover:border-[#111317] hover:bg-[#111317] hover:text-white text-[11px] font-semibold text-[#111317] shrink-0 transition-colors"
                    >
                      + Activate
                    </button>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-[#e8f2ff] text-[#1371f4] text-[11px] font-bold shrink-0">
                      Active
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
