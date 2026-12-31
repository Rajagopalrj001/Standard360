import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface ResultDoc extends Document {
  planId: Types.ObjectId;
  modelId: Types.ObjectId;
  date: string;
  metric: string;
  outcome: string;
  createdAt: Date;
  updatedAt: Date;
}

const resultSchema = new Schema<ResultDoc>(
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
    date: { type: String, required: true, index: true },
    metric: { type: String, required: true },
    outcome: { type: String, required: true }
  },
  { timestamps: true }
);

export const ResultModel = mongoose.model<ResultDoc>("ResultLog", resultSchema);
