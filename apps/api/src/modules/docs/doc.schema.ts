import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface ModelDocDocument extends Document {
  planId: Types.ObjectId;
  modelId: Types.ObjectId;
  folder: string;
  title: string;
  content: string;
  isFolder: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const modelDocSchema = new Schema<ModelDocDocument>(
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
    folder: { type: String, default: "General", index: true },
    title: { type: String, required: true },
    content: { type: String, default: "" },
    isFolder: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const ModelDocModel = mongoose.model<ModelDocDocument>(
  "ModelDoc",
  modelDocSchema
);
