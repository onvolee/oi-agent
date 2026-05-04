# ADR 0003: Multi-chat concurrency without resumable streams

**Date:** 2026-05-04
**Status:** Accepted

## Context

The user can start a new chat while a previous one is still streaming, switch back to the previous chat, and expects to see the running stream's latest state. The user might also refresh the browser mid-stream.

AI SDK provides `experimental_resume` and a documented pattern for replayable SSE streams that survive client disconnect. This requires server-side state (per-stream replay buffer, TTL, broker) and a reconnect protocol on the client.

## Decision

We do **not** implement resumable streams. We implement a weaker but much simpler model — the "X+Z" pattern from the design discussion:

- **Client side (X):** a `ChatRegistry` context mounted at app root holds long-lived chat instances keyed by `chatId`. URL navigation only changes which one renders — no instance is unmounted, so its in-flight stream keeps updating.
- **Server side (Z):** the route handler calls `consumeStream(stream)` to ensure the agent loop runs to completion even if the client disconnects, and `onFinish` writes the full message to the DB.

## Consequences

**Works**

- Switching between chats during a stream — old chat keeps streaming in the background, switching back shows live updates
- Closing the tab or browser crash mid-stream — server still completes the agent loop, result lands in DB, visible on next visit

**Does not work**

- Browser refresh mid-stream — the live stream view is lost. The user sees the chat re-load from DB; if the agent is still running server-side, the new assistant message appears only after `onFinish` fires. No "live tail after refresh."

## Why we accept the gap

True resumable streams (the "Y" option) is a significant project on its own — replay buffer, TTL eviction, reconnect heartbeat, cross-tab coordination. It is orthogonal to the persistence work that motivated this design. The current X+Z model covers the realistic everyday workflow (switch chats, agent finishes in background) and degrades gracefully — refresh loses the *live* stream but not the *result*. If the gap proves painful in practice, this ADR can be superseded by a focused resumable-streams ADR.
