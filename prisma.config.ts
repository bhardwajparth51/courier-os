import { defineConfig } from "prisma/config";
import { loadEnvConfig } from "@next/env";

// Load .env.local so env vars are available in this config file
const { combinedEnv } = loadEnvConfig(process.cwd());

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: combinedEnv.DIRECT_URL ?? combinedEnv.DATABASE_URL ?? "",
  },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});
