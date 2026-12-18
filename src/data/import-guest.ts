import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";

import { initializeDatabase } from "./schema";
import { findLibraryItemBySource } from "./repository";
import { listLibraryItems } from "./library-query";
import { withDatabaseTransaction } from "./transaction";

type Row = Record<string, string | number | null>;

async function copyRows(
  source: SQLiteDatabase,
  target: SQLiteDatabase,
  table: string,
  where: string,
  itemId: string,
) {
  const rows = await source.getAllAsync<Row>(
    `SELECT * FROM ${table} WHERE ${where}`,
    [itemId],
  );
  for (const row of rows) {
    const columns = Object.keys(row);
    await target.runAsync(
      `INSERT OR IGNORE INTO ${table} (${columns.join(",")}) VALUES (${columns.map(() => "?").join(",")})`,
      Object.values(row),
    );
  }
}

// The source guest database is retained. Each source item is imported at most once.
export async function importGuestLibrary(target: SQLiteDatabase) {
  const source = await openDatabaseAsync("keeply.db");
  try {
    await initializeDatabase(source);
    await target.execAsync(
      "CREATE TABLE IF NOT EXISTS guest_imports (source_id TEXT PRIMARY KEY NOT NULL)",
    );
    const { items } = await listLibraryItems(source, {
      pageSize: Number.MAX_SAFE_INTEGER,
    });
    let imported = 0;
    for (const item of items) {
      await withDatabaseTransaction(target, async () => {
        const done = await target.getFirstAsync(
          "SELECT source_id FROM guest_imports WHERE source_id = ?",
          [item.id],
        );
        if (done) {
          return;
        }
        const existing = item.source
          ? await findLibraryItemBySource(
              target,
              item.source.provider,
              item.source.externalId,
            )
          : null;
        if (!existing) {
          await copyRows(
            source,
            target,
            "titles",
            "id IN (SELECT title_id FROM library_items WHERE id = ?)",
            item.id,
          );
          await copyRows(source, target, "library_items", "id = ?", item.id);
          await copyRows(
            source,
            target,
            "private_library_notes",
            "library_item_id = ?",
            item.id,
          );
          // Match tags by normalized name because an account may already use them.
          const tags = await source.getAllAsync<Row>(
            "SELECT tags.* FROM tags JOIN library_item_tags lit ON lit.tag_id = tags.id WHERE lit.library_item_id = ?",
            [item.id],
          );
          for (const tag of tags) {
            await target.runAsync(
              "INSERT OR IGNORE INTO tags (id, profile_id, name, normalized_name) VALUES (?, ?, ?, ?)",
              [tag.id, tag.profile_id, tag.name, tag.normalized_name],
            );
            await target.runAsync(
              "INSERT OR IGNORE INTO library_item_tags (library_item_id, tag_id) SELECT ?, id FROM tags WHERE profile_id = ? AND normalized_name = ?",
              [item.id, tag.profile_id, tag.normalized_name],
            );
          }
          await copyRows(
            source,
            target,
            "consumption_events",
            "library_item_id = ?",
            item.id,
          );
          await copyRows(
            source,
            target,
            "private_consumption_context",
            "consumption_event_id IN (SELECT id FROM consumption_events WHERE library_item_id = ?)",
            item.id,
          );
          imported += 1;
        }
        await target.runAsync(
          "INSERT INTO guest_imports (source_id) VALUES (?)",
          [item.id],
        );
      });
    }
    return imported;
  } finally {
    await source.closeAsync();
  }
}
