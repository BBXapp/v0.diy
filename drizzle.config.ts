import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({
  path: [".env.local", ".env"],
});

// Determine which database URL to use based on DATABASE_PROVIDER
const databaseProvider = process.env.DATABASE_PROVIDER || "neon";
let databaseUrl: string;

if (databaseProvider === "supabase") {
  databaseUrl = process.env.SUPABASE_POSTGRES_URL || "";
} else {
  // Default to Neon
  databaseUrl = process.env.NEON_POSTGRES_URL || "";
}

// Fallback to legacy POSTGRES_URL if specific provider URLs not set
if (!databaseUrl && process.env.POSTGRES_URL) {
  databaseUrl = process.env.POSTGRES_URL;
}

if (!databaseUrl) {
  throw new Error(
    "Database URL not configured. Set NEON_POSTGRES_URL, SUPABASE_POSTGRES_URL, or POSTGRES_URL"
  );
}

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./lib/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
});
