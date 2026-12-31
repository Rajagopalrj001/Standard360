import { PARTS_META, type AnalyticsOverviewDTO } from "@app/shared";

interface Props {
  analytics: AnalyticsOverviewDTO | null;
  onOpenModel: (id: string) => void;
}

export function AnalyticsPage({ analytics, onOpenModel }: Props) {
  if (!analytics) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading analytics...
      </div>
    );
  }

  const maxWeek = Math.max(
    1,
    ...analytics.weeklyVelocity.map((w) => Math.max(w.assigned, w.completed))
  );
  const maxMonth = Math.max(
    1,
    ...analytics.monthlyProgress.map((m) =>
      Math.max(m.tasksDone, m.resultsCount)
    )
  );
  const ranked = [...analytics.modelSummaries].sort(
    (a, b) => b.progress - a.progress || b.resultsCount - a.resultsCount
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Weekly Velocity */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Weekly Execution Progress (Last 8 Weeks)
              </h2>
              <p className="text-xs text-slate-500">
                Completed vs. Assigned tasks per week
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" />
                Done
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-200" />
                Assigned
              </span>
            </div>
          </div>

          <div className="grid grid-cols-8 gap-2 items-end h-44 pt-4">
            {analytics.weeklyVelocity.map((w) => {
              const hAll = Math.round((w.assigned / maxWeek) * 100);
              const hDone = Math.round((w.completed / maxWeek) * 100);
              return (
                <div
                  key={w.weekKey}
                  className="flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <div className="text-xs font-mono text-slate-500">
                    {w.completed}/{w.assigned}
                  </div>
                  <div className="w-full max-w-[34px] flex items-end justify-center gap-1 h-28">
                    <div
                      className="w-3 rounded-t bg-slate-200"
                      style={{ height: `${Math.max(4, hAll)}%` }}
                    />
                    <div
                      className="w-3 rounded-t bg-blue-600"
                      style={{ height: `${Math.max(w.completed ? 8 : 4, hDone)}%` }}
                    />
                  </div>
                  <div className="text-xs font-mono text-slate-500">
                    {w.weekKey.slice(5)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Monthly Progress */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Monthly Progress &amp; Results (Last 6 Months)
              </h2>
              <p className="text-xs text-slate-500">
                Tasks completed and concrete results logged per month
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-violet-600" />
                Tasks Done
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
                Results
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2 items-end h-44 pt-4">
            {analytics.monthlyProgress.map((m) => {
              const hT = Math.round((m.tasksDone / maxMonth) * 100);
              const hR = Math.round((m.resultsCount / maxMonth) * 100);
              return (
                <div
                  key={m.monthKey}
                  className="flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <div className="text-xs font-mono text-slate-500">
                    {m.tasksDone}t &middot; {m.resultsCount}r
                  </div>
                  <div className="w-full max-w-[40px] flex items-end justify-center gap-1.5 h-28">
                    <div
                      className="w-3.5 rounded-t bg-violet-600"
                      style={{ height: `${Math.max(4, hT)}%` }}
                    />
                    <div
                      className="w-3.5 rounded-t bg-emerald-600"
                      style={{ height: `${Math.max(4, hR)}%` }}
                    />
                  </div>
                  <div className="text-xs font-mono text-slate-500">
                    {m.monthKey}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Model-by-Model Comparison Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">
            Model-by-Model Progress &amp; Results Identification
          </h2>
          <p className="text-xs text-slate-500">
            Click any row to inspect tasks, deadlines, and logged results
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-4 font-semibold">Model</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold">Progress</th>
                <th className="py-2.5 px-4 font-semibold">Tasks</th>
                <th className="py-2.5 px-4 font-semibold">Latest Logged Result</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((s) => {
                const part =
                  PARTS_META.find((p) => p.id === s.partId) ?? PARTS_META[4];
                return (
                  <tr
                    key={s.modelId}
                    onClick={() => onOpenModel(s.modelId)}
                    className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <span
                        className="inline-block w-2 h-2 rounded-full mr-2"
                        style={{ backgroundColor: part.color }}
                      />
                      {s.title}
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-700">
                      {s.status.replace("-", " ")}
                    </td>
                    <td className="py-3 px-4 min-w-[140px]">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${s.progress}%`,
                              backgroundColor: part.color
                            }}
                          />
                        </div>
                        <span className="font-mono font-bold w-9 text-right">
                          {s.progress}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {s.doneTasks}/{s.totalTasks}
                    </td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">
                      {s.latestResult ? (
                        <>
                          <strong className="text-slate-900">
                            {s.latestResult.metric}
                          </strong>{" "}
                          — {s.latestResult.outcome}
                        </>
                      ) : (
                        "No results logged yet"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
