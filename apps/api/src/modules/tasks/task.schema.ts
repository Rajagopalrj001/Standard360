import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { SubtaskItem, TaskCadence, TaskPriority, TaskStage } from "@app/shared";

export interface TaskDoc extends Document {
  planId: Types.ObjectId;
  modelId: Types.ObjectId;
  flowNodeId: string;
  flowNodeTitle: string;
  title: string;
  phase: string;
  stage: TaskStage;
  cadence: TaskCadence;
  weekKey: string;
  date: string;
  startTime: string;
  endTime: string;
  deadline: string;
  priority: TaskPriority;
  order: number;
  done: boolean;
  completedAt: string | null;
  subtasks: SubtaskItem[];
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<TaskDoc>(
  {
    planId: {
      type: Schema.Types.ObjectId,
      ref: "Plan",
      required: true,
      index: true
    },
    modelId: {
      type: Schema.Types.ObjectId,
      ref: "BusinessModel",
      required: true,
      index: true
    },
    flowNodeId: { type: String, default: "", index: true },
    flowNodeTitle: { type: String, default: "" },
    title: { type: String, required: true },
    phase: { type: String, default: "Phase 1: Planning" },
    stage: {
      type: String,
      enum: ["backlog", "this-week", "in-progress", "review", "done"],
      default: "backlog",
      index: true
    },
    cadence: {
      type: String,
      enum: ["weekly", "daily"],
      default: "weekly"
    },
    weekKey: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    startTime: { type: String, default: "09:00" },
    endTime: { type: String, default: "10:00" },
    deadline: { type: String, default: "", index: true },
    priority: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium"
    },
    order: { type: Number, default: 0 },
    done: { type: Boolean, default: false, index: true },
    completedAt: { type: String, default: null },
    subtasks: [
      {
        id: { type: String, required: true },
        title: { type: String, required: true },
        done: { type: Boolean, default: false }
      }
    ]
  },
  { timestamps: true }
);

export const TaskModel = mongoose.model<TaskDoc>("Task", taskSchema);
