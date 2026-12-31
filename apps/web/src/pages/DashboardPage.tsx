import { useState } from "react";
import {
  addDays,
  getWeekStartDate,
  PARTS_META,
  type AnalyticsOverviewDTO,
  type PartId,
  type PlanDTO,
  type TaskDTO
} from "@app/shared";
import {
  ArrowRight,
  Check,
  Clock,
  PlayCircle,
  Plus,
  Star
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
  onToggleStar,
  onToggleTask,
  onNewPlan,
  onNewModel,
  onGoToKanban,
  onGoToFlow
}: Props) {
  const [scope, setScope] = useState<"active" | "backlog">("active");
  const [activeCategory, setActiveCategory] = useState<PartId>("part-1");

  if (!analytics) {
    return (
      <div className="bento-card p-12 text-center text-sm text-[#71717a]">
        Loading Business Models Dashboard...
      </div>
    );
  }

  const { kpis, insights, weeklyVelocity, modelSummaries } = analytics;

  const activatedModels = modelSummaries.filter(
    (m) => m.status === "active" || m.status === "exploring" || m.status === "completed"
  );
  const backlogModels = modelSummaries.filter(
    (m) => m.status === "not-started" || m.status === "paused"
  );
  const displayedModels = scope === "active" ? activatedModels : backlogModels;

  // Build 16 clean capsule bars for the Velocity visual (blending real weekly + model progress)
  const velocityBars = [
    ...weeklyVelocity.map((w) => ({
      val: Math.max(18, Math.min(100, (w.completed + w.assigned) * 18 + 20)),
      highlight: w.completed > 0
    })),
    ...modelSummaries.slice(0, 8).map((m) => ({
      val: Math.max(18, m.progress || 22),
      highlight: m.partId === activeCategory && m.progress > 0
    }))
  ].slice(0, 16);

  // Ensure at least two acid-lime accent bars for visual clarity when starting fresh
  if (!velocityBars.some((b) => b.highlight) && velocityBars.length > 5) {
    velocityBars[4].highlight = true;
    velocityBars[4].val = 84;
    velocityBars[13].highlight = true;
    velocityBars[13].val = 66;
  }

  // Category completion rates for Results card
  function getCategoryAvg(partId: PartId): number {
    const list = modelSummaries.filter((m) => m.partId === partId);
    if (list.length === 0) return 0;
    return Math.round(
      list.reduce((sum, m) => sum + m.progress, 0) / list.length
    );
  }

  const servicesPct = getCategoryAvg("part-1");
  const productsPct = getCategoryAvg("part-2");

  // This week's tasks for the right-hand checklist card
  const thisWeekTasks = tasks.slice(0, 5);

  // M-T-W-T-F-S-S daily activity distribution for Focus Now card
  const monStr = getWeekStartDate(kpis.thisWeekKey);
  const dailyBars = WEEK_LETTERS.map((letter, idx) => {
    const dayStr = addDays(monStr, idx);
    const count = tasks.filter(
      (t) => t.date === dayStr || t.deadline === dayStr || t.completedAt === dayStr
    ).length;
    return {
      letter,
      heightPct: Math.min(100, Math.max(22, count * 28 + 22)),
      active: count > 0
    };
  });

  // SVG Donut ring math
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (kpis.averageProgress / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      {/* Editorial Hero Header Row */}
      <section className="flex flex-wrap items-end justify-between gap-3 sm:gap-4 pt-1">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border border-[#e6eaf0] bg-white p-1.5 flex items-center justify-center shrink-0 shadow-xs">
            <img
              src="/logo.png"
              alt="Standard360"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <div className="fluid-display font-normal text-[#94a3b8] tracking-tight">
              {activePlan?.title ?? "Standard360"}
            </div>
            <h1 className="fluid-display font-semibold text-[#111317] tracking-tight">
              Dashboard
            </h1>
          </div>
        </div>

        {/* Right Filter Pills + Matte Black Primary CTA */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScope("active")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-colors ${
              scope === "active"
                ? "bg-[#111317] text-white font-semibold"
                : "bg-[#f2f4f7] text-[#64748b] hover:bg-[#e6eaf0] hover:text-[#111317]"
            }`}
          >
            <span>Active Phase</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white text-[11px] font-bold text-[#161618]">
              {activatedModels.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setScope("backlog")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-colors ${
              scope === "backlog"
                ? "bg-[#e8e9e6] text-[#161618] font-semibold"
                : "bg-[#f4f5f3] text-[#52525b] hover:bg-[#e8e9e6]"
            }`}
          >
            <span>Backlog</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white text-[11px] font-bold text-[#161618]">
              {backlogModels.length}
            </span>
          </button>

          <button
            type="button"
            onClick={onNewPlan}
            className="inline-flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full bg-[#161618] text-white text-xs font-semibold hover:bg-[#27272a] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Pillar</span>
            <span className="w-7 h-7 rounded-full bg-white text-[#161618] flex items-center justify-center">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </section>

      {/* BENTO ROW 1: Progress | Velocity | This Week */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
        {/* Card 1: Progress */}
        <div className="bento-card md:col-span-1 xl:col-span-3 p-4 sm:p-5 flex flex-col justify-between min-h-[220px] sm:min-h-[250px]">
          <div>
            <div className="text-sm font-medium text-[#161618] mb-3">
              Progress
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-4xl font-semibold tracking-tight text-[#161618] tabular-nums">
                {kpis.averageProgress}.0%
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#e8f2ff] text-[#1371f4] text-xs font-bold">
                +{insights.weeklyCompletionRate}%
              </span>
            </div>
          </div>

          <div className="pt-6">
            <div className="text-[11px] font-semibold tracking-wider text-[#8e8e93] uppercase pb-3 border-b border-[#eaeaea]">
              Model Completion
            </div>
            <div className="grid grid-cols-2 pt-3">
              <div className="pr-3 border-r border-[#eaeaea]">
                <div className="text-2xl font-semibold text-[#161618] tabular-nums">
                  {kpis.activeModels}
                </div>
                <div className="text-xs text-[#8e8e93]">Active Models</div>
              </div>
              <div className="pl-4">
                <div className="text-2xl font-semibold text-[#161618] tabular-nums">
                  {kpis.totalResults}
                </div>
                <div className="text-xs text-[#8e8e93]">Logged Results</div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Velocity Capsule Bar Chart */}
        <div className="bento-card md:col-span-2 xl:col-span-6 p-4 sm:p-5 flex flex-col justify-between min-h-[230px] sm:min-h-[250px]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-6">
              <div>
                <div className="text-sm font-medium text-[#161618]">Velocity</div>
                <div className="text-xs text-[#8e8e93] mt-1">Tracker</div>
              </div>
              <div>
                <div className="text-2xl font-semibold text-[#161618] tabular-nums">
                  {kpis.starredModels}
                  <span className="text-base font-normal text-[#8e8e93]">
                    /{kpis.totalModels}
                  </span>
                </div>
                <div className="text-xs text-[#8e8e93]">Pinned</div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-semibold text-[#161618] tabular-nums">
                    {insights.weeklyCompletionRate}%
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#e8f2ff] text-[#1371f4] text-[11px] font-bold">
                    +{kpis.thisWeekDone}
                  </span>
                </div>
                <div className="text-xs text-[#8e8e93]">Weekly</div>
              </div>
            </div>
          </div>

          {/* Capsule Pill Bar Visualization */}
          <div className="flex items-end justify-between gap-1.5 sm:gap-2 h-28 px-1 pt-4 pb-3">
            {velocityBars.map((bar, idx) => (
              <div
                key={idx}
                className="flex-1 flex flex-col items-center justify-end h-full"
              >
                <div
                  className={`w-full max-w-[16px] rounded-full transition-all duration-300 ${
                    bar.highlight ? "bg-[#1371f4]" : "bg-[#181a1f]"
                  }`}
                  style={{ height: `${bar.val}%` }}
                />
              </div>
            ))}
          </div>

          {/* Category Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {CATEGORY_TABS.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#111317] text-white font-semibold"
                      : "bg-white border border-[#e6eaf0] text-[#64748b] hover:border-[#111317] hover:text-[#111317]"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Card 3: This Week Tasks Checklist */}
        <div className="bento-card md:col-span-1 xl:col-span-3 p-4 sm:p-5 flex flex-col justify-between min-h-[220px] sm:min-h-[250px]">
          <div>
            <div className="text-sm font-medium text-[#161618] mb-2">
              This Week
            </div>
            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-3xl font-semibold text-[#161618] tabular-nums">
                {kpis.thisWeekDone}
              </span>
              <span className="text-sm text-[#8e8e93]">Done</span>
            </div>

            <div className="text-xs font-semibold text-[#161618] mb-2.5">
              Tasks
            </div>

            {thisWeekTasks.length === 0 ? (
              <div className="text-xs text-[#8e8e93] py-4">
                No tasks scheduled yet. Open Kanban to add tasks.
              </div>
            ) : (
              <div className="space-y-2.5">
                {thisWeekTasks.map((t) => (
                  <label
                    key={t._id}
                    className="flex items-center justify-between gap-2 text-xs cursor-pointer group"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => void onToggleTask(t)}
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          t.done
                            ? "bg-[#111317] border-[#111317] text-white"
                            : "border-[#cbd5e1] bg-white group-hover:border-[#111317]"
                        }`}
                      >
                        {t.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </button>
                      <span
                        className={`truncate ${
                          t.done
                            ? "line-through text-[#a1a1aa]"
                            : "text-[#161618] font-medium"
                        }`}
                      >
                        {t.title}
                      </span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#f2f4f7] text-[#111317] text-[10px] font-bold shrink-0 uppercase">
                      {t.priority === "high" ? "High" : t.cadence}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* BENTO ROW 2: Vision + Donut | FOCUS NOW | Results */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
        {/* Card 4: Vision CTA + Acid-Lime Donut */}
        <div className="bento-card md:col-span-1 xl:col-span-4 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-3 max-w-[230px]">
            <h2 className="text-lg font-semibold leading-snug text-[#161618]">
              Build your independent software company
            </h2>
            <p className="text-xs text-[#71717a] leading-relaxed">
              {activePlan?.vision
                ? "Services, Products, Ecosystem, and Foundations united in one visual workflow."
                : "Plan your 12 models, execute weekly tasks, and measure real outcomes."}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onGoToFlow}
                className="px-4 py-2 rounded-full bg-[#161618] text-white text-xs font-semibold hover:bg-[#27272a] transition-colors"
              >
                Open Flow
              </button>
              <button
                type="button"
                onClick={onGoToKanban}
                className="px-4 py-2 rounded-full bg-white border border-[#e5e5e5] text-[#161618] text-xs font-semibold hover:border-[#161618] transition-colors"
              >
                Kanban
              </button>
            </div>
          </div>

          {/* Acid-Lime Donut Progress Ring */}
          <div className="relative w-[108px] h-[108px] shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="#f0f0f0"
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
            <span className="absolute text-lg font-bold text-[#161618] tabular-nums">
              {kpis.averageProgress}%
            </span>
          </div>
        </div>

        {/* Card 5: FOCUS NOW + M-T-W-T-F-S-S Daily Bars */}
        <div className="bento-card md:col-span-2 xl:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold tracking-wide uppercase text-[#161618]">
              Focus Now
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#e5e5e5] text-xs text-[#52525b]">
              <Clock className="w-3.5 h-3.5 text-[#161618]" />
              <span>
                {kpis.overdueTasks > 0
                  ? `Overdue: ${kpis.overdueTasks} deadline${kpis.overdueTasks > 1 ? "s" : ""}`
                  : "All deadlines on track"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            {/* Insight Mini Tile */}
            <div className="rounded-2xl bg-[#f1f2f0] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#a1a1aa]" />
                  <span className="w-2 h-2 rounded-full bg-[#161618]" />
                  <span className="w-2 h-2 rounded-full bg-[#d4d4d8]" />
                </div>
                <span className="w-5 h-2.5 rounded-full bg-[#1371f4]" />
              </div>
              <div className="text-xs text-[#52525b] leading-relaxed line-clamp-3">
                {insights.focusRecommendation}
              </div>
            </div>

            {/* M T W T F S S Mini Capsule Bars */}
            <div className="flex items-end justify-between gap-2 h-24 px-1">
              {dailyBars.map((d, i) => (
                <div
                  key={i}
                  className="flex flex-col items-center justify-end gap-1.5 h-full flex-1"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      d.active ? "bg-[#1371f4]" : "bg-[#e2e8f0]"
                    }`}
                  />
                  <div className="w-2 rounded-full bg-[#e8e9e6] h-14 flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-full bg-[#161618]"
                      style={{ height: `${d.heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#8e8e93]">
                    {d.letter}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Card 6: Results & Category Breakdown */}
        <div className="bento-card md:col-span-1 xl:col-span-3 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[#161618] mb-2">
              Results
            </div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-2xl font-semibold text-[#161618] tabular-nums">
                  {kpis.doneTasks}
                  <span className="text-sm font-normal text-[#8e8e93]">
                    /{kpis.totalTasks} tasks
                  </span>
                </div>
                <div className="text-xs text-[#8e8e93]">Execution tracked</div>
              </div>
              <div className="w-16 h-2 rounded-full bg-[#e5e5e5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#161618]"
                  style={{
                    width: `${
                      kpis.totalTasks > 0
                        ? Math.round((kpis.doneTasks / kpis.totalTasks) * 100)
                        : 15
                    }%`
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 pt-3 border-t border-[#eaeaea]">
            <div className="pr-3 border-r border-[#eaeaea]">
              <div className="text-2xl font-semibold text-[#161618] tabular-nums">
                {servicesPct}%
              </div>
              <div className="text-xs text-[#8e8e93]">Services</div>
            </div>
            <div className="pl-4">
              <div className="text-2xl font-semibold text-[#161618] tabular-nums">
                {productsPct}%
              </div>
              <div className="text-xs text-[#8e8e93]">Products</div>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Active Phase vs Backlog Models Section */}
      <section className="bento-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#161618]">
              {scope === "active"
                ? `Activated Phase Models (${activatedModels.length})`
                : `Backlog — Not Assigned to Start (${backlogModels.length})`}
            </h2>
            <p className="text-xs text-[#8e8e93]">
              {scope === "active"
                ? "Only models activated for your current execution phase appear here. Click any model to open its dedicated Project Planning View."
                : "These models are parked in your Backlog until you activate them for an upcoming phase."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {scope === "active" && backlogModels.length > 0 && (
              <button
                type="button"
                onClick={() => setScope("backlog")}
                className="px-3.5 py-1.5 rounded-full bg-white border border-[#e5e5e5] text-xs font-semibold text-[#52525b] hover:border-[#161618] hover:text-[#161618]"
              >
                View Backlog ({backlogModels.length})
              </button>
            )}
            <button
              type="button"
              onClick={onNewModel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#e5e5e5] text-xs font-semibold text-[#161618] hover:border-[#161618]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Model
            </button>
          </div>
        </div>

        {displayedModels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#dcdcdc] bg-white p-8 text-center space-y-3">
            <div className="text-sm font-semibold text-[#161618]">
              {scope === "active"
                ? "No models activated for the current phase yet"
                : "No models left in Backlog"}
            </div>
            <p className="text-xs text-[#8e8e93] max-w-md mx-auto">
              {scope === "active"
                ? "Your 20 planned models are waiting in Backlog. Activate 1–3 models to focus on this phase and plan their tasks inside each model."
                : "All models have been activated!"}
            </p>
            {scope === "active" && backlogModels.length > 0 && (
              <button
                type="button"
                onClick={() => setScope("backlog")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#161618] text-white text-xs font-semibold hover:bg-[#27272a]"
              >
                Browse Backlog ({backlogModels.length}) &amp; Activate &rarr;
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {displayedModels.map((m) => {
              const part =
                PARTS_META.find((p) => p.id === m.partId) ?? PARTS_META[4];
              const isBacklog = m.status === "not-started" || m.status === "paused";
              return (
                <div
                  key={m.modelId}
                  onClick={() => onOpenModel(m.modelId)}
                  className="rounded-2xl border border-[#eaeaea] bg-white hover:border-[#161618] transition-all p-4 cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#71717a]">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: part.color }}
                          />
                          {m.code}
                        </span>
                        <div className="text-xs font-semibold text-[#161618] leading-snug mt-0.5 line-clamp-2">
                          {m.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void onToggleStar(m.modelId, !m.isStarred);
                        }}
                        className={`p-1 rounded-full ${
                          m.isStarred
                            ? "bg-[#111317] text-white"
                            : "text-[#cbd5e1] hover:text-[#111317]"
                        }`}
                        title={m.isStarred ? "Unpin model" : "Pin model"}
                      >
                        <Star
                          className="w-3.5 h-3.5"
                          fill={m.isStarred ? "currentColor" : "none"}
                        />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#8e8e93] capitalize">
                          {isBacklog ? "Backlog (Not Started)" : m.status.replace("-", " ")}
                        </span>
                        <span className="font-semibold text-[#161618] tabular-nums">
                          {m.progress}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#f1f2f0] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#161618]"
                          style={{ width: `${m.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#8e8e93] pt-2 border-t border-[#f4f4f5]">
                    <span>
                      {m.doneTasks}/{m.totalTasks} tasks &middot; {m.resultsCount} results
                    </span>
                    {isBacklog ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void onActivateModel(m.modelId);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#161618] text-white font-semibold hover:bg-[#27272a]"
                      >
                        <PlayCircle className="w-3 h-3" />
                        Activate
                      </button>
                    ) : (
                      <span className="font-semibold text-blue-600">Plan &rarr;</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
