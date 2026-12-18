import type { SQLiteDatabase } from "expo-sqlite";

import { LOCAL_PROFILE_ID } from "./schema";
import type {
  LibraryFilters,
  LibraryItem,
  LibraryQuery,
  LibrarySort,
  MediaType,
  PagedResult,
} from "./types";

export type LibraryRow = {
  id: string;
  title: string;
  type: MediaType;
  cover_url: string | null;
  source_provider: string | null;
  source_id: string | null;
  source_url: string | null;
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

const SORT_COLUMNS: Record<LibrarySort, string> = {
  title: "title COLLATE NOCASE",
  added_at: "li.added_at",
  activity: "last_consumed_on",
  rating: "li.rating",
  consumption_count: "consumption_count",
};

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
    coverUrl: row.cover_url,
    source:
      row.source_provider && row.source_id && row.source_url
        ? {
            provider: row.source_provider,
            externalId: row.source_id,
            sourceUrl: row.source_url,
          }
        : null,
  };
}

function addFilter(
  filters: LibraryFilters | undefined,
  conditions: string[],
  params: Array<string | number | null>,
) {
  if (!filters) {
    return;
  }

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

export function buildLibraryQuery(query: LibraryQuery = {}) {
  const conditions = ["li.profile_id = ?"];
  const params: Array<string | number | null> = [LOCAL_PROFILE_ID];
  if (query.itemId) {
    conditions.push("li.id = ?");
    params.push(query.itemId);
  }
  addFilter(query.filters, conditions, params);
  const where = conditions.join(" AND ");
  const order = SORT_COLUMNS[query.sort ?? "added_at"];
  const direction = query.descending === false ? "ASC" : "DESC";
  const sql = `
    SELECT
      li.id,
      t.title,
      t.type,
      t.cover_url,
      t.source_provider,
      t.source_id,
      t.source_url,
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
    GROUP BY li.id, t.title, t.type, t.cover_url, t.source_provider, t.source_id, t.source_url, pln.notes_private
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
