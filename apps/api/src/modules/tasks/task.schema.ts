import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { TaskCadence, TaskPriority, TaskStage } from "@app/shared";

export interface TaskDoc extends Document {
  planId: Types.ObjectId;
  modelId: Types.ObjectId;
  title: string;
  phase: string;
  stage: TaskStage;
  cadence: TaskCadence;
  weekKey: string;
  date: string;
  deadline: string;
  priority: TaskPriority;
  order: number;
  done: boolean;
  completedAt: string | null;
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
    title: { type: String, required: true },
    phase: { type: String, default: "Phase 1: Planning" },
    stage: {
      type: String,
      enum: ["backlog", "this-week", "in-progress", "review", "done"],
      default: "this-week",
      index: true
    },
    cadence: {
      type: String,
      enum: ["weekly", "daily"],
      default: "weekly"
    },
    weekKey: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    deadline: { type: String, default: "", index: true },
    priority: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium"
    },
    order: { type: Number, default: 0 },
    done: { type: Boolean, default: false, index: true },
    completedAt: { type: String, default: null }
  },
  { timestamps: true }
);

export const TaskModel = mongoose.model<TaskDoc>("Task", taskSchema);
