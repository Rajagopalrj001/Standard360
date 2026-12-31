import type { FlowStepEdge, FlowStepNode, ModelFlowDTO } from "./types.js";

function capitalizeFirst(s: string): string {
  const trimmed = s.trim();
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/**
 * Splits a model's "How" execution description into clean ordered workflow steps.
 * Preserves the user's exact ideas without dropping content.
 */
function extractStepsFromHow(how: string): string[] {
  if (!how.trim()) return ["Define Scope", "Build MVP", "Launch & Validate"];

  // Split by sentences first, then by comma/and clauses for actionable steps
  const sentences = how
    .split(/\.\s+/)
    .map((s) => s.replace(/\.$/, "").trim())
    .filter(Boolean);

  const rawSteps: string[] = [];
  for (const sentence of sentences) {
    // Split on ", and " or ", " when clauses look like distinct actions
    const parts = sentence
      .split(/,\s+and\s+|,\s+/i)
      .map((p) => p.replace(/^and\s+/i, "").trim())
      .filter((p) => p.length > 3);

    if (parts.length >= 2 && parts.length <= 7) {
      rawSteps.push(...parts.map(capitalizeFirst));
    } else {
      rawSteps.push(capitalizeFirst(sentence));
    }
  }

  return rawSteps.length > 0 ? rawSteps.slice(0, 8) : [capitalizeFirst(how)];
}

/**
 * Builds a clean, pre-connected Flow Diagram for a single Business Model
 * directly from its What (Vision/Outcome), Which (Target Market), and How (Execution Steps).
 */
export function buildDefaultModelFlow(model: {
  _id: string;
  title: string;
  what: string;
  which: string;
  how: string;
}): ModelFlowDTO {
  const nodes: FlowStepNode[] = [];
  const edges: FlowStepEdge[] = [];

  const steps = extractStepsFromHow(model.how);
  const colsPerRow = 3;
  const colGap = 330;
  const rowGap = 185;
  const startX = 48;
  const startY = 48;

  // Node 0: Target Market / Input (Which)
  const targetId = "n-target";
  nodes.push({
    id: targetId,
    kind: "target",
    label: "Target Audience & Market",
    detail: model.which || "Define your ideal audience and market segment.",
    x: startX,
    y: startY
  });

  let prevId = targetId;

  // Execution Step Nodes (from "How") laid out in a clean 3-column serpentine flow
  steps.forEach((stepText, idx) => {
    const slot = idx + 1; // slot 0 is target node
    const row = Math.floor(slot / colsPerRow);
    const colInRow = slot % colsPerRow;
    // Serpentine (left-to-right on even rows, right-to-left on odd rows) so arrows stay crisp!
    const visualCol = row % 2 === 0 ? colInRow : colsPerRow - 1 - colInRow;

    const id = `n-step-${idx + 1}`;
    nodes.push({
      id,
      kind: "step",
      label: `Step ${idx + 1}`,
      detail: stepText,
      x: startX + visualCol * colGap,
      y: startY + row * rowGap
    });

    edges.push({
      id: `e-${prevId}-${id}`,
      from: prevId,
      to: id,
      label: idx === 0 ? "start" : ""
    });

    prevId = id;
  });

  // Final Outcome / Value Proposition Node (from "What")
  const finalSlot = steps.length + 1;
  const finalRow = Math.floor(finalSlot / colsPerRow);
  const finalColInRow = finalSlot % colsPerRow;
  const finalVisualCol =
    finalRow % 2 === 0 ? finalColInRow : colsPerRow - 1 - finalColInRow;

  const outcomeId = "n-outcome";
  nodes.push({
    id: outcomeId,
    kind: "outcome",
    label: "Model Outcome & Goal",
    detail: model.what,
    x: startX + finalVisualCol * colGap,
    y: startY + finalRow * rowGap
  });

  edges.push({
    id: `e-${prevId}-${outcomeId}`,
    from: prevId,
    to: outcomeId,
    label: "delivers"
  });

  return {
    modelId: model._id,
    nodes,
    edges
  };
}
