import { useCallback, useEffect, useRef, useState } from "react";
import {
  PARTS_META,
  type BusinessModelDTO,
  type FlowStepEdge,
  type FlowStepKind,
  type FlowStepNode,
  type SubtaskItem,
  type TaskDTO
} from "@app/shared";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Edit3,
  ListChecks,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  X
} from "lucide-react";
import { api } from "../api/client";
import { ConfirmPopover } from "./ConfirmPopover";

interface Props {
  model: BusinessModelDTO;
  tasks: TaskDTO[];
  initialInspectNodeId?: string | null;
  onCreateStepTask: (payload: {
    title: string;
    flowNodeId: string;
    flowNodeTitle: string;
  }) => Promise<void>;
  onToggleTask: (task: TaskDTO) => Promise<void>;
  onUpdateSubtasks: (taskId: string, subtasks: SubtaskItem[]) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onViewInKanban?: () => void;
  onNotify?: (title: string, subtitle?: string) => void;
}

const NODE_W = 280;
const NODE_H = 152;

const KIND_STYLE: Record<
  FlowStepKind,
  { badge: string; dot: string; bg: string }
> = {
  target: { badge: "TARGET MARKET", dot: "#1371f4", bg: "#e8f2ff" },
  step: { badge: "EXECUTION STEP", dot: "#111317", bg: "#f2f4f7" },
  outcome: { badge: "MODEL GOAL", dot: "#059669", bg: "#ecfdf5" },
  custom: { badge: "CUSTOM STEP", dot: "#7c3aed", bg: "#f5f3ff" }
};

export function ModelFlowCanvas({
  model,
  tasks,
  initialInspectNodeId = null,
  onCreateStepTask,
  onToggleTask,
  onUpdateSubtasks,
  onDeleteTask,
  onViewInKanban,
  onNotify
}: Props) {
  const [nodes, setNodes] = useState<FlowStepNode[]>([]);
  const [edges, setEdges] = useState<FlowStepEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialInspectNodeId
  );
  const [inspectNodeId, setInspectNodeId] = useState<string | null>(
    initialInspectNodeId
  );
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Direct Drag-from-Port Rubber-Band Connection State
  const [draftWire, setDraftWire] = useState<{
    fromId: string;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    hoverTargetId: string | null;
  } | null>(null);

  // Inline Node Edit State
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editDetail, setEditDetail] = useState("");

  // Edge Label Edit State
  const [edgeLabelInput, setEdgeLabelInput] = useState("");

  // Step Workspace Drawer State
  const [stepTaskDraft, setStepTaskDraft] = useState("");
  const [addingStepTask, setAddingStepTask] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [subtaskDraft, setSubtaskDraft] = useState("");

  const [zoom, setZoom] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 0.78 : 1
  );

  const boardRef = useRef<HTMLDivElement | null>(null);
  const canvasInnerRef = useRef<HTMLDivElement | null>(null);
  const part = PARTS_META.find((p) => p.id === model.partId) ?? PARTS_META[4];

  const loadFlow = useCallback(async () => {
    setLoading(true);
    setSelectedEdgeId(null);
    setEditingNodeId(null);
    setDraftWire(null);
    try {
      const flow = await api.getModelFlow(model._id);
      setNodes(flow.nodes);
      setEdges(flow.edges);
      if (initialInspectNodeId) {
        setInspectNodeId(initialInspectNodeId);
        setSelectedNodeId(initialInspectNodeId);
      }
    } finally {
      setLoading(false);
    }
  }, [model._id, initialInspectNodeId]);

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
      detail: "Click the edit icon on top-right to edit this step.",
      x: last ? Math.min(1060, last.x + 120) : 60,
      y: last ? last.y + 175 : 60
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
    setInspectNodeId(newId);
    await persist(nextNodes, nextEdges);
    onNotify?.(`Step added: "${newNode.label}"`, "Flow diagram saved");
  }

  async function handleDeleteNode(nodeId: string) {
    const nextNodes = nodes.filter((n) => n.id !== nodeId);
    const nextEdges = edges.filter((e) => e.from !== nodeId && e.to !== nodeId);
    setNodes(nextNodes);
    setEdges(nextEdges);
    setSelectedNodeId(null);
    if (inspectNodeId === nodeId) setInspectNodeId(null);
    await persist(nextNodes, nextEdges);
    onNotify?.("Flow step deleted");
  }

  async function handleDeleteEdge(edgeId: string) {
    const nextEdges = edges.filter((e) => e.id !== edgeId);
    setEdges(nextEdges);
    setSelectedEdgeId(null);
    await persist(nodes, nextEdges);
    onNotify?.("Arrow connection removed");
  }

  async function handleSaveEdgeLabel(edgeId: string) {
    const nextEdges = edges.map((e) =>
      e.id === edgeId ? { ...e, label: edgeLabelInput.trim() } : e
    );
    setEdges(nextEdges);
    await persist(nodes, nextEdges);
    onNotify?.("Arrow label updated");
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
    onNotify?.("Flow step updated");
  }

  async function handleResetBlueprint() {
    setLoading(true);
    try {
      const flow = await api.resetModelFlow(model._id);
      setNodes(flow.nodes);
      setEdges(flow.edges);
      setInspectNodeId(null);
      setZoom(1);
      onNotify?.("Flow blueprint reset to default");
    } finally {
      setLoading(false);
    }
  }

  // Drag node position OR click to open Step Workspace Drawer
  function startNodeDrag(e: React.PointerEvent, node: FlowStepNode) {
    if ((e.target as HTMLElement).closest("button, input, textarea")) return;
    e.stopPropagation();
    e.preventDefault();

    const startX = e.clientX;
    const startY = e.clientY;
    const originX = node.x;
    const originY = node.y;
    let moved = false;

    setDraggingId(node.id);
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
    document.body.style.cursor = "grabbing";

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
      document.body.style.cursor = "";
      setDraggingId(null);
      if (moved) {
        void persist(latestNodes, edges);
      } else {
        setInspectNodeId(node.id);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  // Direct Drag-from-Port to Connect Arrow to Another Node
  function startPortDrag(
    e: React.PointerEvent,
    fromNode: FlowStepNode,
    side: "left" | "right"
  ) {
    e.stopPropagation();
    e.preventDefault();

    const inner = canvasInnerRef.current;
    if (!inner) return;
    const rect = inner.getBoundingClientRect();

    const startX = side === "right" ? fromNode.x + NODE_W : fromNode.x;
    const startY = fromNode.y + NODE_H / 2;

    const currentNodesSnapshot = nodes;
    let finalTargetId: string | null = null;

    setDraftWire({
      fromId: fromNode.id,
      startX,
      startY,
      curX: startX,
      curY: startY,
      hoverTargetId: null
    });

    const onMove = (ev: PointerEvent) => {
      const curX = (ev.clientX - rect.left) / zoom;
      const curY = (ev.clientY - rect.top) / zoom;

      const hit = currentNodesSnapshot.find(
        (n) =>
          n.id !== fromNode.id &&
          curX >= n.x - 16 &&
          curX <= n.x + NODE_W + 16 &&
          curY >= n.y - 16 &&
          curY <= n.y + NODE_H + 16
      );
      finalTargetId = hit ? hit.id : null;

      setDraftWire({
        fromId: fromNode.id,
        startX,
        startY,
        curX,
        curY,
        hoverTargetId: finalTargetId
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDraftWire(null);

      if (finalTargetId && finalTargetId !== fromNode.id) {
        const exists = edges.some(
          (edge) => edge.from === fromNode.id && edge.to === finalTargetId
        );
        if (!exists) {
          const nextEdges: FlowStepEdge[] = [
            ...edges,
            {
              id: `e-${fromNode.id}-${finalTargetId}-${Date.now()}`,
              from: fromNode.id,
              to: finalTargetId,
              label: ""
            }
          ];
          setEdges(nextEdges);
          void persist(currentNodesSnapshot, nextEdges);
          onNotify?.("Flow steps connected");
        }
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

  function getNodeTasks(node: FlowStepNode): TaskDTO[] {
    const labelNorm = node.label.trim().toLowerCase();
    return tasks.filter(
      (t) =>
        t.flowNodeId === node.id ||
        (!t.flowNodeId && t.title.trim().toLowerCase() === labelNorm)
    );
  }

  async function handleAddTaskToStep(node: FlowStepNode) {
    const trimmed = stepTaskDraft.trim();
    if (!trimmed) return;
    setAddingStepTask(true);
    try {
      await onCreateStepTask({
        title: trimmed,
        flowNodeId: node.id,
        flowNodeTitle: node.label
      });
      setStepTaskDraft("");
    } finally {
      setAddingStepTask(false);
    }
  }

  async function handleAddSubtask(task: TaskDTO) {
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    const next: SubtaskItem[] = [
      ...(task.subtasks ?? []),
      { id: `sub-${Date.now()}`, title: trimmed, done: false }
    ];
    setSubtaskDraft("");
    await onUpdateSubtasks(task._id, next);
  }

  async function handleToggleSubtask(task: TaskDTO, subId: string) {
    const next = (task.subtasks ?? []).map((s) =>
      s.id === subId ? { ...s, done: !s.done } : s
    );
    await onUpdateSubtasks(task._id, next);
  }

  async function handleDeleteSubtask(task: TaskDTO, subId: string) {
    const next = (task.subtasks ?? []).filter((s) => s.id !== subId);
    await onUpdateSubtasks(task._id, next);
  }

  const selectedEdge = selectedEdgeId
    ? edges.find((e) => e.id === selectedEdgeId) ?? null
    : null;
  const inspectedNode = inspectNodeId
    ? nodes.find((n) => n.id === inspectNodeId) ?? null
    : null;
  const inspectedTasks = inspectedNode ? getNodeTasks(inspectedNode) : [];
  const inspectedDone = inspectedTasks.filter((t) => t.done).length;
  const inspectedPct =
    inspectedTasks.length > 0
      ? Math.round((inspectedDone / inspectedTasks.length) * 100)
      : 0;

  return (
    <div className="space-y-3">
      {/* Minimal Clean Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white border border-[#e6eaf0] rounded-2xl px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleAddStepNode()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111317] text-white font-semibold hover:bg-[#27272a] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Step Node
          </button>

          <span className="text-[#64748b] hidden md:inline">
            Click any node to manage its tasks &amp; sub-tasks &middot; Drag ports to connect arrows
          </span>
        </div>

        <div className="flex items-center gap-2">
          {saving && (
            <span className="text-[11px] text-[#64748b] font-medium">
              Saving...
            </span>
          )}
          <ConfirmPopover
            message="Reset this model's flow diagram to default?"
            confirmLabel="Reset"
            onConfirm={() => handleResetBlueprint()}
          >
            {({ toggle }) => (
              <button
                type="button"
                onClick={toggle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#e6eaf0] bg-white font-medium text-[#111317] hover:border-[#111317]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Blueprint
              </button>
            )}
          </ConfirmPopover>
        </div>
      </div>

      {/* Selected Arrow Bar */}
      {selectedEdge && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#111317] bg-[#f8fafc] px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <span className="font-semibold text-[#111317] shrink-0">
              Arrow Label:
            </span>
            <input
              value={edgeLabelInput}
              onChange={(e) => setEdgeLabelInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleSaveEdgeLabel(selectedEdge.id);
              }}
              placeholder="Optional label (e.g., feeds leads)"
              className="flex-1 max-w-xs px-3 py-1 rounded-full border border-[#e6eaf0] bg-white text-xs text-[#111317] focus:outline-none focus:border-[#111317]"
            />
            <button
              type="button"
              onClick={() => void handleSaveEdgeLabel(selectedEdge.id)}
              className="px-3 py-1 rounded-full bg-[#111317] text-white font-semibold"
            >
              Save
            </button>
          </div>

          <div className="flex items-center gap-2">
            <ConfirmPopover
              message="Remove this arrow connection?"
              confirmLabel="Remove"
              onConfirm={() => handleDeleteEdge(selectedEdge.id)}
            >
              {({ toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Arrow
                </button>
              )}
            </ConfirmPopover>
            <button
              type="button"
              onClick={() => setSelectedEdgeId(null)}
              className="p-1 text-[#64748b]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Dedicated Single-Model Blueprint Canvas + Right-Side Step Workspace Drawer */}
      <div className="relative rounded-[24px] border border-[#e6eaf0] bg-[#fcfcfc] overflow-hidden">
        {loading ? (
          <div className="h-[520px] flex items-center justify-center text-xs text-[#64748b]">
            Loading flow diagram for {model.title}...
          </div>
        ) : (
          <div
            ref={boardRef}
            onClick={() => {
              setSelectedNodeId(null);
              setSelectedEdgeId(null);
              setInspectNodeId(null);
            }}
            className="wf-grid-bg relative w-full h-[64vh] sm:h-[calc(100vh-270px)] min-h-[460px] overflow-auto touch-pan-x touch-pan-y"
          >
            <div
              ref={canvasInnerRef}
              style={{
                width: 1400,
                height: 980,
                transform: `scale(${zoom})`,
                transformOrigin: "top left"
              }}
              className="relative"
            >
              {/* SVG Arrows Layer */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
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
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#111317" />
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
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#1371f4" />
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
                      className="cursor-pointer pointer-events-auto"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setSelectedEdgeId(edge.id);
                        setEdgeLabelInput(edge.label || "");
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
                        stroke={isSelected ? "#1371f4" : "#111317"}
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
                            stroke={isSelected ? "#1371f4" : "#e6eaf0"}
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="#475569"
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

                {/* Live Rubber-Band Arrow While Dragging From a Port */}
                {draftWire && (
                  <path
                    d={`M ${draftWire.startX} ${draftWire.startY} C ${
                      draftWire.startX +
                      Math.max(40, Math.abs(draftWire.curX - draftWire.startX) * 0.4)
                    } ${draftWire.startY}, ${
                      draftWire.curX -
                      Math.max(40, Math.abs(draftWire.curX - draftWire.startX) * 0.4)
                    } ${draftWire.curY}, ${draftWire.curX} ${draftWire.curY}`}
                    fill="none"
                    stroke="#1371f4"
                    strokeWidth={2.4}
                    strokeDasharray="6 4"
                    markerEnd="url(#step-arrow-selected)"
                  />
                )}
              </svg>

              {/* Step Nodes */}
              {nodes.map((node) => {
                const st = KIND_STYLE[node.kind] ?? KIND_STYLE.step;
                const isDragging = draggingId === node.id;
                const isSelected = selectedNodeId === node.id || inspectNodeId === node.id;
                const isDropTarget = draftWire?.hoverTargetId === node.id;
                const isEditing = editingNodeId === node.id;

                const nodeTasks = getNodeTasks(node);
                const doneCount = nodeTasks.filter((t) => t.done).length;
                const pct =
                  nodeTasks.length > 0
                    ? Math.round((doneCount / nodeTasks.length) * 100)
                    : 0;
                const isStepComplete = nodeTasks.length > 0 && doneCount === nodeTasks.length;

                return (
                  <div
                    key={node.id}
                    onPointerDown={(e) => startNodeDrag(e, node)}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      left: node.x,
                      top: node.y,
                      width: NODE_W,
                      minHeight: NODE_H
                    }}
                    className={`group absolute rounded-2xl border p-4 select-none flex flex-col justify-between transition-shadow ${
                      isDropTarget
                        ? "border-[#1371f4] ring-2 ring-[#bfdbfe] bg-white shadow-lg z-40"
                        : isDragging
                        ? "cursor-grabbing z-50 border-[#111317] bg-white shadow-xl"
                        : isStepComplete
                        ? "cursor-grab border-emerald-500 bg-emerald-50/40 shadow-sm z-20"
                        : isSelected
                        ? "cursor-grab border-[#111317] ring-2 ring-[#1371f4]/20 bg-white shadow-md z-30"
                        : "cursor-grab border-[#e6eaf0] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:border-[#111317]"
                    }`}
                  >
                    {/* Draggable Left & Right Connection Ports */}
                    <button
                      type="button"
                      title="Drag from this port to connect to another node"
                      onPointerDown={(e) => startPortDrag(e, node, "left")}
                      className="w-3.5 h-3.5 rounded-full bg-white border-2 absolute -left-[7px] top-1/2 -translate-y-1/2 hover:scale-125 hover:bg-[#1371f4] transition-all cursor-crosshair"
                      style={{
                        borderColor: isStepComplete
                          ? "#059669"
                          : node.kind === "step"
                          ? part.color
                          : st.dot
                      }}
                    />
                    <button
                      type="button"
                      title="Drag from this port to connect to another node"
                      onPointerDown={(e) => startPortDrag(e, node, "right")}
                      className="w-3.5 h-3.5 rounded-full bg-white border-2 absolute -right-[7px] top-1/2 -translate-y-1/2 hover:scale-125 hover:bg-[#1371f4] transition-all cursor-crosshair"
                      style={{
                        borderColor: isStepComplete
                          ? "#059669"
                          : node.kind === "step"
                          ? part.color
                          : st.dot
                      }}
                    />

                    {isEditing ? (
                      <div className="space-y-2 text-xs">
                        <input
                          autoFocus
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          placeholder="Step title"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#111317] font-semibold text-[#111317] focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          value={editDetail}
                          onChange={(e) => setEditDetail(e.target.value)}
                          placeholder="Step details..."
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#e6eaf0] text-[#475569] focus:outline-none focus:border-[#111317]"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingNodeId(null)}
                            className="px-2.5 py-1 rounded-full border border-[#e6eaf0] text-[#64748b]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSaveNodeEdit(node.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111317] text-white font-semibold"
                          >
                            <Check className="w-3 h-3" />
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          {/* Top Row: Badge on Left | Direct Edit & Delete Icons on Top-Right */}
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider"
                              style={{
                                backgroundColor: isStepComplete ? "#d1fae5" : st.bg,
                                color: isStepComplete
                                  ? "#047857"
                                  : node.kind === "step"
                                  ? part.color
                                  : st.dot
                              }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{
                                  backgroundColor: isStepComplete
                                    ? "#059669"
                                    : node.kind === "step"
                                    ? part.color
                                    : st.dot
                                }}
                              />
                              {isStepComplete ? "100% COMPLETE" : st.badge}
                            </span>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                title="Edit step"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingNodeId(node.id);
                                  setEditLabel(node.label);
                                  setEditDetail(node.detail);
                                }}
                                className="p-1 rounded-lg text-[#64748b] hover:bg-[#f2f4f7] hover:text-[#111317] transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <ConfirmPopover
                                message="Delete this flow step?"
                                onConfirm={() => handleDeleteNode(node.id)}
                              >
                                {({ toggle }) => (
                                  <button
                                    type="button"
                                    title="Delete step"
                                    onClick={toggle}
                                    className="p-1 rounded-lg text-[#94a3b8] hover:bg-red-50 hover:text-red-600 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </ConfirmPopover>
                            </div>
                          </div>

                          <div className="text-xs font-bold text-[#111317] leading-snug mb-1">
                            {node.label}
                          </div>
                          <p className="text-[11px] text-[#64748b] leading-relaxed line-clamp-2">
                            {node.detail}
                          </p>
                        </div>

                        {/* Live Node Task Progress Bar + Count */}
                        <div className="pt-2.5 mt-2.5 border-t border-[#f1f5f9] space-y-1.5">
                          <div className="w-full h-1.5 rounded-full bg-[#e6eaf0] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: isStepComplete
                                  ? "#059669"
                                  : "#1371f4"
                              }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className={`font-medium tabular-nums ${
                                isStepComplete
                                  ? "text-emerald-700 font-semibold"
                                  : "text-[#64748b]"
                              }`}
                            >
                              {doneCount}/{nodeTasks.length} tasks &middot; {pct}%
                            </span>
                            <span className="font-semibold text-[#1371f4]">
                              Open &rarr;
                            </span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Right-Side Step Workspace Drawer */}
        {inspectedNode && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="drawer-panel absolute top-3 right-3 bottom-3 z-40 w-[calc(100%-24px)] sm:w-[370px] rounded-2xl border border-[#e6eaf0] bg-white shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-[#f1f5f9] bg-[#f8fafc] flex items-start justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#e8f2ff] text-[#1371f4] text-[10px] font-bold tracking-wider uppercase mb-1.5">
                  {(KIND_STYLE[inspectedNode.kind] ?? KIND_STYLE.step).badge} &middot;{" "}
                  {model.code}
                </div>
                <h3 className="text-sm font-bold text-[#111317] leading-snug">
                  {inspectedNode.label}
                </h3>
                {inspectedNode.detail && (
                  <p className="text-[11px] text-[#64748b] mt-1 line-clamp-2">
                    {inspectedNode.detail}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setInspectNodeId(null)}
                className="p-1.5 rounded-full text-[#64748b] hover:bg-[#e6eaf0] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step Progress Summary */}
            <div className="px-5 py-3.5 border-b border-[#f1f5f9] space-y-2 shrink-0">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#111317]">
                  {inspectedPct}% Complete
                </span>
                <span className="text-[#64748b] tabular-nums">
                  ({inspectedDone}/{inspectedTasks.length} tasks)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#e6eaf0] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${inspectedPct}%`,
                    backgroundColor:
                      inspectedPct === 100 && inspectedTasks.length > 0
                        ? "#059669"
                        : "#1371f4"
                  }}
                />
              </div>

              {/* Inline Quick Add Task Linked to This Step */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAddTaskToStep(inspectedNode);
                }}
                className="flex items-center gap-1.5 pt-1"
              >
                <input
                  value={stepTaskDraft}
                  onChange={(e) => setStepTaskDraft(e.target.value)}
                  placeholder="+ Add task to this step..."
                  className="flex-1 px-3 py-2 rounded-full border border-[#e6eaf0] bg-[#f8fafc] text-xs text-[#111317] focus:outline-none focus:bg-white focus:border-[#111317]"
                />
                <button
                  type="submit"
                  disabled={addingStepTask || !stepTaskDraft.trim()}
                  className="px-3.5 py-2 rounded-full bg-[#111317] text-white text-xs font-semibold hover:bg-[#27272a] disabled:opacity-40"
                >
                  Add
                </button>
              </form>
            </div>

            {/* Linked Tasks + Expandable Sub-tasks List */}
            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2.5">
              {inspectedTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#cbd5e1] p-5 text-center space-y-1.5">
                  <div className="text-xs font-semibold text-[#111317]">
                    No tasks linked to this step yet
                  </div>
                  <p className="text-[11px] text-[#64748b]">
                    Add your first action item above (e.g., research, outreach, build) and break it into sub-tasks.
                  </p>
                </div>
              ) : (
                inspectedTasks.map((t) => {
                  const subtasks = t.subtasks ?? [];
                  const doneSubs = subtasks.filter((s) => s.done).length;
                  const isExp = expandedTaskId === t._id;

                  return (
                    <div
                      key={t._id}
                      className="rounded-xl border border-[#e6eaf0] bg-white p-3 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => void onToggleTask(t)}
                          className="flex items-start gap-2 text-left min-w-0 flex-1"
                        >
                          <span
                            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              t.done
                                ? "bg-[#111317] border-[#111317] text-white"
                                : "border-[#cbd5e1] bg-white hover:border-[#111317]"
                            }`}
                          >
                            {t.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span
                            className={`font-semibold leading-snug ${
                              t.done
                                ? "line-through text-[#94a3b8]"
                                : "text-[#111317]"
                            }`}
                          >
                            {t.title}
                          </span>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {t.done && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                              Done
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTaskId(isExp ? null : t._id)
                            }
                            title="Toggle sub-tasks"
                            className="p-1 rounded text-[#64748b] hover:bg-[#f2f4f7]"
                          >
                            {isExp ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <ConfirmPopover
                            message="Delete this task?"
                            onConfirm={() => onDeleteTask(t._id)}
                          >
                            {({ toggle }) => (
                              <button
                                type="button"
                                onClick={toggle}
                                title="Delete task"
                                className="p-1 rounded text-[#cbd5e1] hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </ConfirmPopover>
                        </div>
                      </div>

                      {/* Sub-tasks Pill */}
                      <button
                        type="button"
                        onClick={() => setExpandedTaskId(isExp ? null : t._id)}
                        className="inline-flex items-center gap-1 text-[11px] text-[#64748b] hover:text-[#111317]"
                      >
                        <ListChecks className="w-3 h-3" />
                        <span>
                          {subtasks.length > 0
                            ? `Sub-tasks: ${doneSubs}/${subtasks.length}`
                            : "Add sub-tasks"}
                        </span>
                      </button>

                      {/* Expanded Sub-tasks Checklist */}
                      {isExp && (
                        <div className="pt-2 border-t border-[#f1f5f9] space-y-1.5 pl-2">
                          {subtasks.map((sub) => (
                            <div
                              key={sub.id}
                              className="flex items-center justify-between gap-1.5 text-[11px]"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  void handleToggleSubtask(t, sub.id)
                                }
                                className="flex items-center gap-2 text-left min-w-0 flex-1"
                              >
                                <span
                                  className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                                    sub.done
                                      ? "bg-[#111317] border-[#111317] text-white"
                                      : "border-[#cbd5e1] bg-white"
                                  }`}
                                >
                                  {sub.done && (
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  )}
                                </span>
                                <span
                                  className={
                                    sub.done
                                      ? "line-through text-[#94a3b8] truncate"
                                      : "text-[#111317] truncate"
                                  }
                                >
                                  {sub.title}
                                </span>
                              </button>
                              <ConfirmPopover
                                message="Remove this sub-task?"
                                confirmLabel="Remove"
                                onConfirm={() => handleDeleteSubtask(t, sub.id)}
                              >
                                {({ toggle }) => (
                                  <button
                                    type="button"
                                    onClick={toggle}
                                    className="text-[#cbd5e1] hover:text-red-600"
                                  >
                                    &times;
                                  </button>
                                )}
                              </ConfirmPopover>
                            </div>
                          ))}

                          <div className="flex items-center gap-1 pt-1">
                            <input
                              type="text"
                              value={subtaskDraft}
                              onChange={(e) => setSubtaskDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void handleAddSubtask(t);
                                }
                              }}
                              placeholder="Add micro-step..."
                              className="flex-1 px-2.5 py-1 rounded-lg border border-[#e6eaf0] text-[11px] text-[#111317] focus:outline-none focus:border-[#111317]"
                            />
                            <button
                              type="button"
                              onClick={() => void handleAddSubtask(t)}
                              className="px-2.5 py-1 rounded-lg bg-[#111317] text-white text-[11px] font-semibold"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Drawer Footer CTA */}
            {onViewInKanban && (
              <div className="p-4 border-t border-[#f1f5f9] bg-white shrink-0">
                <button
                  type="button"
                  onClick={onViewInKanban}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#111317] text-white text-xs font-semibold hover:bg-[#27272a]"
                >
                  View in Kanban
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Bottom-Left Floating Zoom & Recenter */}
        <div className="absolute left-4 bottom-4 z-20 flex items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-[#e6eaf0] bg-white shadow-xs text-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
              title="Zoom out"
              className="px-3 py-2 text-[#64748b] hover:bg-[#f2f4f7]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset zoom"
              className="px-2 py-2 font-mono font-semibold text-[#111317] tabular-nums min-w-[48px] text-center hover:bg-[#f2f4f7]"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.3, +(z + 0.1).toFixed(2)))}
              title="Zoom in"
              className="px-3 py-2 text-[#64748b] hover:bg-[#f2f4f7]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleRecenter}
            title="Recenter canvas"
            className="w-9 h-9 rounded-full border border-[#e6eaf0] bg-white shadow-xs flex items-center justify-center text-[#64748b] hover:border-[#111317]"
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
