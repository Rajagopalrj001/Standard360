import { BusinessModel } from "../models/model.schema.js";
import { AppError } from "../../shared/http.js";
import { ModelDocModel, type ModelDocDocument } from "./doc.schema.js";

export async function listModelDocs(modelId: string): Promise<ModelDocDocument[]> {
  const parent = await BusinessModel.findById(modelId).exec();
  if (!parent) throw new AppError(404, "Parent business model not found");

  const existing = await ModelDocModel.find({ modelId })
    .sort({ isFolder: -1, folder: 1, updatedAt: -1 })
    .exec();

  if (existing.length > 0) return existing;

  // Auto-seed a clean starter charter document from the model's verbatim details
  const starterHtml = [
    `<h1>${parent.code} — ${parent.title}</h1>`,
    `<p><strong>Document Purpose:</strong> Master strategy, research notes, and detailed execution documentation for ${parent.title}.</p>`,
    `<h2>1. What (Core Offer)</h2>`,
    `<p>${parent.what || "Describe the core value proposition..."}</p>`,
    `<h2>2. Which (Target Audience &amp; Market)</h2>`,
    `<p>${parent.which || "Describe your ideal customer profile and market..."}</p>`,
    `<h2>3. How (Execution &amp; Monetisation)</h2>`,
    `<p>${parent.how || "Outline how you will build, deliver, and monetise..."}</p>`,
    parent.goalNote
      ? `<h2>4. Personal Goal &amp; Target</h2><p>${parent.goalNote}</p>`
      : `<h2>4. Research Notes &amp; Key Decisions</h2><ul><li>Add market insights, competitor notes, and key decisions here.</li></ul>`
  ].join("");

  const seeded = await ModelDocModel.create({
    planId: parent.planId,
    modelId: parent._id,
    folder: "Strategy & Charter",
    title: `${parent.code} Master Overview`,
    content: starterHtml,
    isFolder: false
  });

  return [seeded];
}

export async function createModelDoc(input: {
  modelId: string;
  folder: string;
  title: string;
  content: string;
  isFolder: boolean;
}): Promise<ModelDocDocument> {
  const parent = await BusinessModel.findById(input.modelId).exec();
  if (!parent) throw new AppError(404, "Parent business model not found");

  return ModelDocModel.create({
    planId: parent.planId,
    modelId: parent._id,
    folder: input.folder || "General",
    title: input.title,
    content: input.content || "",
    isFolder: input.isFolder
  });
}

export async function updateModelDoc(
  id: string,
  patch: Partial<{ folder: string; title: string; content: string }>
): Promise<ModelDocDocument> {
  const doc = await ModelDocModel.findById(id).exec();
  if (!doc) throw new AppError(404, "Document not found");

  if (patch.folder !== undefined) doc.folder = patch.folder || "General";
  if (patch.title !== undefined) doc.title = patch.title;
  if (patch.content !== undefined) doc.content = patch.content;

  await doc.save();
  return doc;
}

export async function deleteModelDoc(id: string): Promise<void> {
  const doc = await ModelDocModel.findByIdAndDelete(id).exec();
  if (!doc) throw new AppError(404, "Document not found");
}
