# Dual Neon & Supabase Setup Guide

This application is configured to support **both Neon and Supabase** databases for maximum flexibility. You can switch between providers by changing a single environment variable.

## Table of Contents
- [Quick Start](#quick-start)
- [Environment Configuration](#environment-configuration)
- [Provider Selection](#provider-selection)
- [Local Development](#local-development)
- [Running Migrations](#running-migrations)
- [Vercel Deployment](#vercel-deployment)
- [Testing Provider Switching](#testing-provider-switching)
- [Troubleshooting](#troubleshooting)

---

## Quick Start

### 1. Create `.env.local` File

Copy the connection strings from your Neon or Supabase dashboards:

```bash
# Choose your provider (neon or supabase)
DATABASE_PROVIDER=neon

# Neon Database Connection
NEON_POSTGRES_URL=postgresql://user:password@host/database

# Supabase Database Connection
SUPABASE_POSTGRES_URL=postgresql://user:password@db.xxx.supabase.co:5432/postgres

# Optional: Legacy URL (auto-filled based on DATABASE_PROVIDER)
POSTGRES_URL=
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Run Migrations

```bash
npm run db:migrate
```

### 4. Start Development Server

```bash
npm run dev
```

---

## Environment Configuration

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_PROVIDER` | Yes | Choose `neon` (default) or `supabase` |
| `NEON_POSTGRES_URL` | If provider=neon | PostgreSQL connection string from Neon |
| `SUPABASE_POSTGRES_URL` | If provider=supabase | PostgreSQL connection string from Supabase |
| `POSTGRES_URL` | No | Legacy fallback (used if provider URL not set) |
| `AUTH_SECRET` | No | For session encryption (optional for solo app) |

### Getting Connection Strings

**From Neon:**
1. Go to your Neon project dashboard
2. Click "Connection string"
3. Copy the full PostgreSQL URL

**From Supabase:**
1. Go to your Supabase project dashboard
2. Click "Connect" → "URI"
3. Copy the PostgreSQL connection string

---

## Provider Selection

### Switch to Neon (Default)

```bash
# .env.local
DATABASE_PROVIDER=neon
NEON_POSTGRES_URL=postgresql://...
```

### Switch to Supabase

```bash
# .env.local
DATABASE_PROVIDER=supabase
SUPABASE_POSTGRES_URL=postgresql://...
```

**The application will:**
- Connect to the selected provider's database
- Run all queries against that provider
- Log which provider is in use

---

## Local Development

### Setup Process

```bash
# 1. Install dependencies
npm install

# 2. Create .env.local with your database URLs
cp .env.example .env.local
# Edit .env.local with your actual connection strings

# 3. Run migrations
npm run db:migrate

# 4. Start development server
npm run dev
```

### Verify Connection

Check the console output for:
```
🗄️  Connecting to Neon database
📍 Provider: neon
✅ Database connection initialized for Neon
```

or

```
🗄️  Connecting to Supabase database
📍 Provider: supabase
✅ Database connection initialized for Supabase
```

---

## Running Migrations

### Available Migration Commands

```bash
# Generate new migrations (when schema changes)
npm run db:generate

# Run all pending migrations
npm run db:migrate

# View migration status
npm run db:studio
```

### Migration Process

1. Schema changes are defined in `/lib/db/schema.ts`
2. Run `npm run db:generate` to create migration files
3. Migrations are stored in `/lib/db/migrations/`
4. `npm run db:migrate` applies pending migrations

### Migration Details for This Project

**New Migration (v0.5): Remove user_id from chat_ownerships**

This migration simplifies the schema for solo app usage:
- Removes the `user_id` foreign key from `chat_ownerships` table
- Allows chat tracking without requiring user accounts
- Maintains backward compatibility with existing data

**Run it with:**
```bash
npm run db:migrate
```

---

## Vercel Deployment

### Deployment Steps

1. **Connect your Vercel project:**
   ```bash
   vercel link
   ```

2. **Set environment variables in Vercel:**

   Go to Vercel Dashboard → Settings → Environment Variables

   Add these variables:
   ```
   DATABASE_PROVIDER=neon  (or supabase)
   NEON_POSTGRES_URL=your_neon_connection_string
   SUPABASE_POSTGRES_URL=your_supabase_connection_string
   AUTH_SECRET=your_secret_key  (optional)
   ```

3. **Deploy:**
   ```bash
   vercel deploy --prod
   ```

### Automatic Migration on Deploy

The build process automatically runs migrations:
```json
{
  "scripts": {
    "build": "npm run db:migrate && next build"
  }
}
```

This ensures your database schema is always up-to-date before the app starts.

---

## Testing Provider Switching

### Test Neon Connection

```bash
# .env.local
DATABASE_PROVIDER=neon
NEON_POSTGRES_URL=postgresql://...

npm run dev
```

Verify in console:
- "Connecting to Neon database"
- "Provider: neon"
- "Database connection initialized"

### Test Supabase Connection

```bash
# .env.local
DATABASE_PROVIDER=supabase
SUPABASE_POSTGRES_URL=postgresql://...

npm run dev
```

Verify in console:
- "Connecting to Supabase database"
- "Provider: supabase"
- "Database connection initialized"

### Test Chat Operations

1. **Create chat ownership:**
   ```bash
   curl -X POST http://localhost:3000/api/chat/ownership \
     -H "Content-Type: application/json" \
     -d '{"chatId": "test-chat-123"}'
   ```

2. **Get all chats:**
   ```bash
   curl http://localhost:3000/api/chats
   ```

3. **Delete chat:**
   ```bash
   curl -X DELETE http://localhost:3000/api/chats/[chatId]
   ```

---

## Troubleshooting

### "Database URL not configured" Error

**Cause:** No database URL found

**Fix:** Ensure `.env.local` has at least one of:
- `NEON_POSTGRES_URL`
- `SUPABASE_POSTGRES_URL`
- `POSTGRES_URL`

### "Connection refused" Error

**Cause:** Database URL is invalid or unreachable

**Fix:**
1. Verify the connection string is correct
2. Check that the database is online
3. Ensure network access is allowed

### Migrations Not Running

**Cause:** No database URL available at build time

**Fix:** Set environment variables in Vercel before deploying

### Provider Switching Not Working

**Cause:** Wrong environment variable name or value

**Fix:** Verify `DATABASE_PROVIDER` is exactly `neon` or `supabase` (lowercase)

---

## Database Schema

### chat_ownerships Table (Simplified)

After migration v0.5:

```sql
CREATE TABLE "chat_ownerships" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "v0_chat_id" varchar(255) UNIQUE NOT NULL,
  "created_at" timestamp DEFAULT now()
);
```

**Key changes:**
- ✅ Removed `user_id` foreign key (no multi-user dependency)
- ✅ Kept `v0_chat_id` unique constraint
- ✅ Simplified for single-user operation

### Query Functions (Updated)

```typescript
// New simplified functions
getAllChatIds()           // Get all chats (no user filter)
getAllChatCountByTime()   // Count chats in time window

// Legacy functions (still work with optional userId)
getChatIdsByUserId(userId?)    // Returns all chats if userId not provided
getChatCountByUserId(userId?)  // Returns total count if userId not provided
```

---

## Architecture Overview

```
┌─────────────────┐
│  Next.js App    │
└────────┬────────┘
         │
    ┌────▼────────────────────────┐
    │   lib/db/connection.ts       │
    │  (Dual Provider Selection)   │
    └────┬────────────────────────┘
         │
    ┌────▼──────┐    ┌──────────┐
    │   Neon    │    │ Supabase │
    │ PostgreSQL│    │PostgreSQL│
    └───────────┘    └──────────┘

Environment: DATABASE_PROVIDER=neon|supabase
```

### Connection Flow

1. Application loads `.env.local`
2. Reads `DATABASE_PROVIDER` value
3. Selects corresponding database URL
4. Initializes postgres-js connection
5. Creates Drizzle ORM instance
6. All queries use selected provider

---

## Performance Notes

### Neon Optimizations
- **Connection Pooling:** Auto-managed by Neon
- **Serverless:** Optimized for Vercel Functions
- **Max Connections:** Limited to 1 for serverless

### Supabase Optimizations
- **pgBouncer Pooling:** Built-in connection pooling
- **Serverless:** Compatible with Vercel Functions
- **Max Connections:** Limited to 1 for serverless

Both providers are equally efficient for this solo app.

---

## Support & Next Steps

1. **Testing:** Verify both providers work before production deploy
2. **Monitoring:** Check database query performance in provider dashboards
3. **Backups:** Enable automatic backups in both providers
4. **Scaling:** If needed, both support scaling up resources

---

## Files Modified

- ✅ `.env.example` - Added dual provider configuration
- ✅ `drizzle.config.ts` - Dynamic provider selection
- ✅ `lib/db/connection.ts` - Dual provider initialization
- ✅ `lib/db/schema.ts` - Simplified chat_ownerships table
- ✅ `lib/db/queries.ts` - Updated query functions
- ✅ `lib/db/migrate.ts` - Dual provider migration runner
- ✅ `lib/db/migrations/0005_remove_user_id_fk.sql` - Schema migration
- ✅ `lib/db/migrations/meta/_journal.json` - Migration registry

---

## Production Checklist

Before deploying to production:

- [ ] Test both Neon and Supabase connections locally
- [ ] Run migrations successfully on both providers
- [ ] Verify chat operations work on both providers
- [ ] Set all environment variables in Vercel
- [ ] Test deploy to production
- [ ] Verify database is accessible from Vercel Functions
- [ ] Monitor logs for any connection errors
- [ ] Enable database backups in both providers
