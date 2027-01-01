import { useCallback, useEffect, useRef, useState } from "react";
import { addDays, todayStr } from "@app/shared";
import type {
  AnalyticsOverviewDTO,
  BusinessModelDTO,
  ModelStatus,
  ProjectDomain,
  ProjectSummaryDTO,
  ResultLogDTO,
  TaskDTO,
  TaskStage
} from "@app/shared";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Compass,
  FolderKanban,
  GitBranch,
  Heart,
  Kanban,
  Layers,
  LayoutGrid,
  Plus,
  RefreshCw,
  Sparkles,
  X,
  Zap
} from "lucide-react";
import { api } from "./api/client";
import { ProjectsLandingPage } from "./pages/ProjectsLandingPage";
import { DashboardPage } from "./pages/DashboardPage";
import { FlowPlannerPage } from "./pages/FlowPlannerPage";
import { KanbanPlannerPage } from "./pages/KanbanPlannerPage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { ModelsHubPage } from "./pages/ModelsHubPage";
import { ModelPlanningPage } from "./pages/ModelPlanningPage";
import { CalendarViewPage } from "./pages/CalendarViewPage";
import { ModelFormModal } from "./components/ModelFormModal";
import { QuickTaskModal } from "./components/QuickTaskModal";
import { PlanFormModal } from "./components/PlanFormModal";

type ProjectTab = "dashboard" | "flow" | "kanban" | "categories" | "models";

export function App() {
  // null = Pillars Landing Page; string = opened Pillar's workspace
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [showGlobalCalendar, setShowGlobalCalendar] = useState(false);
  const [tab, setTab] = useState<ProjectTab>("dashboard");

  const [projects, setProjects] = useState<ProjectSummaryDTO[]>([]);
  const [globalModels, setGlobalModels] = useState<BusinessModelDTO[]>([]);
  const [globalTasks, setGlobalTasks] = useState<TaskDTO[]>([]);
  const [models, setModels] = useState<BusinessModelDTO[]>([]);
  const [tasks, setTasks] = useState<TaskDTO[]>([]);
  const [results, setResults] = useState<ResultLogDTO[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsOverviewDTO | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    title: string;
    subtitle?: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((title: string, subtitle?: string) => {
    setToast({ title, subtitle });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  const [openModelId, setOpenModelId] = useState<string | null>(null);
  const [editingModel, setEditingModel] = useState<
    BusinessModelDTO | null | undefined
  >(undefined);
  const [newProjectDomain, setNewProjectDomain] = useState<
    ProjectDomain | null | undefined
  >(undefined);
  const [quickTaskOpts, setQuickTaskOpts] = useState<{
    date?: string;
    stage?: TaskStage;
    modelId?: string;
  } | null>(null);

  const loadProjectsOverview = useCallback(async () => {
    const [list, allM, allT] = await Promise.all([
      api.listProjectsOverview(),
      api.listModels(),
      api.listTasks()
    ]);
    setProjects(list);
    setGlobalModels(allM);
    setGlobalTasks(allT);
    return list;
  }, []);

  const loadProjectData = useCallback(async (projectId: string) => {
    const [m, t, r, a] = await Promise.all([
      api.listModels(projectId),
      api.listTasks({ planId: projectId }),
      api.listResults({ planId: projectId }),
      api.getAnalyticsOverview(projectId)
    ]);
    setModels(m);
    setTasks(t);
    setResults(r);
    setAnalytics(a);
  }, []);

  const refreshAll = useCallback(
    async (projectIdOverride?: string | null) => {
      try {
        setError(null);
        await loadProjectsOverview();
        const targetId =
          projectIdOverride !== undefined ? projectIdOverride : activeProjectId;
        if (targetId) {
          await loadProjectData(targetId);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to connect to the API server. Make sure MongoDB & apps/api are running."
        );
      } finally {
        setLoading(false);
      }
    },
    [activeProjectId, loadProjectData, loadProjectsOverview]
  );

  useEffect(() => {
    void refreshAll(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleOpenProject(projectId: string) {
    setActiveProjectId(projectId);
    setShowGlobalCalendar(false);
    setOpenModelId(null);
    setTab("dashboard");
    await loadProjectData(projectId);
  }

  async function handleBackToProjects() {
    setActiveProjectId(null);
    setShowGlobalCalendar(false);
    setOpenModelId(null);
    await loadProjectsOverview();
  }

  const activeProject = activeProjectId
    ? projects.find((p) => p._id === activeProjectId) ?? null
    : null;
  const activeModel = openModelId
    ? models.find((m) => m._id === openModelId) ?? null
    : null;
  const activeSummary = activeModel
    ? analytics?.modelSummaries.find((s) => s.modelId === activeModel._id)
    : null;

  const formattedToday = new Date().toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short"
  });

  const projectNavItems: Array<{
    id: ProjectTab;
    label: string;
    icon: typeof LayoutGrid;
  }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
    { id: "flow", label: "Flow Diagrams", icon: GitBranch },
    { id: "kanban", label: "Kanban & Tasks", icon: Kanban },
    { id: "categories", label: "Categories View", icon: Layers },
    { id: "models", label: "Models Catalogue", icon: BookOpen }
  ];

  return (
    <div className="min-h-screen w-full bg-white text-[#111317] flex">
      <div className="w-full min-h-screen bg-white flex overflow-x-clip">
        {/* Slim Left Icon Rail (Sticky Throughout Page Scroll) */}
        <aside className="hidden md:flex sticky top-0 h-screen self-start flex-col items-center justify-between w-[72px] shrink-0 border-r border-[#efefef] py-5 bg-white z-30">
          <button
            type="button"
            onClick={() => void handleBackToProjects()}
            className="flex flex-col items-center gap-1 group shrink-0"
            title="Standard360 (S360) — Your Pillars"
          >
            <span className="w-10 h-10 rounded-xl flex items-center justify-center p-1 group-hover:bg-[#f2f4f7] transition-colors">
              <img
                src="/logo.png"
                alt="Standard360 logo"
                className="w-8 h-8 object-contain"
              />
            </span>
            <span className="text-[10px] font-bold tracking-widest text-[#111317]">
              S360
            </span>
          </button>

          <nav
            className="flex-1 w-full my-3 overflow-y-auto no-scrollbar flex flex-col items-center"
            aria-label="Main navigation"
          >
            <div className="my-auto flex flex-col items-center gap-3 py-1">
            {/* Pillars Landing Home Icon */}
            <button
              type="button"
              onClick={() => void handleBackToProjects()}
              title="Your Pillars"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                !activeProjectId && !showGlobalCalendar
                  ? "bg-[#111317] text-white shadow-xs"
                  : "bg-[#f2f4f7] text-[#64748b] hover:bg-[#e6eaf0] hover:text-[#111317]"
              }`}
            >
              <FolderKanban className="w-[18px] h-[18px]" />
            </button>

            {/* Global Calendar View Icon (always accessible everywhere!) */}
            <button
              type="button"
              onClick={async () => {
                setOpenModelId(null);
                setShowGlobalCalendar(true);
                await loadProjectsOverview();
              }}
              title="Calendar View"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                showGlobalCalendar
                  ? "bg-[#111317] text-white shadow-xs"
                  : "bg-[#f2f4f7] text-[#64748b] hover:bg-[#e6eaf0] hover:text-[#111317]"
              }`}
            >
              <CalendarDays className="w-[18px] h-[18px]" />
            </button>

            {/* Project-scoped tabs (visible when a project is open) */}
            {activeProjectId && (
              <>
                <div className="w-5 h-px bg-[#e5e5e5] my-0.5" />
                {projectNavItems.map(({ id, label, icon: Icon }) => {
                  const active = tab === id && !openModelId && !showGlobalCalendar;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setOpenModelId(null);
                        setShowGlobalCalendar(false);
                        setTab(id);
                      }}
                      title={label}
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                        active
                          ? "bg-[#111317] text-white shadow-xs"
                          : "bg-[#f2f4f7] text-[#64748b] hover:bg-[#e6eaf0] hover:text-[#111317]"
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setQuickTaskOpts({})}
                  title="Quick Assign Task"
                  className="w-10 h-10 rounded-full flex items-center justify-center bg-[#f5f5f5] text-[#52525b] hover:bg-[#161618] hover:text-white transition-all shrink-0"
                >
                  <Plus className="w-[18px] h-[18px]" />
                </button>
              </>
            )}
            </div>
          </nav>

          <button
            type="button"
            onClick={() => void refreshAll(activeProjectId)}
            title="Sync & Refresh"
            className="w-9 h-9 rounded-full border border-[#e5e5e5] flex items-center justify-center text-[#52525b] hover:border-[#161618] hover:text-[#161618] shrink-0"
          >
            <Compass className="w-4 h-4" />
          </button>
        </aside>

        {/* Right Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Minimalist Pill Header */}
          <header className="px-3.5 sm:px-6 lg:px-8 pt-3.5 sm:pt-5 pb-2.5 sm:pb-3 flex flex-wrap items-center justify-between gap-2.5">
            {/* Left Pill */}
            <div className="flex items-center gap-2 min-w-0 flex-1 sm:flex-initial">
              {activeProjectId && (
                <button
                  type="button"
                  onClick={() => void handleBackToProjects()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full border border-[#eaeaea] bg-white text-xs font-semibold text-[#161618] hover:border-[#161618] shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline sm:inline">Pillars</span>
                </button>
              )}

              <div className="inline-flex items-center gap-2 sm:gap-2.5 pl-1.5 pr-3 sm:pl-2 sm:pr-4 py-1 sm:py-1.5 rounded-full border border-[#eaeaea] bg-white min-w-0 max-w-full">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-[#e6eaf0] p-1 flex items-center justify-center shrink-0">
                  <img
                    src="/logo.png"
                    alt="S360"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  {activeProjectId ? (
                    <select
                      value={activeProjectId}
                      onChange={(e) => void handleOpenProject(e.target.value)}
                      aria-label="Switch Pillar"
                      className="text-xs font-semibold text-[#111317] bg-transparent focus:outline-none cursor-pointer max-w-[140px] sm:max-w-[230px] truncate block"
                    >
                      {projects.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="text-xs font-bold text-[#111317] truncate">
                      Standard360
                    </div>
                  )}
                  <div className="text-[11px] text-[#64748b] leading-none mt-0.5">
                    Rajagopal &middot; S360
                  </div>
                </div>
                <div className="hidden lg:flex items-center gap-2 pl-2 ml-1 border-l border-[#efefef] text-[#161618]">
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Right Pills */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="hidden lg:inline-flex items-center px-4 py-2 rounded-full border border-[#eaeaea] bg-white text-xs font-medium text-[#111317]">
                Hi Raja
              </div>
              <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full border border-[#eaeaea] bg-white text-xs font-medium text-[#161618]">
                <Calendar className="w-3.5 h-3.5 text-[#71717a] hidden sm:inline" />
                <span className="whitespace-nowrap">{formattedToday}</span>
                <span className="w-5 h-5 rounded-full bg-[#161618] text-white text-[10px] font-bold flex items-center justify-center">
                  {activeProjectId
                    ? analytics?.kpis.activeModels ?? 0
                    : projects.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void refreshAll(activeProjectId)}
                title="Refresh"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[#eaeaea] bg-white inline-flex items-center justify-center text-[#52525b] hover:border-[#161618]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </header>

          {/* Main Workspace Area (extra bottom padding on mobile for sticky bottom dock) */}
          <main className="flex-1 px-3.5 sm:px-6 lg:px-8 pb-24 md:pb-8 pt-2 overflow-y-auto overflow-x-hidden">
            {error && (
              <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-center justify-between gap-2">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => void refreshAll(activeProjectId)}
                  className="px-3 py-1 rounded-full bg-white border border-red-200 font-semibold"
                >
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div className="bento-card p-12 text-center text-sm text-[#71717a]">
                Loading Your Pillars...
              </div>
            ) : showGlobalCalendar ? (
              /* GLOBAL CALENDAR VIEW (ACROSS ALL PILLARS & MODELS) */
              <CalendarViewPage
                pillars={projects}
                activePillarId={activeProjectId}
                allModels={globalModels}
                allTasks={globalTasks}
                onCreateSchedule={async (payload) => {
                  await api.createTask({
                    ...payload,
                    stage: "backlog"
                  });
                  await refreshAll(activeProjectId);
                  showToast(
                    `Scheduled: "${payload.title}"`,
                    `${payload.date} · Added to Calendar & Backlog`
                  );
                }}
                onToggleTask={async (t) => {
                  await api.updateTask(t._id, { done: !t.done });
                  await refreshAll(activeProjectId);
                  showToast(
                    !t.done ? `Completed: "${t.title}"` : `Reopened: "${t.title}"`
                  );
                }}
                onDeleteTask={async (taskId) => {
                  await api.deleteTask(taskId);
                  await refreshAll(activeProjectId);
                  showToast("Scheduled task deleted");
                }}
                onOpenModel={async (modelId, pillarId) => {
                  setShowGlobalCalendar(false);
                  setActiveProjectId(pillarId);
                  await loadProjectData(pillarId);
                  setOpenModelId(modelId);
                }}
              />
            ) : !activeProjectId ? (
              /* LANDING PAGE: ALL PROJECTS */
              <ProjectsLandingPage
                projects={projects}
                onOpenProject={(id) => void handleOpenProject(id)}
                onNewProject={(domain) => setNewProjectDomain(domain ?? null)}
                onDeleteProject={async (id) => {
                  await api.deletePlan(id);
                  await loadProjectsOverview();
                  showToast("Pillar deleted");
                }}
              />
            ) : activeModel ? (
              /* DEDICATED FULL-PAGE MODEL PLANNING VIEW */
              <ModelPlanningPage
                model={activeModel}
                tasks={tasks.filter((t) => t.modelId === activeModel._id)}
                results={results.filter((r) => r.modelId === activeModel._id)}
                progress={activeSummary?.progress ?? 0}
                onBack={() => setOpenModelId(null)}
                onEditModel={() => setEditingModel(activeModel)}
                onStatusChange={async (status: ModelStatus) => {
                  await api.updateModel(activeModel._id, { status });
                  await loadProjectData(activeProjectId);
                  showToast(
                    status === "active"
                      ? `Activated: ${activeModel.title}`
                      : `Updated status: ${status.replace("-", " ")}`
                  );
                }}
                onCreateTask={async (payload) => {
                  await api.createTask(payload);
                  await loadProjectData(activeProjectId);
                  showToast(
                    `Task created: "${payload.title}"`,
                    "Added to Task Backlog"
                  );
                }}
                onMoveStage={async (taskId, stage) => {
                  await api.updateTask(taskId, { stage });
                  await loadProjectData(activeProjectId);
                  const stageLabel =
                    stage === "this-week"
                      ? "To Do"
                      : stage.replace("-", " ");
                  showToast(`Moved task to ${stageLabel}`);
                }}
                onToggleTask={async (t) => {
                  await api.updateTask(t._id, { done: !t.done });
                  await loadProjectData(activeProjectId);
                  showToast(
                    !t.done ? `Completed: "${t.title}"` : `Reopened: "${t.title}"`
                  );
                }}
                onUpdateSubtasks={async (taskId, subtasks) => {
                  const prevCount =
                    tasks.find((item) => item._id === taskId)?.subtasks?.length ?? 0;
                  await api.updateTask(taskId, { subtasks });
                  await loadProjectData(activeProjectId);
                  showToast(
                    subtasks.length > prevCount
                      ? "Sub-task added"
                      : subtasks.length < prevCount
                      ? "Sub-task removed"
                      : "Sub-task updated"
                  );
                }}
                onDeleteTask={async (id) => {
                  await api.deleteTask(id);
                  await loadProjectData(activeProjectId);
                  showToast("Task deleted");
                }}
                onCreateResult={async (payload) => {
                  await api.createResult(payload);
                  await loadProjectData(activeProjectId);
                  showToast(`Result logged: "${payload.metric}"`);
                }}
                onDeleteResult={async (id) => {
                  await api.deleteResult(id);
                  await loadProjectData(activeProjectId);
                  showToast("Result deleted");
                }}
                onNotify={showToast}
              />
            ) : (
              /* PROJECT-SCOPED WORKSPACE TABS */
              <>
                {tab === "dashboard" && (
                  <DashboardPage
                    activePlan={activeProject}
                    analytics={analytics}
                    tasks={tasks}
                    onOpenModel={(id) => setOpenModelId(id)}
                    onActivateModel={async (modelId) => {
                      await api.updateModel(modelId, { status: "active" });
                      await loadProjectData(activeProjectId);
                      showToast("Model activated for current phase");
                    }}
                    onToggleStar={async (modelId, nextStarred) => {
                      await api.updateModel(modelId, { isStarred: nextStarred });
                      await loadProjectData(activeProjectId);
                      showToast(nextStarred ? "Model pinned" : "Model unpinned");
                    }}
                    onToggleTask={async (t) => {
                      await api.updateTask(t._id, { done: !t.done });
                      await loadProjectData(activeProjectId);
                      showToast(
                        !t.done ? `Completed: "${t.title}"` : `Reopened: "${t.title}"`
                      );
                    }}
                    onNewPlan={() => setNewProjectDomain(null)}
                    onNewModel={() => setEditingModel(null)}
                    onQuickAddTask={() => setQuickTaskOpts({})}
                    onGoToKanban={() => setTab("kanban")}
                    onGoToFlow={() => setTab("flow")}
                  />
                )}

                {tab === "flow" && (
                  <FlowPlannerPage
                    models={models}
                    tasks={tasks}
                    onAddModel={() => setEditingModel(null)}
                    onOpenModel={(id) => setOpenModelId(id)}
                    onCreateStepTask={async ({
                      modelId,
                      title,
                      flowNodeId,
                      flowNodeTitle
                    }) => {
                      await api.createTask({
                        modelId,
                        flowNodeId,
                        flowNodeTitle,
                        title,
                        phase: "Phase 1: Research & Validation",
                        stage: "backlog",
                        cadence: "weekly",
                        date: todayStr(),
                        deadline: addDays(todayStr(), 4),
                        priority: "medium"
                      });
                      await loadProjectData(activeProjectId);
                      showToast(
                        `Task created: "${title}"`,
                        `Linked to ${flowNodeTitle} · Added to Backlog`
                      );
                    }}
                    onToggleTask={async (t) => {
                      await api.updateTask(t._id, { done: !t.done });
                      await loadProjectData(activeProjectId);
                      showToast(
                        !t.done ? `Completed: "${t.title}"` : `Reopened: "${t.title}"`
                      );
                    }}
                    onUpdateSubtasks={async (taskId, subtasks) => {
                      const prevCount =
                        tasks.find((item) => item._id === taskId)?.subtasks?.length ?? 0;
                      await api.updateTask(taskId, { subtasks });
                      await loadProjectData(activeProjectId);
                      showToast(
                        subtasks.length > prevCount
                          ? "Sub-task added"
                          : subtasks.length < prevCount
                          ? "Sub-task removed"
                          : "Sub-task updated"
                      );
                    }}
                    onDeleteTask={async (id) => {
                      await api.deleteTask(id);
                      await loadProjectData(activeProjectId);
                      showToast("Task deleted");
                    }}
                    onGoToKanban={() => setTab("kanban")}
                    onNotify={showToast}
                  />
                )}

                {tab === "kanban" && (
                  <KanbanPlannerPage
                    models={models}
                    tasks={tasks}
                    onMoveStage={async (taskId, stage) => {
                      await api.updateTask(taskId, { stage });
                      await loadProjectData(activeProjectId);
                      const stageLabel =
                        stage === "this-week"
                          ? "To Do"
                          : stage.replace("-", " ");
                      showToast(`Moved task to ${stageLabel}`);
                    }}
                    onToggleTask={async (t) => {
                      await api.updateTask(t._id, { done: !t.done });
                      await loadProjectData(activeProjectId);
                      showToast(
                        !t.done ? `Completed: "${t.title}"` : `Reopened: "${t.title}"`
                      );
                    }}
                    onUpdateSubtasks={async (taskId, subtasks) => {
                      const prevCount =
                        tasks.find((item) => item._id === taskId)?.subtasks?.length ?? 0;
                      await api.updateTask(taskId, { subtasks });
                      await loadProjectData(activeProjectId);
                      showToast(
                        subtasks.length > prevCount
                          ? "Sub-task added"
                          : subtasks.length < prevCount
                          ? "Sub-task removed"
                          : "Sub-task updated"
                      );
                    }}
                    onDeleteTask={async (id) => {
                      await api.deleteTask(id);
                      await loadProjectData(activeProjectId);
                      showToast("Task deleted");
                    }}
                    onOpenModel={(id) => setOpenModelId(id)}
                    onQuickAddTask={(opts) => setQuickTaskOpts(opts)}
                  />
                )}

                {tab === "categories" && (
                  <CategoriesPage
                    models={models}
                    analytics={analytics}
                    onOpenModel={(id) => setOpenModelId(id)}
                    onActivateModel={async (modelId) => {
                      await api.updateModel(modelId, { status: "active" });
                      await loadProjectData(activeProjectId);
                      showToast("Model activated");
                    }}
                    onNewModel={() => setEditingModel(null)}
                    onStatusChange={async (id: string, status: ModelStatus) => {
                      await api.updateModel(id, { status });
                      await loadProjectData(activeProjectId);
                      showToast(`Model status updated: ${status.replace("-", " ")}`);
                    }}
                  />
                )}

                {tab === "models" && (
                  <ModelsHubPage
                    models={models}
                    analytics={analytics}
                    onOpenModel={(id) => setOpenModelId(id)}
                    onEditModel={(m) => setEditingModel(m)}
                    onNewModel={() => setEditingModel(null)}
                    onStatusChange={async (id: string, status: ModelStatus) => {
                      await api.updateModel(id, { status });
                      await loadProjectData(activeProjectId);
                      showToast(`Model status updated: ${status.replace("-", " ")}`);
                    }}
                  />
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Sticky Liquid Mobile Bottom Navigation Dock */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#eaeaea] px-2 py-2 flex items-center justify-around gap-1 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.1)]"
      >
        <button
          type="button"
          onClick={() => void handleBackToProjects()}
          className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl text-[10px] font-semibold transition-colors ${
            !activeProjectId && !showGlobalCalendar
              ? "bg-[#111317] text-white"
              : "text-[#64748b]"
          }`}
        >
          <FolderKanban className="w-4 h-4" />
          <span>Pillars</span>
        </button>

        <button
          type="button"
          onClick={async () => {
            setOpenModelId(null);
            setShowGlobalCalendar(true);
            await loadProjectsOverview();
          }}
          className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl text-[10px] font-semibold transition-colors ${
            showGlobalCalendar
              ? "bg-[#111317] text-white"
              : "text-[#64748b]"
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>Calendar</span>
        </button>

        {activeProjectId ? (
          <>
            {projectNavItems.map(({ id, icon: Icon }) => {
              const active = tab === id && !openModelId && !showGlobalCalendar;
              const shortLabel =
                id === "dashboard"
                  ? "Dash"
                  : id === "flow"
                  ? "Flow"
                  : id === "kanban"
                  ? "Kanban"
                  : id === "categories"
                  ? "Groups"
                  : "Models";
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setOpenModelId(null);
                    setShowGlobalCalendar(false);
                    setTab(id);
                  }}
                  className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[10px] font-semibold transition-colors ${
                    active
                      ? "bg-[#111317] text-white"
                      : "text-[#64748b]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{shortLabel}</span>
                </button>
              );
            })}
          </>
        ) : (
          <button
            type="button"
            onClick={() => setNewProjectDomain(null)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#161618] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Pillar</span>
          </button>
        )}
      </nav>

      {/* Modals */}
      {editingModel !== undefined && activeProjectId && (
        <ModelFormModal
          existing={editingModel}
          allModels={models}
          onClose={() => setEditingModel(undefined)}
          onSubmit={async (payload) => {
            if (editingModel) {
              await api.updateModel(editingModel._id, payload);
              showToast(`Model updated: "${payload.title}"`);
            } else {
              await api.createModel({ ...payload, planId: activeProjectId });
              showToast(`Model created: "${payload.title}"`);
            }
            await loadProjectData(activeProjectId);
          }}
          onDelete={async (id) => {
            await api.deleteModel(id);
            if (openModelId === id) setOpenModelId(null);
            await loadProjectData(activeProjectId);
            showToast("Business model deleted");
          }}
        />
      )}

      {quickTaskOpts !== null && activeProjectId && (
        <QuickTaskModal
          models={models}
          defaultModelId={quickTaskOpts.modelId}
          defaultDate={quickTaskOpts.date}
          defaultStage={quickTaskOpts.stage}
          onClose={() => setQuickTaskOpts(null)}
          onSubmit={async (payload) => {
            await api.createTask(payload);
            await loadProjectData(activeProjectId);
            showToast(
              `Task created: "${payload.title}"`,
              "Added to Kanban Board"
            );
          }}
        />
      )}

      {newProjectDomain !== undefined && (
        <PlanFormModal
          defaultDomain={newProjectDomain ?? undefined}
          onClose={() => setNewProjectDomain(undefined)}
          onSubmit={async (payload) => {
            const created = await api.createPlan(payload);
            await loadProjectsOverview();
            await handleOpenProject(created._id);
            showToast(`Pillar created: "${created.title}"`);
          }}
        />
      )}

      {/* Global Pop Toast Notification (Top Center) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] max-w-md w-[calc(100%-32px)] sm:w-auto rounded-2xl bg-[#111317] text-white px-4 py-3 shadow-2xl border border-white/10 flex items-start gap-3"
        >
          <CheckCircle2 className="w-4 h-4 text-[#60a5fa] shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold leading-snug">
              {toast.title}
            </div>
            {toast.subtitle && (
              <div className="text-[11px] text-white/70 mt-0.5">
                {toast.subtitle}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-white/50 hover:text-white shrink-0"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
