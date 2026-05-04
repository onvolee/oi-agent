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
  const rows = getDb()
    .prepare<Row, [string]>(
      "SELECT * FROM messages WHERE chat_id = ? ORDER BY created_at ASC, id ASC"
    )
    .all(chatId);
  return rows.map(fromRow);
}

export function appendMessage(
  chatId: string,
  message: CodingAgentUIMessage
): void {
  getDb()
    .prepare(
      "INSERT INTO messages (id, chat_id, role, parts, created_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(
      message.id,
      chatId,
      message.role,
      JSON.stringify(message.parts),
      Date.now()
    );
}
