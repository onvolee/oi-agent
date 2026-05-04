# ADR 0002: `bun:sqlite` directly, no ORM, DB at `~/.oi-agent/chat.db`

**Date:** 2026-05-04
**Status:** Accepted

## Context

oi-agent is single-user and local-first — server runs on the user's machine, no auth, no multi-tenancy. We need persistence for workspaces, chats, and messages.

## Decision

- **Engine:** `bun:sqlite` (built into Bun, no install)
- **Location:** `~/.oi-agent/chat.db` (user home, not the repo)
- **Access:** raw `db.prepare(sql).all/run`, no Drizzle / Prisma / Kysely
- **Migrations:** a single `schema.sql` `CREATE TABLE IF NOT EXISTS …` block, idempotent, run once on first connection

## Alternatives considered

- **Postgres + Drizzle** — overkill for 3 tables in a local-only app; introduces an external service to run; designed for the multi-user case we explicitly do not have.
- **JSON file per chat** — fine for read but painful for "list chats in workspace ordered by `updated_at`" without loading every file; concurrent writes need a lock.
- **DB inside the repo** (e.g., `apps/web/.oi-agent.db`) — would conflict with `git clean`, get accidentally committed, and not survive `rm -rf` of the repo.

## Consequences

**Wins**

- Zero install, zero config, zero migration tooling
- The entire DB is a single file the user can backup, copy, or delete
- Survives project reinstall and `git clean -fdx`
- ~5 SQL statements is less code than the equivalent ORM setup

**Losses**

- No type-safe query builder — queries are strings, errors surface at runtime
- No automatic migrations — schema changes need a hand-written `ALTER TABLE` step

**Migration path** — if the project ever needs multi-user / cloud, the schema is small and portable. Swap the storage layer for Postgres + Drizzle behind the same `loadChat` / `saveChat` interface; UI and agent code are untouched.
