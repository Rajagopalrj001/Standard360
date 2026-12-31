import mongoose, { Schema, type Document } from "mongoose";
import type { PlanStatus, ProjectDomain } from "@app/shared";

export interface PlanDoc extends Document {
  slug: string;
  title: string;
  domain: ProjectDomain;
  color: string;
  description: string;
  vision: string;
  targetModelCount: number;
  status: PlanStatus;
  createdAt: Date;
  updatedAt: Date;
}

const planSchema = new Schema<PlanDoc>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    domain: {
      type: String,
      enum: ["business", "career", "health", "learning", "finance", "personal"],
      default: "personal"
    },
    color: { type: String, default: "#2563eb" },
    description: { type: String, default: "" },
    vision: { type: String, default: "" },
    targetModelCount: { type: Number, default: 12 },
    status: {
      type: String,
      enum: ["active", "archived"],
      default: "active"
    }
  },
  { timestamps: true }
);

export const PlanModel = mongoose.model<PlanDoc>("Plan", planSchema);
