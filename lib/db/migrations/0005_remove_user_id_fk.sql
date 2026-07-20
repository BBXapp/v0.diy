-- Migration: Remove user_id foreign key from chat_ownerships
-- Purpose: Simplify schema for solo app (no multi-user dependency)
-- This migration makes chat_ownerships independent of users table

-- Drop the foreign key constraint
ALTER TABLE "chat_ownerships" DROP CONSTRAINT "chat_ownerships_user_id_fk";

-- Drop the user_id column
ALTER TABLE "chat_ownerships" DROP COLUMN "user_id";

-- Verify unique constraint on v0_chat_id remains
-- (already set by schema definition)
