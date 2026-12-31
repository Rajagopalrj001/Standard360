import { useCallback, useEffect, useRef, useState } from "react";
import {
  PARTS_META,
  type BusinessModelDTO,
  type FlowStepEdge,
  type FlowStepKind,
  type FlowStepNode
} from "@app/shared";
import {
  Check,
  CheckSquare,
  Crosshair,
  Edit3,
  Link2,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  Unlink,
  X
} from "lucide-react";
import { api } from "../api/client";

interface Props {
  model: BusinessModelDTO;
  onCreateTaskFromStep?: (stepLabel: string, stepDetail: string) => Promise<void>;
}

const NODE_W = 280;
const NODE_H = 134;

const KIND_STYLE: Record<
  FlowStepKind,
  { badge: string; dot: string; bg: string }
> = {
  target: { badge: "TARGET MARKET", dot: "#2563eb", bg: "#eff6ff" },
  step: { badge: "EXECUTION STEP", dot: "#161618", bg: "#f4f5f3" },
  outcome: { badge: "MODEL GOAL", dot: "#059669", bg: "#ecfdf5" },
  custom: { badge: "CUSTOM STEP", dot: "#7c3aed", bg: "#f5f3ff" }
};

export function ModelFlowCanvas({ model, onCreateTaskFromStep }: Props) {
  const [nodes, setNodes] = useState<FlowStepNode[]>([]);
  const [edges, setEdges] = useState<FlowStepEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const [connectMode, setConnectMode] = useState(false);
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [edgeLabelDraft, setEdgeLabelDraft] = useState("");

  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editDetail, setEditDetail] = useState("");

  const [createdTaskNotice, setCreatedTaskNotice] = useState<string | null>(null);
  const [zoom, setZoom] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 0.78 : 1
  );

  const boardRef = useRef<HTMLDivElement | null>(null);
  const part = PARTS_META.find((p) => p.id === model.partId) ?? PARTS_META[4];

  const loadFlow = useCallback(async () => {
    setLoading(true);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setEditingNodeId(null);
    setConnectMode(false);
    setConnectFromId(null);
    try {
      const flow = await api.getModelFlow(model._id);
      setNodes(flow.nodes);
      setEdges(flow.edges);
    } finally {
      setLoading(false);
    }
  }, [model._id]);

  useEffect(() => {
    void loadFlow();
  }, [loadFlow]);

  async function persist(nextNodes: FlowStepNode[], nextEdges: FlowStepEdge[]) {
    setSaving(true);
    try {
      await api.saveModelFlow(model._id, {
        nodes: nextNodes,
        edges: nextEdges
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleAddStepNode() {
    const last = nodes[nodes.length - 1];
    const newId = `n-custom-${Date.now()}`;
    const newNode: FlowStepNode = {
      id: newId,
      kind: "custom",
      label: `Custom Step ${nodes.length + 1}`,
      detail: "Double-click to edit this workflow step.",
      x: last ? Math.min(1100, last.x + 120) : 60,
      y: last ? last.y + 165 : 60
    };
    const nextNodes = [...nodes, newNode];
    const nextEdges = last
      ? [
          ...edges,
          {
            id: `e-${last.id}-${newId}`,
            from: last.id,
            to: newId,
            label: ""
          }
        ]
      : edges;
    setNodes(nextNodes);
    setEdges(nextEdges);
    setSelectedNodeId(newId);
    await persist(nextNodes, nextEdges);
  }

  async function handleDeleteNode(nodeId: string) {
    const nextNodes = nodes.filter((n) => n.id !== nodeId);
    const nextEdges = edges.filter((e) => e.from !== nodeId && e.to !== nodeId);
    setNodes(nextNodes);
    setEdges(nextEdges);
    setSelectedNodeId(null);
    await persist(nextNodes, nextEdges);
  }

  async function handleConnectNode(nodeId: string) {
    if (!connectFromId) {
      setConnectFromId(nodeId);
      return;
    }
    if (connectFromId === nodeId) {
      setConnectFromId(null);
      return;
    }
    const exists = edges.some(
      (e) => e.from === connectFromId && e.to === nodeId
    );
    if (!exists) {
      const nextEdges: FlowStepEdge[] = [
        ...edges,
        {
          id: `e-${connectFromId}-${nodeId}-${Date.now()}`,
          from: connectFromId,
          to: nodeId,
          label: edgeLabelDraft.trim()
        }
      ];
      setEdges(nextEdges);
      await persist(nodes, nextEdges);
    }
    setConnectFromId(null);
    setEdgeLabelDraft("");
    setConnectMode(false);
  }

  async function handleDeleteEdge(edgeId: string) {
    const nextEdges = edges.filter((e) => e.id !== edgeId);
    setEdges(nextEdges);
    setSelectedEdgeId(null);
    await persist(nodes, nextEdges);
  }

  async function handleSaveNodeEdit(nodeId: string) {
    const nextNodes = nodes.map((n) =>
      n.id === nodeId
        ? {
            ...n,
            label: editLabel.trim() || n.label,
            detail: editDetail.trim()
          }
        : n
    );
    setNodes(nextNodes);
    setEditingNodeId(null);
    await persist(nextNodes, edges);
  }

  async function handleResetBlueprint() {
    setLoading(true);
    try {
      const flow = await api.resetModelFlow(model._id);
      setNodes(flow.nodes);
      setEdges(flow.edges);
      setZoom(1);
    } finally {
      setLoading(false);
    }
  }

  function startDrag(e: React.PointerEvent, node: FlowStepNode) {
    if ((e.target as HTMLElement).closest("button, input, textarea")) return;
    e.stopPropagation();

    if (connectMode) {
      void handleConnectNode(node.id);
      return;
    }

    const startX = e.clientX;
    const startY = e.clientY;
    const originX = node.x;
    const originY = node.y;
    let moved = false;

    setDraggingId(node.id);
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);

    let latestNodes = nodes;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      const nx = Math.max(16, Math.round(originX + dx));
      const ny = Math.max(16, Math.round(originY + dy));
      setNodes((prev) => {
        latestNodes = prev.map((n) =>
          n.id === node.id ? { ...n, x: nx, y: ny } : n
        );
        return latestNodes;
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDraggingId(null);
      if (moved) {
        void persist(latestNodes, edges);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function handleRecenter() {
    setZoom(1);
    if (boardRef.current) {
      boardRef.current.scrollTo({ left: 0, top: 0, behavior: "smooth" });
    }
  }

  const selectedEdge = selectedEdgeId
    ? edges.find((e) => e.id === selectedEdgeId) ?? null
    : null;

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white border border-[#eaeaea] rounded-2xl px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleAddStepNode()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#161618] text-white font-semibold hover:bg-[#27272a] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Step Node
          </button>

          <button
            type="button"
            onClick={() => {
              setConnectMode((v) => !v);
              setConnectFromId(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border font-semibold transition-colors ${
              connectMode
                ? "bg-[#1371f4] text-white border-[#1371f4]"
                : "bg-white text-[#111317] border-[#e6eaf0] hover:border-[#1371f4]"
            }`}
          >
            {connectMode ? (
              <Unlink className="w-3.5 h-3.5" />
            ) : (
              <Link2 className="w-3.5 h-3.5" />
            )}
            {connectMode
              ? connectFromId
                ? "Click Target Step..."
                : "Click Source Step..."
              : "Connect Steps"}
          </button>

          {connectMode && (
            <input
              type="text"
              value={edgeLabelDraft}
              onChange={(e) => setEdgeLabelDraft(e.target.value)}
              placeholder="Optional label (e.g., validate)"
              className="px-3 py-1.5 rounded-full border border-[#e5e5e5] bg-[#fafafa] text-xs text-[#161618] w-48 focus:outline-none focus:border-[#161618]"
            />
          )}

          {!connectMode && (
            <span className="text-[#8e8e93] hidden lg:inline">
              Pre-connected from this model&apos;s idea &middot; Drag steps, double-click to edit, or click +Task
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {saving && (
            <span className="text-[11px] text-[#8e8e93] font-medium">
              Saving...
            </span>
          )}
          <button
            type="button"
            onClick={() => void handleResetBlueprint()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#e5e5e5] bg-white font-medium text-[#161618] hover:border-[#161618]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Blueprint
          </button>
        </div>
      </div>

      {createdTaskNotice && (
        <div className="rounded-2xl border border-[#bfdbfe] bg-[#e8f2ff] px-4 py-2 text-xs font-medium text-[#122b6d] flex items-center justify-between">
          <span>Added to Kanban &amp; Tasks: &ldquo;{createdTaskNotice}&rdquo;</span>
          <button
            type="button"
            onClick={() => setCreatedTaskNotice(null)}
            className="p-0.5 text-[#52525b] hover:text-[#161618]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {selectedEdge && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#161618] bg-[#fafafa] px-4 py-2 text-xs">
          <span className="font-medium text-[#161618]">
            Selected arrow{selectedEdge.label ? `: "${selectedEdge.label}"` : ""}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleDeleteEdge(selectedEdge.id)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove Arrow
            </button>
            <button
              type="button"
              onClick={() => setSelectedEdgeId(null)}
              className="p-1 text-[#71717a]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Dedicated Single-Model Blueprint Canvas */}
      <div className="relative rounded-[24px] border border-[#eaeaea] bg-[#fcfcfc] overflow-hidden">
        {loading ? (
          <div className="h-[520px] flex items-center justify-center text-xs text-[#8e8e93]">
            Loading flow diagram for {model.title}...
          </div>
        ) : (
          <div
            ref={boardRef}
            onClick={() => {
              setSelectedNodeId(null);
              setSelectedEdgeId(null);
            }}
            className="wf-grid-bg relative w-full h-[62vh] sm:h-[calc(100vh-280px)] min-h-[420px] overflow-auto touch-pan-x touch-pan-y"
          >
            <div
              style={{
                width: 1400,
                height: 980,
                transform: `scale(${zoom})`,
                transformOrigin: "top left"
              }}
              className="relative"
            >
              {/* SVG Pre-Connected & Custom Flow Arrows */}
              <svg className="absolute inset-0 w-full h-full">
                <defs>
                  <marker
                    id="step-arrow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#161618" />
                  </marker>
                  <marker
                    id="step-arrow-selected"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#7c3aed" />
                  </marker>
                </defs>

                {edges.map((edge) => {
                  const a = nodes.find((n) => n.id === edge.from);
                  const b = nodes.find((n) => n.id === edge.to);
                  if (!a || !b) return null;

                  const sameRow = Math.abs(a.y - b.y) < 70;
                  let d = "";
                  let midX = 0;
                  let midY = 0;

                  if (sameRow) {
                    const forward = b.x >= a.x;
                    const x1 = forward ? a.x + NODE_W + 4 : a.x - 4;
                    const y1 = a.y + NODE_H / 2;
                    const x2 = forward ? b.x - 8 : b.x + NODE_W + 8;
                    const y2 = b.y + NODE_H / 2;
                    const dx = Math.max(40, Math.abs(x2 - x1) * 0.45);
                    d = `M ${x1} ${y1} C ${forward ? x1 + dx : x1 - dx} ${y1}, ${forward ? x2 - dx : x2 + dx} ${y2}, ${x2} ${y2}`;
                    midX = (x1 + x2) / 2;
                    midY = (y1 + y2) / 2;
                  } else {
                    const down = b.y >= a.y;
                    const x1 = a.x + NODE_W / 2;
                    const y1 = down ? a.y + NODE_H + 4 : a.y - 4;
                    const x2 = b.x + NODE_W / 2;
                    const y2 = down ? b.y - 8 : b.y + NODE_H + 8;
                    const dy = Math.max(40, Math.abs(y2 - y1) * 0.5);
                    d = `M ${x1} ${y1} C ${x1} ${down ? y1 + dy : y1 - dy}, ${x2} ${down ? y2 - dy : y2 + dy}, ${x2} ${y2}`;
                    midX = (x1 + x2) / 2;
                    midY = (y1 + y2) / 2;
                  }

                  const isSelected = selectedEdgeId === edge.id;

                  return (
                    <g
                      key={edge.id}
                      className="cursor-pointer"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setSelectedEdgeId(edge.id);
                        setSelectedNodeId(null);
                      }}
                    >
                      <path
                        d={d}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={16}
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke={isSelected ? "#7c3aed" : "#161618"}
                        strokeWidth={isSelected ? 2.6 : 1.9}
                        markerEnd={
                          isSelected
                            ? "url(#step-arrow-selected)"
                            : "url(#step-arrow)"
                        }
                      />
                      {edge.label && (
                        <g transform={`translate(${midX}, ${midY})`}>
                          <rect
                            x={-Math.max(28, edge.label.length * 3.6 + 10)}
                            y={-11}
                            width={Math.max(56, edge.label.length * 7.2 + 20)}
                            height={20}
                            rx={10}
                            fill="#ffffff"
                            stroke={isSelected ? "#7c3aed" : "#e5e5e5"}
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="#52525b"
                            fontSize="10"
                            fontWeight="600"
                          >
                            {edge.label}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Step Nodes */}
              {nodes.map((node) => {
                const st = KIND_STYLE[node.kind] ?? KIND_STYLE.step;
                const isDragging = draggingId === node.id;
                const isSelected = selectedNodeId === node.id;
                const isSource = connectFromId === node.id;
                const isEditing = editingNodeId === node.id;

                return (
                  <div
                    key={node.id}
                    onPointerDown={(e) => startDrag(e, node)}
                    onClick={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setEditingNodeId(node.id);
                      setEditLabel(node.label);
                      setEditDetail(node.detail);
                    }}
                    style={{
                      left: node.x,
                      top: node.y,
                      width: NODE_W,
                      minHeight: NODE_H
                    }}
                    className={`group absolute rounded-2xl border bg-white p-4 select-none flex flex-col justify-between transition-shadow ${
                      isSource
                        ? "border-[#1371f4] ring-2 ring-[#bfdbfe] shadow-lg z-40"
                        : isDragging
                        ? "cursor-grabbing z-50 border-[#161618] shadow-xl"
                        : isSelected
                        ? "cursor-grab border-[#161618] shadow-md z-30"
                        : connectMode
                        ? "cursor-crosshair border-[#d4d4d8] hover:border-[#161618]"
                        : "cursor-grab border-[#e5e5e5] shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:border-[#161618]"
                    }`}
                  >
                    {/* Hover Action Pills */}
                    {!isEditing && (
                      <div
                        className={`absolute -top-3.5 right-3 flex items-center gap-1 rounded-full border border-[#e5e5e5] bg-white px-1.5 py-0.5 shadow-xs transition-opacity ${
                          isSelected
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        <button
                          type="button"
                          title="Connect from this step"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConnectMode(true);
                            setConnectFromId(node.id);
                          }}
                          className="p-1 rounded-full text-[#64748b] hover:bg-[#e8f2ff] hover:text-[#1371f4]"
                        >
                          <Link2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Edit step text"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingNodeId(node.id);
                            setEditLabel(node.label);
                            setEditDetail(node.detail);
                          }}
                          className="p-1 rounded-full text-[#52525b] hover:bg-[#f4f5f3] hover:text-[#161618]"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Delete step"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteNode(node.id);
                          }}
                          className="p-1 rounded-full text-[#52525b] hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* Left & Right Connection Ports */}
                    <button
                      type="button"
                      title="Connect port"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConnectMode(true);
                        void handleConnectNode(node.id);
                      }}
                      className="w-3 h-3 rounded-full bg-white border-2 absolute -left-[7px] top-1/2 -translate-y-1/2 hover:scale-125 transition-transform"
                      style={{
                        borderColor: node.kind === "step" ? part.color : st.dot
                      }}
                    />
                    <button
                      type="button"
                      title="Connect port"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConnectMode(true);
                        void handleConnectNode(node.id);
                      }}
                      className="w-3 h-3 rounded-full bg-white border-2 absolute -right-[7px] top-1/2 -translate-y-1/2 hover:scale-125 transition-transform"
                      style={{
                        borderColor: node.kind === "step" ? part.color : st.dot
                      }}
                    />

                    {isEditing ? (
                      <div className="space-y-2 text-xs">
                        <input
                          autoFocus
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          placeholder="Step title"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#161618] font-semibold text-[#161618] focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          value={editDetail}
                          onChange={(e) => setEditDetail(e.target.value)}
                          placeholder="Step details..."
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#e5e5e5] text-[#52525b] focus:outline-none focus:border-[#161618]"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingNodeId(null)}
                            className="px-2.5 py-1 rounded-full border border-[#e5e5e5] text-[#52525b]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSaveNodeEdit(node.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1371f4] text-white font-semibold"
                          >
                            <Check className="w-3 h-3" />
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider"
                              style={{
                                backgroundColor: st.bg,
                                color: node.kind === "step" ? part.color : st.dot
                              }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{
                                  backgroundColor:
                                    node.kind === "step" ? part.color : st.dot
                                }}
                              />
                              {st.badge}
                            </span>
                          </div>

                          <div className="text-xs font-bold text-[#161618] leading-snug mb-1">
                            {node.label}
                          </div>
                          <p className="text-xs text-[#52525b] leading-relaxed line-clamp-3">
                            {node.detail}
                          </p>
                        </div>

                        {onCreateTaskFromStep && (
                          <div className="pt-2.5 mt-2 border-t border-[#f4f4f5] flex items-center justify-end">
                            <button
                              type="button"
                              onClick={async (e) => {
                                e.stopPropagation();
                                const taskTitle =
                                  node.kind === "step" && node.detail
                                    ? node.detail
                                    : node.label;
                                await onCreateTaskFromStep(
                                  taskTitle,
                                  node.detail
                                );
                                setCreatedTaskNotice(taskTitle);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#111317] px-2.5 py-1 rounded-full bg-[#f2f4f7] hover:bg-[#111317] hover:text-white transition-colors"
                            >
                              <CheckSquare className="w-3 h-3" />
                              + Create Task
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom-Right Floating Zoom & Recenter */}
        <div className="absolute right-4 bottom-4 z-20 flex items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-[#e5e5e5] bg-white shadow-xs text-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
              title="Zoom out"
              className="px-3 py-2 text-[#52525b] hover:bg-[#f5f5f5]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset zoom"
              className="px-2 py-2 font-mono font-semibold text-[#161618] tabular-nums min-w-[48px] text-center hover:bg-[#f5f5f5]"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.3, +(z + 0.1).toFixed(2)))}
              title="Zoom in"
              className="px-3 py-2 text-[#52525b] hover:bg-[#f5f5f5]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleRecenter}
            title="Recenter canvas"
            className="w-9 h-9 rounded-full border border-[#e5e5e5] bg-white shadow-xs flex items-center justify-center text-[#52525b] hover:border-[#161618]"
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
