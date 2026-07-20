// Load environment variables
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

config({
  path: [".env.local", ".env"],
});

let db: ReturnType<typeof drizzle> | null = null;

/**
 * Initialize database connection with dual provider support (Neon + Supabase)
 * Uses DATABASE_PROVIDER env var to select which provider to use
 * Defaults to Neon if not specified
 */
function initializeDatabase() {
  const provider = process.env.DATABASE_PROVIDER || "neon";
  let databaseUrl: string | undefined;
  let providerName: string;

  // Determine which database URL to use
  if (provider === "supabase") {
    databaseUrl = process.env.SUPABASE_POSTGRES_URL;
    providerName = "Supabase";
  } else {
    // Default to Neon
    databaseUrl = process.env.NEON_POSTGRES_URL;
    providerName = "Neon";
  }

  // Fallback to legacy POSTGRES_URL if available
  if (!databaseUrl) {
    databaseUrl = process.env.POSTGRES_URL;
    providerName = "PostgreSQL (legacy POSTGRES_URL)";
  }

  // Only initialize if we have a database URL
  if (databaseUrl) {
    console.log(`🗄️  Connecting to ${providerName} database`);
    console.log(`📍 Provider: ${provider}`);

    try {
      const client = postgres(databaseUrl, {
        // Serverless function optimizations
        max: 1, // Limit connections for serverless
        idle_timeout: 20, // Close idle connections after 20 seconds
        connect_timeout: 10, // 10 second connection timeout
      });

      db = drizzle(client, { schema });
      console.log(`✅ Database connection initialized for ${providerName}`);
    } catch (error) {
      console.error(`❌ Failed to initialize database connection:`, error);
      throw error;
    }
  } else {
    console.warn(
      "⚠️  No database URL configured. Set NEON_POSTGRES_URL, SUPABASE_POSTGRES_URL, or POSTGRES_URL"
    );
  }
}

// Initialize on module load
initializeDatabase();

export default db;

/**
 * Helper function to get the current provider
 * Useful for logging and debugging
 */
export function getCurrentProvider(): string {
  const provider = process.env.DATABASE_PROVIDER || "neon";
  return provider === "supabase" ? "Supabase" : "Neon";
}
