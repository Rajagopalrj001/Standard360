import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { seedDefaultModelsIfEmpty } from "./modules/models/model.service.js";

async function run() {
  await connectDB();
  const inserted = await seedDefaultModelsIfEmpty();
  console.log(
    inserted > 0
      ? `[seed] Inserted ${inserted} business models.`
      : "[seed] Models already exist — no changes made."
  );
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("[seed] Error:", err);
  process.exit(1);
});
