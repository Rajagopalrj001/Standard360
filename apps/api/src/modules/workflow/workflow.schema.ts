import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface WorkflowPositionDoc extends Document {
  modelId: Types.ObjectId;
  x: number;
  y: number;
}

const workflowPositionSchema = new Schema<WorkflowPositionDoc>(
  {
    modelId: {
      type: Schema.Types.ObjectId,
      ref: "BusinessModel",
      required: true,
      unique: true
    },
    x: { type: Number, required: true },
    y: { type: Number, required: true }
  },
  { timestamps: true }
);

export const WorkflowPositionModel = mongoose.model<WorkflowPositionDoc>(
  "WorkflowPosition",
  workflowPositionSchema
);

export interface WorkflowEdgeDoc extends Document {
  planId: Types.ObjectId;
  fromModelId: Types.ObjectId;
  toModelId: Types.ObjectId;
  label: string;
}

const workflowEdgeSchema = new Schema<WorkflowEdgeDoc>(
  {
    planId: {
      type: Schema.Types.ObjectId,
      ref: "Plan",
      required: true,
      index: true
    },
    fromModelId: {
      type: Schema.Types.ObjectId,
      ref: "BusinessModel",
      required: true
    },
    toModelId: {
      type: Schema.Types.ObjectId,
      ref: "BusinessModel",
      required: true
    },
    label: { type: String, default: "" }
  },
  { timestamps: true }
);

workflowEdgeSchema.index({ fromModelId: 1, toModelId: 1 }, { unique: true });

export const WorkflowEdgeModel = mongoose.model<WorkflowEdgeDoc>(
  "WorkflowEdge",
  workflowEdgeSchema
);

export interface ModelFlowDoc extends Document {
  modelId: Types.ObjectId;
  nodes: Array<{
    id: string;
    kind: "target" | "step" | "outcome" | "custom";
    label: string;
    detail: string;
    x: number;
    y: number;
  }>;
  edges: Array<{
    id: string;
    from: string;
    to: string;
    label: string;
  }>;
}

const modelFlowSchema = new Schema<ModelFlowDoc>(
  {
    modelId: {
      type: Schema.Types.ObjectId,
      ref: "BusinessModel",
      required: true,
      unique: true,
      index: true
    },
    nodes: [
      {
        id: { type: String, required: true },
        kind: {
          type: String,
          enum: ["target", "step", "outcome", "custom"],
          default: "step"
        },
        label: { type: String, required: true },
        detail: { type: String, default: "" },
        x: { type: Number, required: true },
        y: { type: Number, required: true }
      }
    ],
    edges: [
      {
        id: { type: String, required: true },
        from: { type: String, required: true },
        to: { type: String, required: true },
        label: { type: String, default: "" }
      }
    ]
  },
  { timestamps: true }
);

export const ModelFlowModel = mongoose.model<ModelFlowDoc>(
  "ModelFlow",
  modelFlowSchema
);
