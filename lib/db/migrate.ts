// Load environment variables
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

config({
  path: [".env.local", ".env"],
});

const runMigrate = async () => {
  // Determine which database URL to use based on DATABASE_PROVIDER
  const databaseProvider = process.env.DATABASE_PROVIDER || "neon";
  let databaseUrl: string | undefined;

  if (databaseProvider === "supabase") {
    databaseUrl = process.env.SUPABASE_POSTGRES_URL;
  } else {
    // Default to Neon
    databaseUrl = process.env.NEON_POSTGRES_URL;
  }

  // Fallback to legacy POSTGRES_URL
  if (!databaseUrl) {
    databaseUrl = process.env.POSTGRES_URL;
  }

  if (!databaseUrl) {
    console.log(
      "No database URL found. Set NEON_POSTGRES_URL, SUPABASE_POSTGRES_URL, or POSTGRES_URL",
    );
    console.log("Skipping migrations");
    process.exit(0);
  }

  const connection = postgres(databaseUrl, { max: 1 });
  const db = drizzle(connection);

  console.log(`⏳ Running migrations on ${databaseProvider}...`);
  const start = Date.now();

  await migrate(db, { migrationsFolder: "lib/db/migrations" });

  const end = Date.now();

  console.log(
    `✅ Migrations completed on ${databaseProvider} in ${end - start}ms`,
  );

  process.exit(0);
};

runMigrate().catch((err) => {
  console.error("❌ Migration failed");
  console.error(err);
  process.exit(1);
});
