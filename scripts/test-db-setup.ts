#!/usr/bin/env node

/**
 * Database Setup Verification Script
 * Tests both Neon and Supabase connections
 * Usage: npx tsx scripts/test-db-setup.ts
 */

import { config } from "dotenv";
import postgres from "postgres";

config({
  path: [".env.local", ".env"],
});

interface DatabaseConfig {
  name: string;
  url: string | undefined;
  env: string;
}

const databases: DatabaseConfig[] = [
  {
    name: "Neon",
    url: process.env.NEON_POSTGRES_URL,
    env: "NEON_POSTGRES_URL",
  },
  {
    name: "Supabase",
    url: process.env.SUPABASE_POSTGRES_URL,
    env: "SUPABASE_POSTGRES_URL",
  },
];

async function testConnection(config: DatabaseConfig): Promise<boolean> {
  if (!config.url) {
    console.log(`  ⚠️  ${config.env} not configured`);
    return false;
  }

  try {
    console.log(`  🔌 Testing ${config.name}...`);
    const connection = postgres(config.url, {
      max: 1,
      connect_timeout: 10,
      idle_timeout: 5,
    });

    // Test connection
    const result = await connection`SELECT 1 as ping`;

    if (result[0]?.ping === 1) {
      console.log(`  ✅ ${config.name} connected successfully`);
      await connection.end();
      return true;
    }

    throw new Error("Ping query failed");
  } catch (error) {
    console.log(
      `  ❌ ${config.name} connection failed:`,
      error instanceof Error ? error.message : "Unknown error",
    );
    return false;
  }
}

async function testChatOwnershipQueries(url: string): Promise<boolean> {
  try {
    const connection = postgres(url, { max: 1 });

    // Check if chat_ownerships table exists
    const tables = await connection`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'chat_ownerships'
    `;

    if (tables.length === 0) {
      console.log("    ⚠️  chat_ownerships table not found (needs migration)");
      await connection.end();
      return false;
    }

    // Check table structure
    const columns = await connection`
      SELECT column_name, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'chat_ownerships'
      ORDER BY ordinal_position
    `;

    console.log("    📋 chat_ownerships columns:");
    for (const col of columns) {
      const nullable = col.is_nullable === "YES" ? "nullable" : "not null";
      console.log(`      - ${col.column_name} (${nullable})`);
    }

    // Verify user_id FK is removed
    const userIdColumn = (
      columns as unknown as Array<{ column_name: string }>
    ).find((c) => c.column_name === "user_id");
    if (userIdColumn) {
      console.log(
        "    ⚠️  user_id column still exists (migration not applied?)",
      );
    } else {
      console.log("    ✅ user_id FK successfully removed (migration applied)");
    }

    await connection.end();
    return true;
  } catch (error) {
    console.log(
      "    ❌ Schema check failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return false;
  }
}

async function main() {
  console.log("\n📊 Database Setup Verification\n");
  console.log("================================\n");

  // Check environment variables
  console.log("1. Environment Variables:");
  const provider = process.env.DATABASE_PROVIDER || "neon";
  console.log(`  📍 Active Provider: ${provider.toUpperCase()}\n`);

  // Test connections
  console.log("2. Connection Tests:");
  let anyConnected = false;

  for (const db of databases) {
    const connected = await testConnection(db);
    if (connected) {
      anyConnected = true;
      console.log(`\n3. Schema Verification (${db.name}):`);
      await testChatOwnershipQueries(db.url!);
    }
    console.log();
  }

  // Summary
  console.log("================================\n");
  if (anyConnected) {
    console.log("✅ Setup verification complete!\n");
    console.log("Next steps:");
    console.log("  1. Run: npm run db:migrate");
    console.log("  2. Start dev server: npm run dev");
    console.log("  3. Test chat operations\n");
  } else {
    console.log("❌ No databases configured or accessible\n");
    console.log("Setup required:");
    console.log("  1. Create .env.local (copy from .env.local.template)");
    console.log("  2. Add NEON_POSTGRES_URL or SUPABASE_POSTGRES_URL");
    console.log("  3. Run this test again\n");
  }
}

main().catch((error) => {
  console.error("Test script error:", error);
  process.exit(1);
});
