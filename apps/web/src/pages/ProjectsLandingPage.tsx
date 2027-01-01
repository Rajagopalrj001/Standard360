import type { ProjectDomain, ProjectSummaryDTO } from "@app/shared";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  HeartPulse,
  Plus,
  Sparkles,
  Trash2,
  Wallet
} from "lucide-react";
import { ConfirmPopover } from "../components/ConfirmPopover";

interface Props {
  projects: ProjectSummaryDTO[];
  onOpenProject: (projectId: string) => void;
  onNewProject: (defaultDomain?: ProjectDomain) => void;
  onDeleteProject: (projectId: string) => Promise<void>;
}

const DOMAIN_META: Record<
  ProjectDomain,
  { label: string; icon: typeof Building2 }
> = {
  business: { label: "Business", icon: Building2 },
  career: { label: "Job & Career", icon: Briefcase },
  health: { label: "Personal Health", icon: HeartPulse },
  learning: { label: "Learning", icon: BookOpen },
  finance: { label: "Finance", icon: Wallet },
  personal: { label: "Personal", icon: Sparkles }
};

export function ProjectsLandingPage({
  projects,
  onOpenProject,
  onNewProject,
  onDeleteProject
}: Props) {
  const activePillars = projects.filter(
    (p) => p.activeModels > 0 || p.totalTasks > 0
  ).length;
  const totalDoneTasks = projects.reduce((s, p) => s + p.doneTasks, 0);
  const totalTasks = projects.reduce((s, p) => s + p.totalTasks, 0);
  const totalResults = projects.reduce((s, p) => s + p.totalResults, 0);

  return (
    <div className="space-y-6">
      {/* Editorial Hero Header */}
      <section className="flex flex-wrap items-end justify-between gap-4 pt-1">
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
              Standard360
            </div>
            <h1 className="fluid-display font-semibold text-[#111317] tracking-tight">
              Your Pillars
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNewProject()}
          className="inline-flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full bg-[#161618] text-white text-xs font-semibold hover:bg-[#27272a] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Pillar</span>
          <span className="w-7 h-7 rounded-full bg-white text-[#161618] flex items-center justify-center">
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </section>

      {/* Cross-Project KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bento-card px-5 py-4">
          <div className="text-xs text-[#8e8e93] mb-1">Total Pillars</div>
          <div className="text-2xl font-bold text-[#161618] tabular-nums">
            {projects.length}
          </div>
        </div>
        <div className="bento-card px-5 py-4">
          <div className="text-xs text-[#8e8e93] mb-1">Active Pillars</div>
          <div className="text-2xl font-bold text-[#161618] tabular-nums">
            {activePillars}
            <span className="text-sm font-normal text-[#8e8e93]">
              /{projects.length}
            </span>
          </div>
        </div>
        <div className="bento-card px-5 py-4">
          <div className="text-xs text-[#8e8e93] mb-1">Tasks Completed</div>
          <div className="text-2xl font-bold text-[#161618] tabular-nums">
            {totalDoneTasks}
            <span className="text-sm font-normal text-[#8e8e93]">
              /{totalTasks}
            </span>
          </div>
        </div>
        <div className="bento-card px-5 py-4">
          <div className="text-xs text-[#8e8e93] mb-1">Logged Results</div>
          <div className="text-2xl font-bold text-[#161618] tabular-nums">
            {totalResults}
          </div>
        </div>
      </section>

      {/* Projects Bento Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {projects.map((project) => {
          const domainMeta =
            DOMAIN_META[project.domain] ?? DOMAIN_META.personal;
          const DomainIcon = domainMeta.icon;
          const ringR = 26;
          const ringCirc = 2 * Math.PI * ringR;
          const ringOffset =
            ringCirc - (project.averageProgress / 100) * ringCirc;

          return (
            <article
              key={project._id}
              onClick={() => onOpenProject(project._id)}
              className="group bento-card-white p-6 hover:border-[#161618] hover:shadow-[0_14px_34px_-16px_rgba(0,0,0,0.12)] transition-all cursor-pointer flex flex-col justify-between gap-5 min-h-[240px]"
            >
              <div className="space-y-3">
                {/* Top Row: Domain Badge + Progress Ring */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f4f5f3] text-[11px] font-semibold text-[#161618]">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: project.color }}
                      />
                      <DomainIcon className="w-3 h-3" />
                      <span>{domainMeta.label}</span>
                    </span>
                    <h2 className="text-lg font-bold text-[#161618] leading-snug">
                      {project.title}
                    </h2>
                  </div>

                  {/* Acid-Lime Progress Ring */}
                  <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
                      <circle
                        cx="32"
                        cy="32"
                        r={ringR}
                        fill="none"
                        stroke="#efefef"
                        strokeWidth="6"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r={ringR}
                        fill="none"
                        stroke="#1371f4"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={ringCirc}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <span className="absolute text-xs font-bold text-[#161618] tabular-nums">
                      {project.averageProgress}%
                    </span>
                  </div>
                </div>

                {(project.vision || project.description) && (
                  <p className="text-xs text-[#71717a] leading-relaxed line-clamp-2">
                    {project.vision || project.description}
                  </p>
                )}

                {/* Metrics Strip */}
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="rounded-xl bg-[#fafafa] border border-[#f0f0f0] px-3 py-2">
                    <div className="text-[11px] text-[#8e8e93]">Projects</div>
                    <div className="text-sm font-bold text-[#161618] tabular-nums">
                      {project.activeModels}/{project.totalModels}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#fafafa] border border-[#f0f0f0] px-3 py-2">
                    <div className="text-[11px] text-[#8e8e93]">Tasks</div>
                    <div className="text-sm font-bold text-[#161618] tabular-nums">
                      {project.doneTasks}/{project.totalTasks}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#fafafa] border border-[#f0f0f0] px-3 py-2">
                    <div className="text-[11px] text-[#8e8e93]">Results</div>
                    <div className="text-sm font-bold text-[#161618] tabular-nums">
                      {project.totalResults}
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-[#f1f1f1] flex items-center justify-between text-xs">
                {projects.length > 1 ? (
                  <ConfirmPopover
                    message="Delete this pillar and all its data?"
                    align="left"
                    onConfirm={() => onDeleteProject(project._id)}
                  >
                    {({ isOpen, toggle }) => (
                      <button
                        type="button"
                        onClick={toggle}
                        title="Delete pillar"
                        className={`inline-flex items-center gap-1 transition-opacity ${
                          isOpen
                            ? "opacity-100 text-red-600"
                            : "text-[#a1a1aa] hover:text-red-600 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    )}
                  </ConfirmPopover>
                ) : (
                  <span className="text-[11px] text-[#8e8e93]">
                    Primary pillar
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111317] text-white font-semibold group-hover:bg-[#1371f4] group-hover:text-white transition-colors">
                  Open Dashboard
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </article>
          );
        })}

        {/* Quick-Create Project Card */}
        <div className="rounded-[24px] border-2 border-dashed border-[#dcdcdc] bg-[#fafafa] p-6 flex flex-col justify-between gap-4 min-h-[240px]">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-full bg-[#111317] text-white flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-[#161618]">
              Add Another Pillar
            </h2>
            <p className="text-xs text-[#71717a] leading-relaxed">
              Create a dedicated pillar for your Job &amp; Career, Personal Health, Learning, or Finance — each with its own Dashboard, Projects, Flow Diagrams, Kanban, and Results.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNewProject("career")}
              className="px-3 py-1.5 rounded-full bg-white border border-[#e5e5e5] text-xs font-semibold text-[#161618] hover:border-[#161618]"
            >
              + Job &amp; Career
            </button>
            <button
              type="button"
              onClick={() => onNewProject("health")}
              className="px-3 py-1.5 rounded-full bg-white border border-[#e5e5e5] text-xs font-semibold text-[#161618] hover:border-[#161618]"
            >
              + Personal Health
            </button>
            <button
              type="button"
              onClick={() => onNewProject("personal")}
              className="px-3 py-1.5 rounded-full bg-[#161618] text-white text-xs font-semibold hover:bg-[#27272a]"
            >
              + Custom Pillar
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
