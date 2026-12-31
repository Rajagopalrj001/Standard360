import { useEffect, useState } from "react";
import {
  PARTS_META,
  type AnalyticsOverviewDTO,
  type BusinessModelDTO,
  type WorkflowNodePosition
} from "@app/shared";
import { RotateCcw } from "lucide-react";

interface Props {
  models: BusinessModelDTO[];
  analytics: AnalyticsOverviewDTO | null;
  savedPositions: WorkflowNodePosition[];
  onSavePositions: (positions: WorkflowNodePosition[]) => Promise<void>;
  onResetPositions: () => Promise<void>;
  onOpenModel: (id: string) => void;
}

const COL_MAP: Record<string, number> = {
  "part-4": 0,
  "part-1": 1,
  "part-2": 2,
  "part-3": 3,
  custom: 4
};

export function WorkflowPage({
  models,
  analytics,
  savedPositions,
  onSavePositions,
  onResetPositions,
  onOpenModel
}: Props) {
  const [coords, setCoords] = useState<Record<string, { x: number; y: number }>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const summaryMap = new Map(
    (analytics?.modelSummaries ?? []).map((s) => [s.modelId, s])
  );

  useEffect(() => {
    const savedMap = new Map(savedPositions.map((p) => [p.modelId, p]));
    const colCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
    const next: Record<string, { x: number; y: number }> = {};

    models.forEach((m) => {
      const col = COL_MAP[m.partId] ?? 4;
      const row = colCounts[col]++;
      const saved = savedMap.get(m._id);
      next[m._id] = saved
        ? { x: saved.x, y: saved.y }
        : { x: 32 + col * 310, y: 32 + row * 146 };
    });

    setCoords(next);
  }, [models, savedPositions]);

  function startDrag(e: React.PointerEvent, modelId: string) {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origin = coords[modelId] ?? { x: 32, y: 32 };
    let moved = false;
    setDraggingId(modelId);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      setCoords((prev) => ({
        ...prev,
        [modelId]: {
          x: Math.max(8, Math.round(origin.x + dx)),
          y: Math.max(8, Math.round(origin.y + dy))
        }
      }));
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDraggingId(null);

      if (moved) {
        const finalX = Math.max(8, Math.round(origin.x + (ev.clientX - startX)));
        const finalY = Math.max(8, Math.round(origin.y + (ev.clientY - startY)));
        void onSavePositions([{ modelId, x: finalX, y: finalY }]);
      } else {
        onOpenModel(modelId);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-600">
          Drag any workflow block to move it (positions save to MongoDB). Click a block to manage its tasks, deadlines, and results.
        </span>
        <button
          type="button"
          onClick={() => void onResetPositions()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-medium text-slate-700 hover:border-blue-500"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Positions
        </button>
      </div>

      <div className="wf-grid-bg relative w-full h-[calc(100vh-190px)] min-h-[540px] rounded-2xl border border-slate-200 overflow-auto shadow-inner">
        <div className="relative w-[1720px] h-[1450px]">
          {/* SVG Bezier Wires */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {models.map((m, idx) => {
              const next = models[idx + 1];
              if (!next || next.partId !== m.partId) return null;
              const a = coords[m._id];
              const b = coords[next._id];
              if (!a || !b) return null;
              const part = PARTS_META.find((p) => p.id === m.partId) ?? PARTS_META[4];
              const x1 = a.x + 135;
              const y1 = a.y + 108;
              const x2 = b.x + 135;
              const y2 = b.y;
              const midY = (y1 + y2) / 2;
              return (
                <path
                  key={`${m._id}-${next._id}`}
                  d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                  fill="none"
                  stroke={part.color}
                  strokeWidth={2}
                  strokeOpacity={0.5}
                />
              );
            })}
          </svg>

          {/* Movable Model Nodes */}
          {models.map((m) => {
            const pos = coords[m._id] ?? { x: 32, y: 32 };
            const part = PARTS_META.find((p) => p.id === m.partId) ?? PARTS_META[4];
            const sum = summaryMap.get(m._id);
            const progress = sum?.progress ?? 0;
            const isDragging = draggingId === m._id;

            return (
              <div
                key={m._id}
                onPointerDown={(e) => startDrag(e, m._id)}
                style={{
                  left: pos.x,
                  top: pos.y,
                  borderLeft: `4px solid ${part.color}`
                }}
                className={`absolute w-[272px] rounded-xl border bg-white p-3.5 select-none transition-shadow ${
                  isDragging
                    ? "cursor-grabbing z-50 border-blue-600 shadow-xl ring-2 ring-blue-200"
                    : "cursor-grab border-slate-200 shadow-xs hover:border-blue-400 hover:shadow-md"
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-mono font-bold" style={{ color: part.color }}>
                    {m.code}
                  </span>
                  <span className="font-mono font-bold text-slate-800">{progress}%</span>
                </div>
                <div className="text-xs font-bold text-slate-900 truncate mb-2">
                  {m.title}
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden mb-2">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${progress}%`, backgroundColor: part.color }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {sum?.doneTasks ?? 0}/{sum?.totalTasks ?? 0} tasks
                  </span>
                  <span className="text-blue-600 font-medium">Open &rarr;</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
