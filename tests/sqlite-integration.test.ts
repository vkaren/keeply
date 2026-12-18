/// <reference types="node" />
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { DatabaseSync } from "node:sqlite";
import type { SQLiteDatabase } from "expo-sqlite";
import { initializeDatabase } from "../src/data/schema";
import {
  createLibraryItem,
  createConsumption,
  updateConsumption,
  deleteConsumption,
  getLibraryItem,
  deleteLibraryItem,
} from "../src/data/repository";
import { listLibraryItems } from "../src/data/library-query";
import { importGuestLibrary } from "../src/data/import-guest";
import { openDatabaseAsync } from "expo-sqlite";
import { validateConsumption } from "../src/data/validation";
import { elapsedFrom } from "../src/data/dates";

jest.mock("expo-sqlite", () => ({ openDatabaseAsync: jest.fn() }));

function database() {
  const native = new DatabaseSync(":memory:");
  const db = {
    execAsync: async (sql: string) => {
      native.exec(sql);
    },
    runAsync: async (
      sql: string,
      params: Array<string | number | null> = [],
    ) => {
      return native.prepare(sql).run(...params);
    },
    getAllAsync: async (
      sql: string,
      params: Array<string | number | null> = [],
    ) => {
      return native.prepare(sql).all(...params);
    },
    getFirstAsync: async (
      sql: string,
      params: Array<string | number | null> = [],
    ) => {
      return native.prepare(sql).get(...params) ?? null;
    },
    withTransactionAsync: async (work: () => Promise<void>) => {
      native.exec("BEGIN");
      try {
        await work();
        native.exec("COMMIT");
      } catch (error) {
        native.exec("ROLLBACK");
        throw error;
      }
    },
    closeAsync: async () => {},
  } as unknown as SQLiteDatabase;
  return {
    db,
    close: () => {
      native.close();
    },
  };
}

let current: ReturnType<typeof database>;
beforeEach(async () => {
  current = database();
  await initializeDatabase(current.db);
});
afterEach(() => {
  current.close();
});

describe("SQLite persistence", () => {
  it("combines filters, sorts, paginates and retains titles without history", async () => {
    const db = current.db;
    await createLibraryItem(db, {
      title: "Alpha",
      type: "book",
      status: "completed",
      tags: ["Fantasy", "Favorite"],
      rating: 4,
      initialConsumptionCount: 2,
    });
    await createLibraryItem(db, {
      title: "Beta",
      type: "game",
      status: "planned",
      initialConsumptionCount: 0,
    });
    expect(
      (
        await listLibraryItems(db, {
          filters: {
            query: "alp",
            types: ["book"],
            statuses: ["completed"],
            tags: ["fantasy", "favorite"],
            minRating: 3,
            maxRating: 5,
            consumed: "consumed",
          },
        })
      ).items[0].consumptionCount,
    ).toBe(2);
    expect(
      (await listLibraryItems(db, { filters: { consumed: "never" } })).items[0],
    ).toMatchObject({
      title: "Beta",
      consumptionCount: 0,
      firstConsumedOn: null,
    });
    for (const sort of [
      "title",
      "added_at",
      "activity",
      "rating",
      "consumption_count",
    ] as const) {
      const first = await listLibraryItems(db, { sort, pageSize: 1 });
      const second = await listLibraryItems(db, { sort, pageSize: 1, page: 2 });
      expect(first.total).toBe(2);
      expect(first.hasMore).toBe(true);
      expect(first.items[0].id).not.toBe(second.items[0].id);
    }
  });

  it("recalculates dates and counts after out-of-order edits and deletion", async () => {
    const db = current.db;
    const item = (await createLibraryItem(db, {
      title: "Book",
      type: "book",
      status: "completed",
    }))!;
    const a = await createConsumption(db, {
      libraryItemId: item.id,
      consumedOn: "2027-01-01",
    });
    const b = await createConsumption(db, {
      libraryItemId: item.id,
      consumedOn: "2026-12-31",
    });
    await createConsumption(db, {
      libraryItemId: item.id,
      consumedOn: "2026-12-31",
    });
    expect(await getLibraryItem(db, item.id)).toMatchObject({
      consumptionCount: 3,
      firstConsumedOn: "2026-12-31",
      lastConsumedOn: "2027-01-01",
    });
    await updateConsumption(db, a.id, {
      consumedOn: "2024-02-29",
      contextPrivate: "Private",
    });
    await deleteConsumption(db, b.id);
    expect(await getLibraryItem(db, item.id)).toMatchObject({
      consumptionCount: 2,
      firstConsumedOn: "2024-02-29",
      lastConsumedOn: "2026-12-31",
    });
    await deleteLibraryItem(db, item.id);
    expect(await db.getAllAsync("SELECT * FROM consumption_events")).toEqual(
      [],
    );
    expect(
      await db.getAllAsync("SELECT * FROM private_consumption_context"),
    ).toEqual([]);
  });

  it("persists one consumption for concurrent and repeated submission IDs", async () => {
    const db = current.db;
    const item = (await createLibraryItem(db, {
      title: "Book",
      type: "book",
      status: "completed",
    }))!;
    const input = {
      libraryItemId: item.id,
      consumedOn: "2026-12-31",
      operationId: "request-1",
    };
    await Promise.all([
      createConsumption(db, input),
      createConsumption(db, input),
    ]);
    await createConsumption(db, input);
    expect((await getLibraryItem(db, item.id))!.consumptionCount).toBe(1);
    await createConsumption(db, { ...input, operationId: "request-2" });
    expect((await getLibraryItem(db, item.id))!.consumptionCount).toBe(2);
  });

  it("imports a guest library once with dates, covers, tags and private context", async () => {
    const source = database();
    try {
      await initializeDatabase(source.db);
      const item = (await createLibraryItem(source.db, {
        title: "Guest book",
        type: "book",
        status: "completed",
        coverUrl: "https://example.com/cover.jpg",
        tags: ["Favorite"],
        notesPrivate: "Private notes",
      }))!;
      await createConsumption(source.db, {
        libraryItemId: item.id,
        consumedOn: "2024-02-29",
        contextPrivate: "Private context",
      });
      jest.mocked(openDatabaseAsync).mockResolvedValue(source.db);
      expect(await importGuestLibrary(current.db)).toBe(1);
      expect(await importGuestLibrary(current.db)).toBe(0);
      expect(await getLibraryItem(current.db, item.id)).toMatchObject({
        consumptionCount: 1,
        tags: ["Favorite"],
        notesPrivate: "Private notes",
        firstConsumedOn: "2024-02-29",
      });
      expect((await listLibraryItems(source.db)).total).toBe(1);
    } finally {
      source.close();
    }
  });
});

it("rejects impossible dates and preserves leap days", () => {
  for (const consumedOn of [
    "2026-02-29",
    "2026-04-31",
    "2026-13-01",
    "2026-00-10",
  ]) {
    expect(validateConsumption({ libraryItemId: "x", consumedOn }).valid).toBe(
      false,
    );
  }
  expect(
    validateConsumption({ libraryItemId: "x", consumedOn: "2024-02-29" }).valid,
  ).toBe(true);
  expect(elapsedFrom("2026-03-08", new Date(2026, 2, 9), "es")).toBe("ayer");
});
