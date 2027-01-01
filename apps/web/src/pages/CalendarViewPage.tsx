import { useMemo, useState, type FormEvent } from "react";
import {
  addDays,
  getISOWeekKey,
  getWeekStartDate,
  PARTS_META,
  todayStr,
  type BusinessModelDTO,
  type PartId,
  type ProjectSummaryDTO,
  type TaskCadence,
  type TaskDTO,
  type TaskPriority
} from "@app/shared";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Search,
  Trash2,
  X
} from "lucide-react";
import { ConfirmPopover } from "../components/ConfirmPopover";

interface Props {
  pillars: ProjectSummaryDTO[];
  activePillarId: string | null;
  allModels: BusinessModelDTO[];
  allTasks: TaskDTO[];
  onCreateSchedule: (payload: {
    modelId: string;
    title: string;
    phase: string;
    cadence: TaskCadence;
    date: string;
    startTime: string;
    endTime: string;
    deadline: string;
    priority: TaskPriority;
  }) => Promise<void>;
  onToggleTask: (task: TaskDTO) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onOpenModel: (modelId: string, pillarId: string) => void;
}

const HOURS = Array.from({ length: 13 }, (_, i) => i + 8); // 8 AM .. 8 PM
const HOUR_HEIGHT = 68; // px per hour

const PASTEL_STYLES: Record<
  PartId,
  { bg: string; border: string; badgeText: string; dot: string }
> = {
  "part-1": {
    bg: "#e8f2ff",
    border: "#bfdbfe",
    badgeText: "#1371f4",
    dot: "#2563eb"
  },
  "part-2": {
    bg: "#f3e8ff",
    border: "#ddd6fe",
    badgeText: "#7c3aed",
    dot: "#7c3aed"
  },
  "part-3": {
    bg: "#e6f7ef",
    border: "#a7f3d0",
    badgeText: "#059669",
    dot: "#059669"
  },
  "part-4": {
    bg: "#fef3c7",
    border: "#fde68a",
    badgeText: "#b45309",
    dot: "#d97706"
  },
  custom: {
    bg: "#fce7f3",
    border: "#fbcfe8",
    badgeText: "#be185d",
    dot: "#db2777"
  }
};

function formatHourLabel(hour24: number): string {
  if (hour24 === 12) return "12 PM";
  return hour24 > 12 ? `${hour24 - 12} PM` : `${hour24} AM`;
}

function parseTimeToMinutes(hhmm?: string): number {
  if (!hhmm || !hhmm.includes(":")) return 9 * 60;
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 9 * 60;
  return h * 60 + m;
}

function format12Hour(hhmm?: string): string {
  const mins = parseTimeToMinutes(hhmm);
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function CalendarViewPage({
  pillars,
  activePillarId,
  allModels,
  allTasks,
  onCreateSchedule,
  onToggleTask,
  onDeleteTask,
  onOpenModel
}: Props) {
  const today = todayStr();
  const [viewMode, setViewMode] = useState<"day" | "week" | "month">("week");
  const [selectedDate, setSelectedDate] = useState(today);
  const [miniMonthDate, setMiniMonthDate] = useState(() => {
    const d = new Date(`${today}T00:00:00`);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [search, setSearch] = useState("");

  // Pillar & Category filter checkboxes
  const [hiddenPillarIds, setHiddenPillarIds] = useState<Set<string>>(() => {
    if (!activePillarId) return new Set();
    return new Set(
      pillars.filter((p) => p._id !== activePillarId).map((p) => p._id)
    );
  });
  const [hiddenCategories, setHiddenCategories] = useState<Set<PartId>>(
    () => new Set()
  );

  // Create Schedule modal state
  const [scheduleModal, setScheduleModal] = useState<{
    date: string;
    startTime: string;
    endTime: string;
  } | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formModelId, setFormModelId] = useState(allModels[0]?._id ?? "");
  const [formPhase, setFormPhase] = useState("Phase 1: Planning");
  const [formDate, setFormDate] = useState(today);
  const [formStart, setFormStart] = useState("09:00");
  const [formEnd, setFormEnd] = useState("10:00");
  const [formCadence, setFormCadence] = useState<TaskCadence>("daily");
  const [formPriority, setFormPriority] = useState<TaskPriority>("medium");
  const [saving, setSaving] = useState(false);

  const modelMap = useMemo(
    () => new Map(allModels.map((m) => [m._id, m])),
    [allModels]
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTasks.filter((t) => {
      if (hiddenPillarIds.has(t.planId)) return false;
      const m = modelMap.get(t.modelId);
      if (m && hiddenCategories.has(m.partId)) return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          (t.phase || "").toLowerCase().includes(q) ||
          (m?.title || "").toLowerCase().includes(q) ||
          (m?.code || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allTasks, hiddenPillarIds, hiddenCategories, modelMap, search]);

  const taskDatesSet = useMemo(() => {
    const s = new Set<string>();
    filteredTasks.forEach((t) => {
      if (t.date) s.add(t.date);
      if (t.deadline) s.add(t.deadline);
    });
    return s;
  }, [filteredTasks]);

  // Mini month calendar days (42-cell grid Sun..Sat)
  const miniMonthDays = useMemo(() => {
    const year = miniMonthDate.getFullYear();
    const month = miniMonthDate.getMonth();
    const firstDow = new Date(year, month, 1).getDay();
    const start = new Date(year, month, 1 - firstDow);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return {
        iso,
        dayNum: d.getDate(),
        inMonth: d.getMonth() === month
      };
    });
  }, [miniMonthDate]);

  // Active Week days (Mon..Sun)
  const weekDays = useMemo(() => {
    const wk = getISOWeekKey(selectedDate);
    const mon = getWeekStartDate(wk);
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDays(mon, i);
      const d = new Date(`${iso}T00:00:00`);
      return {
        iso,
        weekday: d.toLocaleDateString(undefined, { weekday: "long" }),
        shortDay: d.toLocaleDateString(undefined, { weekday: "short" }),
        dayNum: d.getDate()
      };
    });
  }, [selectedDate]);

  // Current time indicator position
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const nowTopPx = Math.max(
    0,
    Math.min((HOURS.length * HOUR_HEIGHT) - 8, ((nowMins - 8 * 60) / 60) * HOUR_HEIGHT)
  );
  const nowLabel = now.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  });

  function openCreateSchedule(date: string, startHour = 9) {
    const s = `${String(startHour).padStart(2, "0")}:00`;
    const e = `${String(Math.min(20, startHour + 1)).padStart(2, "0")}:00`;
    setFormTitle("");
    setFormDate(date);
    setFormStart(s);
    setFormEnd(e);
    if (!formModelId && allModels[0]) setFormModelId(allModels[0]._id);
    setScheduleModal({ date, startTime: s, endTime: e });
  }

  async function handleSaveSchedule(e: FormEvent) {
    e.preventDefault();
    if (!formTitle.trim() || !formModelId) return;
    setSaving(true);
    try {
      await onCreateSchedule({
        modelId: formModelId,
        title: formTitle.trim(),
        phase: formPhase.trim() || "Phase 1: Planning",
        cadence: formCadence,
        date: formDate,
        startTime: formStart,
        endTime: formEnd,
        deadline: formDate,
        priority: formPriority
      });
      setScheduleModal(null);
    } finally {
      setSaving(false);
    }
  }

  function shiftMainDate(delta: number) {
    if (viewMode === "day") {
      setSelectedDate(addDays(selectedDate, delta));
    } else if (viewMode === "week") {
      setSelectedDate(addDays(selectedDate, delta * 7));
    } else {
      const next = new Date(
        miniMonthDate.getFullYear(),
        miniMonthDate.getMonth() + delta,
        1
      );
      setMiniMonthDate(next);
      setSelectedDate(
        `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-01`
      );
    }
  }

  function togglePillar(id: string) {
    setHiddenPillarIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleCategory(id: PartId) {
    setHiddenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const displayedDays =
    viewMode === "day"
      ? weekDays.filter((d) => d.iso === selectedDate)
      : weekDays;

  const monthHeading = miniMonthDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });

  return (
    <div className="flex flex-col lg:flex-row gap-4 min-h-[calc(100vh-140px)]">
      {/* LEFT CALENDAR SIDEBAR (Mini Month + Pillars + Categories) */}
      <aside className="w-full lg:w-[264px] shrink-0 space-y-4">
        {/* Mini Month Picker */}
        <div className="bento-card-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setMiniMonthDate(
                  new Date(
                    miniMonthDate.getFullYear(),
                    miniMonthDate.getMonth() - 1,
                    1
                  )
                )
              }
              className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#64748b]"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-[#111317]">
              {monthHeading}
            </span>
            <button
              type="button"
              onClick={() =>
                setMiniMonthDate(
                  new Date(
                    miniMonthDate.getFullYear(),
                    miniMonthDate.getMonth() + 1,
                    1
                  )
                )
              }
              className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#64748b]"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-[#94a3b8]">
            {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
            {miniMonthDays.map((d) => {
              const isSelected = d.iso === selectedDate;
              const isToday = d.iso === today;
              const hasTask = taskDatesSet.has(d.iso);
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setSelectedDate(d.iso)}
                  className={`relative mx-auto w-8 h-8 rounded-full flex flex-col items-center justify-center text-xs transition-colors ${
                    isSelected
                      ? "bg-[#111317] text-white font-bold"
                      : isToday
                      ? "bg-[#e8f2ff] text-[#1371f4] font-bold"
                      : d.inMonth
                      ? "text-[#111317] hover:bg-[#f2f4f7]"
                      : "text-[#cbd5e1]"
                  }`}
                >
                  <span>{d.dayNum}</span>
                  {hasTask && !isSelected && (
                    <span className="w-1 h-1 rounded-full bg-[#1371f4] absolute bottom-1" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* My Pillars Filter */}
        <div className="bento-card-white p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#111317]">My Pillars</span>
            <button
              type="button"
              onClick={() => setHiddenPillarIds(new Set())}
              className="text-[11px] font-semibold text-[#1371f4] hover:underline"
            >
              Show All
            </button>
          </div>
          <div className="space-y-1.5">
            {pillars.map((p) => {
              const checked = !hiddenPillarIds.has(p._id);
              return (
                <label
                  key={p._id}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl border border-[#f1f5f9] hover:bg-[#f8fafc] cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePillar(p._id)}
                    className="accent-[#111317]"
                  />
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="truncate font-medium text-[#111317]">
                    {p.title}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Categories Filter */}
        <div className="bento-card-white p-4 space-y-2.5">
          <div className="text-xs font-bold text-[#111317]">Categories</div>
          <div className="space-y-1.5">
            {PARTS_META.map((part) => {
              const checked = !hiddenCategories.has(part.id);
              return (
                <label
                  key={part.id}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-[#f8fafc] cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(part.id)}
                    className="accent-[#111317]"
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: part.color }}
                  />
                  <span className="text-[#111317] font-medium truncate">
                    {part.short}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      </aside>

      {/* MAIN CALENDAR AREA */}
      <section className="flex-1 min-w-0 flex flex-col gap-3">
        {/* Top Controls Bar */}
        <div className="bento-card-white px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Day / Week / Month Switcher */}
            <div className="inline-flex rounded-full border border-[#e6eaf0] bg-[#f8fafc] p-0.5 text-xs">
              {(["day", "week", "month"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={`px-3.5 py-1.5 rounded-full font-semibold capitalize transition-colors ${
                    viewMode === m
                      ? "bg-[#111317] text-white"
                      : "text-[#64748b] hover:text-[#111317]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Prev / Today / Next */}
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMainDate(-1)}
                className="p-1.5 rounded-full border border-[#e6eaf0] bg-white hover:border-[#111317]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(today);
                  const d = new Date(`${today}T00:00:00`);
                  setMiniMonthDate(new Date(d.getFullYear(), d.getMonth(), 1));
                }}
                className="px-3 py-1.5 rounded-full border border-[#e6eaf0] bg-white text-xs font-semibold text-[#111317] hover:border-[#111317]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftMainDate(1)}
                className="p-1.5 rounded-full border border-[#e6eaf0] bg-white hover:border-[#111317]"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search task, model, or phase..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[#e6eaf0] bg-[#f8fafc] text-xs text-[#111317] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#111317] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={() => openCreateSchedule(selectedDate, 9)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111317] text-white text-xs font-semibold hover:bg-[#27272a]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Schedule
            </button>
          </div>
        </div>

        {/* DAY / WEEK HOURLY TIMELINE GRID */}
        {(viewMode === "week" || viewMode === "day") && (
          <div className="bento-card-white overflow-x-auto flex-1">
            <div
              className={
                viewMode === "week" ? "min-w-[820px]" : "min-w-[320px]"
              }
            >
              {/* Sticky Day Column Headers */}
              <div
                className="grid border-b border-[#e6eaf0] bg-[#f8fafc]/80"
                style={{
                  gridTemplateColumns: `72px repeat(${displayedDays.length}, minmax(0, 1fr))`
                }}
              >
                <div className="py-3 px-2 text-[11px] font-mono text-[#94a3b8] text-center border-r border-[#e6eaf0]">
                  TIME
                </div>
                {displayedDays.map((day) => {
                  const isSelected = day.iso === selectedDate;
                  const isToday = day.iso === today;
                  return (
                    <button
                      key={day.iso}
                      type="button"
                      onClick={() => setSelectedDate(day.iso)}
                      className="py-3 px-2 flex items-center justify-center gap-2 border-r last:border-r-0 border-[#e6eaf0] hover:bg-white transition-colors"
                    >
                      <span className="text-xs font-semibold text-[#111317]">
                        {viewMode === "day" ? day.weekday : day.shortDay}
                      </span>
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                          isToday
                            ? "bg-[#111317] text-white"
                            : isSelected
                            ? "bg-[#e8f2ff] text-[#1371f4]"
                            : "bg-[#f2f4f7] text-[#64748b]"
                        }`}
                      >
                        {day.dayNum}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Hourly Body Grid */}
              <div
                className="relative grid"
                style={{
                  gridTemplateColumns: `72px repeat(${displayedDays.length}, minmax(0, 1fr))`,
                  height: HOURS.length * HOUR_HEIGHT
                }}
              >
                {/* Live Current-Time Indicator Line */}
                <div
                  style={{ top: nowTopPx }}
                  className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
                >
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-[#111317] text-white text-[10px] font-mono font-bold shrink-0">
                    {nowLabel}
                  </span>
                  <div className="flex-1 h-[1.5px] bg-[#111317]/75" />
                </div>

                {/* Left Time Labels Column */}
                <div className="border-r border-[#e6eaf0] relative">
                  {HOURS.map((h) => (
                    <div
                      key={h}
                      style={{ height: HOUR_HEIGHT }}
                      className="pr-2 pt-1.5 text-right text-[11px] font-mono text-[#94a3b8] border-b border-[#f1f5f9]"
                    >
                      {formatHourLabel(h)}
                    </div>
                  ))}
                </div>

                {/* Day Columns */}
                {displayedDays.map((day) => {
                  const dayEvents = filteredTasks.filter(
                    (t) => t.date === day.iso || (!t.date && t.deadline === day.iso)
                  );

                  return (
                    <div
                      key={day.iso}
                      className="relative border-r last:border-r-0 border-[#e6eaf0]"
                    >
                      {/* Clickable Empty Hour Slots */}
                      {HOURS.map((h) => (
                        <div
                          key={h}
                          style={{ height: HOUR_HEIGHT }}
                          onClick={() => openCreateSchedule(day.iso, h)}
                          title={`Click to schedule on ${day.iso} at ${formatHourLabel(h)}`}
                          className="border-b border-[#f1f5f9] hover:bg-[#f8fafc] cursor-pointer transition-colors"
                        />
                      ))}

                      {/* Positioned Schedule Cards */}
                      {dayEvents.map((t, idx) => {
                        const m = modelMap.get(t.modelId);
                        const style =
                          PASTEL_STYLES[m?.partId ?? "custom"] ??
                          PASTEL_STYLES.custom;

                        const startMin = parseTimeToMinutes(t.startTime);
                        const endMin = Math.max(
                          startMin + 45,
                          parseTimeToMinutes(t.endTime)
                        );
                        const clampedStart = Math.max(8 * 60, Math.min(20 * 60, startMin));
                        const top = ((clampedStart - 8 * 60) / 60) * HOUR_HEIGHT + idx * 4;
                        const height = Math.max(
                          74,
                          ((endMin - startMin) / 60) * HOUR_HEIGHT - 6
                        );

                        return (
                          <div
                            key={t._id}
                            style={{
                              top,
                              height,
                              backgroundColor: style.bg,
                              borderColor: style.border
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (m) onOpenModel(m._id, m.planId);
                            }}
                            className="absolute left-1.5 right-1.5 z-10 rounded-2xl border p-2.5 shadow-xs hover:shadow-md transition-shadow cursor-pointer flex flex-col justify-between overflow-hidden"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white text-[10px] font-bold truncate max-w-[82%]"
                                  style={{ color: style.badgeText }}
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: style.dot }}
                                  />
                                  {m ? `${m.code}` : "Task"}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void onToggleTask(t);
                                    }}
                                    title={t.done ? "Mark undone" : "Mark done"}
                                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                      t.done
                                        ? "bg-[#111317] border-[#111317] text-white"
                                        : "bg-white border-[#cbd5e1]"
                                    }`}
                                  >
                                    {t.done && (
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    )}
                                  </button>
                                  <ConfirmPopover
                                    message="Delete this scheduled task?"
                                    onConfirm={() => onDeleteTask(t._id)}
                                  >
                                    {({ toggle }) => (
                                      <button
                                        type="button"
                                        onClick={toggle}
                                        className="text-[#64748b] hover:text-red-600"
                                        title="Delete task"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </ConfirmPopover>
                                </div>
                              </div>

                              <div
                                className={`text-xs font-bold leading-snug line-clamp-2 ${
                                  t.done
                                    ? "line-through text-[#64748b]"
                                    : "text-[#111317]"
                                }`}
                              >
                                {t.title}
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-[#475569] font-mono pt-1">
                              <span className="inline-flex items-center gap-1 truncate">
                                <Clock className="w-2.5 h-2.5 shrink-0" />
                                {format12Hour(t.startTime)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* MONTH VIEW GRID */}
        {viewMode === "month" && (
          <div className="bento-card-white overflow-hidden flex-1">
            <div className="grid grid-cols-7 border-b border-[#e6eaf0] bg-[#f8fafc] text-center text-[11px] font-bold text-[#64748b]">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-2.5 border-r last:border-r-0 border-[#e6eaf0]">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {miniMonthDays.map((d) => {
                const dayTasks = filteredTasks.filter(
                  (t) => t.date === d.iso || t.deadline === d.iso
                );
                const isToday = d.iso === today;
                return (
                  <div
                    key={d.iso}
                    onClick={() => openCreateSchedule(d.iso, 9)}
                    className={`min-h-[104px] p-2 border-r border-b border-[#e6eaf0] cursor-pointer hover:bg-[#f8fafc] transition-colors flex flex-col gap-1 ${
                      d.inMonth ? "bg-white" : "bg-[#fafafa]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                          isToday
                            ? "bg-[#111317] text-white"
                            : d.inMonth
                            ? "text-[#111317]"
                            : "text-[#cbd5e1]"
                        }`}
                      >
                        {d.dayNum}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {dayTasks.slice(0, 3).map((t) => {
                        const m = modelMap.get(t.modelId);
                        const style =
                          PASTEL_STYLES[m?.partId ?? "custom"] ??
                          PASTEL_STYLES.custom;
                        return (
                          <div
                            key={t._id}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (m) onOpenModel(m._id, m.planId);
                            }}
                            style={{
                              backgroundColor: style.bg,
                              color: style.badgeText
                            }}
                            className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold truncate"
                          >
                            {t.title}
                          </div>
                        );
                      })}
                      {dayTasks.length > 3 && (
                        <div className="text-[10px] font-mono text-[#64748b] pl-1">
                          +{dayTasks.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* CREATE SCHEDULE RIGHT-SIDE DRAWER */}
      {scheduleModal && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setScheduleModal(null);
          }}
        >
          <div className="drawer-panel bg-white border-l border-[#e6eaf0] shadow-2xl w-full max-w-md h-full flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#f1f5f9] bg-[#f8fafc] flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-sm font-bold text-[#111317]">
                  Create Schedule
                </h2>
                <p className="text-[11px] text-[#64748b]">
                  Syncs automatically to Kanban, Model Planning &amp; Dashboard
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModal(null)}
                className="p-1.5 rounded-full text-[#64748b] hover:bg-[#e6eaf0]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSchedule} className="p-6 flex-1 overflow-y-auto space-y-3.5 text-xs">
              <label className="flex flex-col gap-1 font-semibold text-[#111317]">
                Title *
                <input
                  required
                  autoFocus
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g., Client Outreach Sprint / Build Auth API"
                  className="px-3 py-2 rounded-xl border border-[#e6eaf0] bg-[#f8fafc] focus:bg-white focus:border-[#111317] focus:outline-none font-normal"
                />
              </label>

              <label className="flex flex-col gap-1 font-semibold text-[#111317]">
                Model / Project *
                <select
                  required
                  value={formModelId}
                  onChange={(e) => setFormModelId(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#e6eaf0] bg-[#f8fafc] focus:bg-white focus:border-[#111317] font-normal"
                >
                  {allModels.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.code} &middot; {m.title}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1 font-semibold text-[#111317]">
                  Date
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#e6eaf0] bg-[#f8fafc] font-mono font-normal"
                  />
                </label>
                <label className="flex flex-col gap-1 font-semibold text-[#111317]">
                  Phase
                  <input
                    value={formPhase}
                    onChange={(e) => setFormPhase(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#e6eaf0] bg-[#f8fafc] font-normal"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1 font-semibold text-[#111317]">
                  Start Time
                  <input
                    type="time"
                    value={formStart}
                    onChange={(e) => setFormStart(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#e6eaf0] bg-[#f8fafc] font-mono font-normal"
                  />
                </label>
                <label className="flex flex-col gap-1 font-semibold text-[#111317]">
                  End Time
                  <input
                    type="time"
                    value={formEnd}
                    onChange={(e) => setFormEnd(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#e6eaf0] bg-[#f8fafc] font-mono font-normal"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1 font-semibold text-[#111317]">
                  Cadence
                  <select
                    value={formCadence}
                    onChange={(e) =>
                      setFormCadence(e.target.value as TaskCadence)
                    }
                    className="px-3 py-2 rounded-xl border border-[#e6eaf0] bg-[#f8fafc] font-normal"
                  >
                    <option value="daily">Day-Wise</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 font-semibold text-[#111317]">
                  Priority
                  <select
                    value={formPriority}
                    onChange={(e) =>
                      setFormPriority(e.target.value as TaskPriority)
                    }
                    className="px-3 py-2 rounded-xl border border-[#e6eaf0] bg-[#f8fafc] font-normal"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setScheduleModal(null)}
                  className="px-4 py-2 rounded-full border border-[#e6eaf0] bg-white font-semibold text-[#64748b]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-full bg-[#111317] text-white font-semibold hover:bg-[#27272a] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
