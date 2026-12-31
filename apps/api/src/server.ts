import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { createApp } from "./app.js";
import { ensureDefaultPlan } from "./modules/plans/plan.service.js";
import { seedDefaultModelsIfEmpty } from "./modules/models/model.service.js";

async function bootstrap() {
  await connectDB();
  await ensureDefaultPlan();
  await seedDefaultModelsIfEmpty();

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`[api] Modular Monolith listening on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("[api] Failed to start server:", err);
  process.exit(1);
});
