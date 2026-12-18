import type { SQLiteDatabase } from "expo-sqlite";

import { LOCAL_PROFILE_ID } from "./schema";
import { withDatabaseTransaction } from "./transaction";
import { listLibraryItems } from "./library-query";
import { toDateKey } from "./dates";
import { MAX_INITIAL_CONSUMPTIONS } from "./types";
import {
  normalizeTags,
  validateConsumption,
  validateLibraryItem,
} from "./validation";
import type {
  ConsumptionEvent,
  CreateConsumptionInput,
  CreateLibraryItemInput,
  LibraryItem,
  MediaType,
  PagedResult,
  Profile,
  PublicProfile,
} from "./types";

type ConsumptionRow = {
  id: string;
  library_item_id: string;
  consumed_on: string;
  comment: string;
  rating: number | null;
  context_private: string;
  created_at: string;
  updated_at: string;
  title: string;
  type: MediaType;
};

function id() {
  const cryptoObject = globalThis.crypto;
  return cryptoObject && typeof cryptoObject.randomUUID === "function"
    ? cryptoObject.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function now() {
  return new Date().toISOString();
}

function toConsumptionEvent(row: ConsumptionRow): ConsumptionEvent {
  return {
    id: row.id,
    libraryItemId: row.library_item_id,
    consumedOn: row.consumed_on,
    comment: row.comment,
    rating: row.rating,
    contextPrivate: row.context_private,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    title: row.title,
    type: row.type,
  };
}

export async function getLibraryItem(db: SQLiteDatabase, itemId: string) {
  const result = await listLibraryItems(db, {
    itemId,
    filters: { query: "" },
    page: 1,
    pageSize: 1000,
  });
  return result.items.find((item) => item.id === itemId) ?? null;
}

async function saveTags(db: SQLiteDatabase, itemId: string, tags: string[]) {
  await db.runAsync("DELETE FROM library_item_tags WHERE library_item_id = ?", [
    itemId,
  ]);
  for (const tag of normalizeTags(tags)) {
    const tagId = id();
    await db.runAsync(
      `INSERT OR IGNORE INTO tags (id, profile_id, name, normalized_name) VALUES (?, ?, ?, ?)`,
      [tagId, LOCAL_PROFILE_ID, tag, tag.toLocaleLowerCase()],
    );
    const savedTag = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM tags WHERE profile_id = ? AND normalized_name = ?",
      [LOCAL_PROFILE_ID, tag.toLocaleLowerCase()],
    );
    if (savedTag) {
      await db.runAsync(
        "INSERT OR IGNORE INTO library_item_tags (library_item_id, tag_id) VALUES (?, ?)",
        [itemId, savedTag.id],
      );
    }
  }
}

export async function createLibraryItem(
  db: SQLiteDatabase,
  input: CreateLibraryItemInput,
) {
  const validation = validateLibraryItem(input);
  if (!validation.valid) {
    throw new Error(Object.values(validation.errors).join(" "));
  }
  const count = input.initialConsumptionCount ?? 0;
  if (
    !Number.isInteger(count) ||
    count < 0 ||
    count > MAX_INITIAL_CONSUMPTIONS
  ) {
    throw new Error(
      `Enter a consumption count between 0 and ${MAX_INITIAL_CONSUMPTIONS}.`,
    );
  }

  const itemId = id();
  const titleId = id();
  const timestamp = now();
  await withDatabaseTransaction(db, async () => {
    await db.runAsync(
      "INSERT INTO titles (id, owner_id, title, type, cover_url, source_provider, source_id, source_url, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        titleId,
        LOCAL_PROFILE_ID,
        input.title.trim(),
        input.type,
        input.coverUrl ?? null,
        input.source?.provider ?? null,
        input.source?.externalId ?? null,
        input.source?.sourceUrl ?? null,
        timestamp,
        timestamp,
      ],
    );
    await db.runAsync(
      `INSERT INTO library_items
        (id, profile_id, title_id, status, progress_value, progress_total, progress_unit, rating, added_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        itemId,
        LOCAL_PROFILE_ID,
        titleId,
        input.status,
        input.progressValue ?? null,
        input.progressTotal ?? null,
        input.progressUnit ?? null,
        input.rating ?? null,
        timestamp,
        timestamp,
      ],
    );
    await db.runAsync(
      "INSERT INTO private_library_notes (library_item_id, notes_private) VALUES (?, ?)",
      [itemId, input.notesPrivate?.trim() ?? ""],
    );
    await saveTags(db, itemId, input.tags ?? []);
    const consumedOn = toDateKey();
    for (let index = 0; index < count; index += 1) {
      await db.runAsync(
        `INSERT INTO consumption_events
          (id, library_item_id, consumed_on, rating, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id(), itemId, consumedOn, input.rating ?? null, timestamp, timestamp],
      );
    }
  });
  return getLibraryItem(db, itemId);
}

export async function updateLibraryItem(
  db: SQLiteDatabase,
  itemId: string,
  input: CreateLibraryItemInput,
) {
  const validation = validateLibraryItem(input);
  if (!validation.valid)
    throw new Error(Object.values(validation.errors).join(" "));
  const existing = await db.getFirstAsync<{ title_id: string }>(
    "SELECT title_id FROM library_items WHERE id = ? AND profile_id = ?",
    [itemId, LOCAL_PROFILE_ID],
  );
  if (!existing) throw new Error("The item does not exist.");

  const timestamp = now();
  await withDatabaseTransaction(db, async () => {
    await db.runAsync(
      "UPDATE titles SET title = ?, type = ?, cover_url = COALESCE(?, cover_url), updated_at = ? WHERE id = ?",
      [
        input.title.trim(),
        input.type,
        input.coverUrl ?? null,
        timestamp,
        existing.title_id,
      ],
    );
    await db.runAsync(
      `UPDATE library_items SET status = ?, progress_value = ?, progress_total = ?, progress_unit = ?, rating = ?, updated_at = ? WHERE id = ?`,
      [
        input.status,
        input.progressValue ?? null,
        input.progressTotal ?? null,
        input.progressUnit ?? null,
        input.rating ?? null,
        timestamp,
        itemId,
      ],
    );
    await db.runAsync(
      "INSERT INTO private_library_notes (library_item_id, notes_private) VALUES (?, ?) ON CONFLICT(library_item_id) DO UPDATE SET notes_private = excluded.notes_private",
      [itemId, input.notesPrivate?.trim() ?? ""],
    );
    await saveTags(db, itemId, input.tags ?? []);
  });
  return getLibraryItem(db, itemId);
}

export async function deleteLibraryItem(db: SQLiteDatabase, itemId: string) {
  const result = await db.runAsync(
    "DELETE FROM library_items WHERE id = ? AND profile_id = ?",
    [itemId, LOCAL_PROFILE_ID],
  );
  if (result.changes === 0) {
    throw new Error("The item does not exist or has already been removed.");
  }
}

export async function findLibraryItemBySource(
  db: SQLiteDatabase,
  provider: string,
  externalId: string,
) {
  const row = await db.getFirstAsync<{ id: string }>(
    `SELECT li.id
     FROM library_items li
     JOIN titles t ON t.id = li.title_id
     WHERE li.profile_id = ? AND t.source_provider = ? AND t.source_id = ?`,
    [LOCAL_PROFILE_ID, provider, externalId],
  );
  return row ? getLibraryItem(db, row.id) : null;
}

export async function listConsumptionEvents(
  db: SQLiteDatabase,
  itemId: string,
): Promise<ConsumptionEvent[]> {
  const rows = await db.getAllAsync<ConsumptionRow>(
    `SELECT ce.*, COALESCE(pcc.context_private, '') AS context_private, t.title, t.type
     FROM consumption_events ce
     JOIN library_items li ON li.id = ce.library_item_id
     JOIN titles t ON t.id = li.title_id
     LEFT JOIN private_consumption_context pcc ON pcc.consumption_event_id = ce.id
     WHERE ce.library_item_id = ? AND li.profile_id = ?
     ORDER BY ce.consumed_on DESC, ce.created_at DESC`,
    [itemId, LOCAL_PROFILE_ID],
  );
  return rows.map(toConsumptionEvent);
}

export async function listGlobalHistory(
  db: SQLiteDatabase,
  page = 1,
  pageSize = 20,
): Promise<PagedResult<ConsumptionEvent>> {
  const events = await listHistoryEvents(db);
  const start = (page - 1) * pageSize;
  return {
    items: events.slice(start, start + pageSize),
    page,
    pageSize,
    hasMore: start + pageSize < events.length,
    total: events.length,
  };
}

export async function listHistoryEvents(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<ConsumptionRow>(
    `SELECT ce.*, COALESCE(pcc.context_private, '') AS context_private, t.title, t.type
     FROM consumption_events ce
     JOIN library_items li ON li.id = ce.library_item_id
     JOIN titles t ON t.id = li.title_id
     LEFT JOIN private_consumption_context pcc ON pcc.consumption_event_id = ce.id
     WHERE li.profile_id = ?
     ORDER BY ce.consumed_on DESC, ce.created_at DESC`,
    [LOCAL_PROFILE_ID],
  );
  return rows.map(toConsumptionEvent);
}

export async function createConsumption(
  db: SQLiteDatabase,
  input: CreateConsumptionInput,
) {
  const validation = validateConsumption(input);
  if (!validation.valid)
    throw new Error(Object.values(validation.errors).join(" "));
  const eventId = input.operationId ?? id();
  const previous = (await listConsumptionEvents(db, input.libraryItemId)).find(
    (event) => event.id === eventId,
  );
  if (previous) {
    return previous;
  }
  const timestamp = now();
  await withDatabaseTransaction(db, async () => {
    await db.runAsync(
      `INSERT OR IGNORE INTO consumption_events (id, library_item_id, consumed_on, comment, rating, created_at, updated_at)
       SELECT ?, id, ?, ?, ?, ?, ? FROM library_items WHERE id = ? AND profile_id = ?`,
      [
        eventId,
        input.consumedOn,
        input.comment?.trim() ?? "",
        input.rating ?? null,
        timestamp,
        timestamp,
        input.libraryItemId,
        LOCAL_PROFILE_ID,
      ],
    );
    await db.runAsync(
      "INSERT OR IGNORE INTO private_consumption_context (consumption_event_id, context_private) SELECT ?, ? WHERE EXISTS (SELECT 1 FROM consumption_events WHERE id = ? AND library_item_id = ?)",
      [
        eventId,
        input.contextPrivate?.trim() ?? "",
        eventId,
        input.libraryItemId,
      ],
    );
  });
  const event = (await listConsumptionEvents(db, input.libraryItemId)).find(
    (item) => item.id === eventId,
  );
  if (!event) throw new Error("The consumption event could not be saved.");
  return event;
}

export async function updateConsumption(
  db: SQLiteDatabase,
  eventId: string,
  input: Omit<CreateConsumptionInput, "libraryItemId">,
) {
  const validation = validateConsumption({
    ...input,
    libraryItemId: "existing",
  });
  if (!validation.valid)
    throw new Error(Object.values(validation.errors).join(" "));
  const timestamp = now();
  await withDatabaseTransaction(db, async () => {
    await db.runAsync(
      `UPDATE consumption_events SET consumed_on = ?, comment = ?, rating = ?, updated_at = ?
       WHERE id = ?`,
      [
        input.consumedOn,
        input.comment?.trim() ?? "",
        input.rating ?? null,
        timestamp,
        eventId,
      ],
    );
    await db.runAsync(
      "INSERT INTO private_consumption_context (consumption_event_id, context_private) VALUES (?, ?) ON CONFLICT(consumption_event_id) DO UPDATE SET context_private = excluded.context_private",
      [eventId, input.contextPrivate?.trim() ?? ""],
    );
  });
}

export async function deleteConsumption(db: SQLiteDatabase, eventId: string) {
  await db.runAsync(
    `DELETE FROM consumption_events WHERE id = ? AND library_item_id IN
     (SELECT id FROM library_items WHERE profile_id = ?)`,
    [eventId, LOCAL_PROFILE_ID],
  );
}

export async function getProfile(db: SQLiteDatabase): Promise<Profile> {
  const row = await db.getFirstAsync<{
    id: string;
    display_name: string;
    is_public: number;
    share_slug: string;
    created_at: string;
    updated_at: string;
  }>("SELECT * FROM profiles WHERE id = ?", [LOCAL_PROFILE_ID]);
  if (!row) throw new Error("The local profile could not be found.");
  return {
    id: row.id,
    displayName: row.display_name,
    isPublic: Boolean(row.is_public),
    shareSlug: row.share_slug,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function updateProfile(
  db: SQLiteDatabase,
  input: Pick<Profile, "displayName" | "isPublic" | "shareSlug">,
) {
  await db.runAsync(
    "UPDATE profiles SET display_name = ?, is_public = ?, share_slug = ?, updated_at = ? WHERE id = ?",
    [
      input.displayName.trim() || "Keeply guest",
      input.isPublic ? 1 : 0,
      input.shareSlug.trim() || "guest",
      now(),
      LOCAL_PROFILE_ID,
    ],
  );
  return getProfile(db);
}

export async function getPublicProfile(
  db: SQLiteDatabase,
): Promise<PublicProfile> {
  const profile = await getProfile(db);
  if (!profile.isPublic) {
    return {
      profile: {
        displayName: profile.displayName,
        shareSlug: profile.shareSlug,
      },
      items: [],
    };
  }
  const result = await listLibraryItems(db, { page: 1, pageSize: 1000 });
  return {
    profile: { displayName: profile.displayName, shareSlug: profile.shareSlug },
    items: result.items.map(({ notesPrivate: _notesPrivate, ...item }) => item),
  };
}
