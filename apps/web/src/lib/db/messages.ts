import type { CodingAgentUIMessage } from "@oi-agent/agent";
import { getDb } from "./client";

type Row = {
  id: string;
  chat_id: string;
  role: "user" | "assistant";
  parts: string;
  created_at: number;
};

const fromRow = (row: Row): CodingAgentUIMessage =>
  ({
    id: row.id,
    role: row.role,
    parts: JSON.parse(row.parts),
  }) as CodingAgentUIMessage;

export function loadMessages(chatId: string): CodingAgentUIMessage[] {
  // ORDER BY rowid is insertion order regardless of Date.now() collisions
  // when several messages are appended in the same millisecond.
  const rows = getDb()
    .prepare<[string], Row>(
      "SELECT * FROM messages WHERE chat_id = ? ORDER BY rowid ASC"
    )
    .all(chatId);
  return rows.map(fromRow);
}

export function appendMessage(
  chatId: string,
  message: CodingAgentUIMessage
): void {
  // INSERT OR IGNORE so a client retry of the same user message id does not
  // 500. Duplicate-id collisions for genuinely different content would silently
  // keep the first row — acceptable since ids are 24+ char nanoids/createId.
  getDb()
    .prepare(
      "INSERT OR IGNORE INTO messages (id, chat_id, role, parts, created_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(
      message.id,
      chatId,
      message.role,
      JSON.stringify(message.parts),
      Date.now()
    );
}
