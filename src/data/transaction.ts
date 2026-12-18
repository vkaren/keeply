import type { SQLiteDatabase } from "expo-sqlite";

const pending = new WeakMap<SQLiteDatabase, Promise<unknown>>();

// Expo's async transactions share a connection. Queue writers on that connection.
export async function withDatabaseTransaction<T>(
  db: SQLiteDatabase,
  work: () => Promise<T>,
): Promise<T> {
  const previous = pending.get(db) ?? Promise.resolve();
  const operation = previous
    .catch(() => undefined)
    .then(async () => {
      let result: T;
      await db.withTransactionAsync(async () => {
        result = await work();
      });
      return result!;
    });
  pending.set(db, operation);
  try {
    return await operation;
  } finally {
    if (pending.get(db) === operation) {
      pending.delete(db);
    }
  }
}
