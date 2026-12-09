import type { SQLiteDatabase } from "expo-sqlite";

import type { SyncMutation } from "../social";

function mutationId() {
  const cryptoObject = globalThis.crypto;
  return cryptoObject && typeof cryptoObject.randomUUID === "function"
    ? cryptoObject.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function enqueueMutation(
  db: SQLiteDatabase,
  operation: string,
  payload: unknown,
) {
  await db.runAsync(
    "INSERT INTO sync_mutations (id, operation, payload, attempts, last_error, created_at) VALUES (?, ?, ?, 0, NULL, ?)",
    [
      mutationId(),
      operation,
      JSON.stringify(payload),
      new Date().toISOString(),
    ],
  );
}

export async function listPendingMutations(
  db: SQLiteDatabase,
): Promise<SyncMutation[]> {
  const rows = await db.getAllAsync<{
    id: string;
    operation: string;
    payload: string;
    attempts: number;
    last_error: string | null;
    created_at: string;
  }>("SELECT * FROM sync_mutations ORDER BY created_at ASC");
  return rows.map((row) => ({
    id: row.id,
    operation: row.operation,
    payload: row.payload,
    attempts: row.attempts,
    lastError: row.last_error,
    createdAt: row.created_at,
  }));
}

export async function removeMutation(db: SQLiteDatabase, id: string) {
  await db.runAsync("DELETE FROM sync_mutations WHERE id = ?", [id]);
}

export async function markMutationFailed(
  db: SQLiteDatabase,
  id: string,
  error: string,
) {
  await db.runAsync(
    "UPDATE sync_mutations SET attempts = attempts + 1, last_error = ? WHERE id = ?",
    [error, id],
  );
}
