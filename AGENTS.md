# NavbatTaksi Agent Instructions

Uzbek shared taxi queue system. Monorepo structure with Expo/React Native client (`mobile/`) and Supabase PostgreSQL backend (`supabase/`).

## Quick Commands

- **Local Setup & Start Supabase:** `./scripts/dev-up.sh` (requires Docker + Supabase CLI). Note: needs `SUPABASE_AUTH_SMS_TWILIO_AUTH_TOKEN=local-dummy-token` if run standalone.
- **Database Reset:** `npx supabase db reset`
- **DB Tests (pgTAP):** `npx supabase test db`
- **Load Test (Deno):** `./scripts/run-load-test.sh` (requires running local Supabase)
- **Full Test Suite:** `./scripts/test-all.sh` (supports `RESET_DB=1 ./scripts/test-all.sh`)
- **Mobile Checks (run inside `mobile/`):**
  - Typecheck: `npm run typecheck` (`tsc --noEmit`)
  - Lint: `npm run lint` (`expo lint`)
  - Unit Tests: `npm test` (`jest`)
  - Generate TypeScript Types: `npm run gen:types` (run after any DB schema change)

## Architecture & Conventions

- **Database / RPCs:** RLS is enabled on all tables. All client data access and mutations must go through PostgreSQL RPC functions (e.g., `book_seat`, `get_route_queue`, `cancel_booking`).
- **Auth (Phone + Telegram OTP):** Supabase Auth uses phone verification via Telegram bot. Users share their contact via Telegram bot (`telegram_contacts`), and verification OTP codes are sent via Supabase Send SMS hook to their Telegram chat.
- **Navigation:** Expo Router in `mobile/app/`. Route guards and access rules are in `mobile/src/core/guards.ts` and `redirect.ts`.
- **Realtime & Outbox:** Supabase Realtime Broadcast (`route:<route_id>`, `user:<user_id>`) with fallback polling in `mobile/src/core/realtime.ts`. Database notifications use an outbox pattern (`notifications` table + `pg_net` / pg_cron dispatch).

## Gotchas & Rules

- **Migrations:** Never edit existing migration files in `supabase/migrations/`. Always create a new migration: `npx supabase migration new <name>`.
- **TypeScript Types:** Run `npm run gen:types` in `mobile/` to update `src/types/database.ts` after schema changes.
- **Expo / React Native Rules:** See `mobile/AGENTS.md` for Expo SDK 58 versioning guidelines, EAS build notes, and CNG rules.
