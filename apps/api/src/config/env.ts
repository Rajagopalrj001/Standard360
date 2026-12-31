import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, "../../../../.env");
const apiEnvPath = path.resolve(__dirname, "../../.env");

// Load monorepo root .env first (takes precedence), then apps/api/.env for any unset defaults
dotenv.config({ path: rootEnvPath });
dotenv.config({ path: apiEnvPath });

export const env = {
  PORT: Number(process.env.PORT ?? 4000),
  MONGODB_URI:
    process.env.MONGODB_URI ??
    "mongodb://127.0.0.1:27017/software_business_tracker",
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? "http://localhost:5173"
};
