import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { ModelStatus, PartId } from "@app/shared";

export interface BusinessModelDoc extends Document {
  planId: Types.ObjectId;
  slug: string;
  partId: PartId;
  code: string;
  title: string;
  status: ModelStatus;
  isStarred: boolean;
  what: string;
  which: string;
  how: string;
  goalNote: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const businessModelSchema = new Schema<BusinessModelDoc>(
  {
    planId: {
      type: Schema.Types.ObjectId,
      ref: "Plan",
      required: true,
      index: true
    },
    slug: { type: String, required: true, unique: true, index: true },
    partId: {
      type: String,
      enum: ["part-1", "part-2", "part-3", "part-4", "custom"],
      required: true,
      index: true
    },
    code: { type: String, required: true, default: "MOD" },
    title: { type: String, required: true },
    status: {
      type: String,
      enum: ["not-started", "exploring", "active", "completed", "paused"],
      default: "not-started",
      index: true
    },
    isStarred: { type: Boolean, default: false, index: true },
    what: { type: String, required: true },
    which: { type: String, default: "" },
    how: { type: String, default: "" },
    goalNote: { type: String, default: "" },
    order: { type: Number, default: 100 }
  },
  { timestamps: true }
);

export const BusinessModel = mongoose.model<BusinessModelDoc>(
  "BusinessModel",
  businessModelSchema
);
