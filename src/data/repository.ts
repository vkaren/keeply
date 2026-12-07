import type { SQLiteDatabase } from "expo-sqlite";

import { LOCAL_PROFILE_ID } from "./schema";
import {
  normalizeTags,
  validateConsumption,
  validateLibraryItem,
} from "./validation";
import type {
  ConsumptionEvent,
  CreateConsumptionInput,
  CreateLibraryItemInput,
  LibraryFilters,
  LibraryItem,
  LibraryQuery,
  LibrarySort,
  MediaType,
  PagedResult,
  Profile,
  PublicProfile,
} from "./types";

type LibraryRow = {
  id: string;
  title: string;
  type: MediaType;
  status: LibraryItem["status"];
  progress_value: number | null;
  progress_total: number | null;
  progress_unit: LibraryItem["progressUnit"];
  rating: number | null;
  added_at: string;
  updated_at: string;
  tags: string;
  notes_private?: string;
  consumption_count: number;
  first_consumed_on: string | null;
  last_consumed_on: string | null;
};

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

const SORT_COLUMNS: Record<LibrarySort, string> = {
  title: "title COLLATE NOCASE",
  added_at: "li.added_at",
  activity: "last_consumed_on",
  rating: "li.rating",
  consumption_count: "consumption_count",
};

function id() {
  const randomUUID = globalThis.crypto?.randomUUID;
  return randomUUID
    ? randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function now() {
  return new Date().toISOString();
}

function toLibraryItem(row: LibraryRow): LibraryItem {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    status: row.status,
    progressValue: row.progress_value,
    progressTotal: row.progress_total,
    progressUnit: row.progress_unit,
    rating: row.rating,
    tags: row.tags ? row.tags.split(",").filter(Boolean) : [],
    notesPrivate: row.notes_private ?? "",
    addedAt: row.added_at,
    updatedAt: row.updated_at,
    consumptionCount: Number(row.consumption_count ?? 0),
    firstConsumedOn: row.first_consumed_on,
    lastConsumedOn: row.last_consumed_on,
  };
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

function addFilter(
  filters: LibraryFilters | undefined,
  conditions: string[],
  params: Array<string | number | null>,
) {
  if (!filters) return;

  if (filters.query?.trim()) {
    conditions.push("LOWER(title) LIKE LOWER(?)");
    params.push(`%${filters.query.trim()}%`);
  }
  if (filters.types?.length) {
    conditions.push(`t.type IN (${filters.types.map(() => "?").join(", ")})`);
    params.push(...filters.types);
  }
  if (filters.statuses?.length) {
    conditions.push(
      `li.status IN (${filters.statuses.map(() => "?").join(", ")})`,
    );
    params.push(...filters.statuses);
  }
  if (filters.minRating !== undefined) {
    conditions.push("li.rating >= ?");
    params.push(filters.minRating);
  }
  if (filters.maxRating !== undefined) {
    conditions.push("li.rating <= ?");
    params.push(filters.maxRating);
  }
  if (filters.consumed === "consumed") {
    conditions.push(
      "EXISTS (SELECT 1 FROM consumption_events c2 WHERE c2.library_item_id = li.id)",
    );
  } else if (filters.consumed === "never") {
    conditions.push(
      "NOT EXISTS (SELECT 1 FROM consumption_events c2 WHERE c2.library_item_id = li.id)",
    );
  }
  for (const tag of filters.tags ?? []) {
    conditions.push(
      `EXISTS (
        SELECT 1 FROM library_item_tags fit
        JOIN tags ft ON ft.id = fit.tag_id
        WHERE fit.library_item_id = li.id AND ft.normalized_name = ?
      )`,
    );
    params.push(tag.trim().toLocaleLowerCase());
  }
}

function buildLibraryQuery(query: LibraryQuery = {}) {
  const conditions = ["li.profile_id = ?"];
  const params: Array<string | number | null> = [LOCAL_PROFILE_ID];
  addFilter(query.filters, conditions, params);
  const where = conditions.join(" AND ");
  const order = SORT_COLUMNS[query.sort ?? "added_at"];
  const direction = query.descending === false ? "ASC" : "DESC";
  const sql = `
    SELECT
      li.id,
      t.title,
      t.type,
      li.status,
      li.progress_value,
      li.progress_total,
      li.progress_unit,
      li.rating,
      li.added_at,
      li.updated_at,
      COALESCE(pln.notes_private, '') AS notes_private,
      COALESCE(GROUP_CONCAT(DISTINCT tg.name), '') AS tags,
      COUNT(DISTINCT ce.id) AS consumption_count,
      MIN(ce.consumed_on) AS first_consumed_on,
      MAX(ce.consumed_on) AS last_consumed_on
    FROM library_items li
    JOIN titles t ON t.id = li.title_id
    LEFT JOIN private_library_notes pln ON pln.library_item_id = li.id
    LEFT JOIN library_item_tags lit ON lit.library_item_id = li.id
    LEFT JOIN tags tg ON tg.id = lit.tag_id
    LEFT JOIN consumption_events ce ON ce.library_item_id = li.id
    WHERE ${where}
    GROUP BY li.id, t.title, t.type, pln.notes_private
    ORDER BY ${order} ${direction}, li.id ASC
  `;
  return { sql, params };
}

export async function listLibraryItems(
  db: SQLiteDatabase,
  query: LibraryQuery = {},
): Promise<PagedResult<LibraryItem>> {
  const { sql, params } = buildLibraryQuery(query);
  const rows = await db.getAllAsync<LibraryRow>(sql, params);
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  const start = (page - 1) * pageSize;
  const items = rows.slice(start, start + pageSize).map(toLibraryItem);
  return {
    items,
    page,
    pageSize,
    hasMore: start + pageSize < rows.length,
    total: rows.length,
  };
}

export async function getLibraryItem(db: SQLiteDatabase, itemId: string) {
  const result = await listLibraryItems(db, {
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
  if (!validation.valid)
    throw new Error(Object.values(validation.errors).join(" "));

  const itemId = id();
  const titleId = id();
  const timestamp = now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "INSERT INTO titles (id, owner_id, title, type, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
      [
        titleId,
        LOCAL_PROFILE_ID,
        input.title.trim(),
        input.type,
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
  if (!existing) throw new Error("El elemento no existe.");

  const timestamp = now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "UPDATE titles SET title = ?, type = ?, updated_at = ? WHERE id = ?",
      [input.title.trim(), input.type, timestamp, existing.title_id],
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
  await db.runAsync(
    "DELETE FROM library_items WHERE id = ? AND profile_id = ?",
    [itemId, LOCAL_PROFILE_ID],
  );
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
  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize).map(toConsumptionEvent),
    page,
    pageSize,
    hasMore: start + pageSize < rows.length,
    total: rows.length,
  };
}

export async function createConsumption(
  db: SQLiteDatabase,
  input: CreateConsumptionInput,
) {
  const validation = validateConsumption(input);
  if (!validation.valid)
    throw new Error(Object.values(validation.errors).join(" "));
  const eventId = id();
  const timestamp = now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO consumption_events (id, library_item_id, consumed_on, comment, rating, created_at, updated_at)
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
      "INSERT INTO private_consumption_context (consumption_event_id, context_private) VALUES (?, ?)",
      [eventId, input.contextPrivate?.trim() ?? ""],
    );
  });
  const event = (await listConsumptionEvents(db, input.libraryItemId)).find(
    (item) => item.id === eventId,
  );
  if (!event) throw new Error("No se pudo guardar el consumo.");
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
  await db.withTransactionAsync(async () => {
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
  if (!row) throw new Error("No se encontró el perfil local.");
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
