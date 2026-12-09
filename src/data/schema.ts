import type { SQLiteDatabase } from "expo-sqlite";

export const LOCAL_PROFILE_ID = "local-guest-profile";

export async function initializeDatabase(db: SQLiteDatabase) {
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  const version = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );

  if (!version) {
    throw new Error("Could not read the database schema version.");
  }

  if (version.user_version > 3) {
    throw new Error(
      "The database schema is newer than this version of Keeply.",
    );
  }

  if (version.user_version === 0) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY NOT NULL,
        display_name TEXT NOT NULL,
        is_public INTEGER NOT NULL DEFAULT 0,
        share_slug TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS titles (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL,
        title TEXT NOT NULL,
        type TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (owner_id) REFERENCES profiles(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS library_items (
        id TEXT PRIMARY KEY NOT NULL,
        profile_id TEXT NOT NULL,
        title_id TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL,
        progress_value REAL,
        progress_total REAL,
        progress_unit TEXT,
        rating INTEGER,
        added_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
        FOREIGN KEY (title_id) REFERENCES titles(id) ON DELETE CASCADE,
        CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5)),
        CHECK (progress_value IS NULL OR progress_value >= 0),
        CHECK (progress_total IS NULL OR progress_total > 0)
      );

      CREATE TABLE IF NOT EXISTS private_library_notes (
        library_item_id TEXT PRIMARY KEY NOT NULL,
        notes_private TEXT NOT NULL DEFAULT '',
        FOREIGN KEY (library_item_id) REFERENCES library_items(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS tags (
        id TEXT PRIMARY KEY NOT NULL,
        profile_id TEXT NOT NULL,
        name TEXT NOT NULL,
        normalized_name TEXT NOT NULL,
        UNIQUE(profile_id, normalized_name),
        FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS library_item_tags (
        library_item_id TEXT NOT NULL,
        tag_id TEXT NOT NULL,
        PRIMARY KEY (library_item_id, tag_id),
        FOREIGN KEY (library_item_id) REFERENCES library_items(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS consumption_events (
        id TEXT PRIMARY KEY NOT NULL,
        library_item_id TEXT NOT NULL,
        consumed_on TEXT NOT NULL,
        comment TEXT NOT NULL DEFAULT '',
        rating INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (library_item_id) REFERENCES library_items(id) ON DELETE CASCADE,
        CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5))
      );

      CREATE TABLE IF NOT EXISTS private_consumption_context (
        consumption_event_id TEXT PRIMARY KEY NOT NULL,
        context_private TEXT NOT NULL DEFAULT '',
        FOREIGN KEY (consumption_event_id) REFERENCES consumption_events(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_library_profile ON library_items(profile_id);
      CREATE INDEX IF NOT EXISTS idx_consumption_item_date
        ON consumption_events(library_item_id, consumed_on DESC);
      CREATE INDEX IF NOT EXISTS idx_consumption_date
        ON consumption_events(consumed_on DESC);
      CREATE INDEX IF NOT EXISTS idx_tags_profile ON tags(profile_id);

      INSERT OR IGNORE INTO profiles
        (id, display_name, is_public, share_slug, created_at, updated_at)
      VALUES
        ('${LOCAL_PROFILE_ID}', 'Keeply guest', 0, 'guest', datetime('now'), datetime('now'));

      PRAGMA user_version = 1;
    `);
    });
  }

  if (version.user_version < 2) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        ALTER TABLE titles ADD COLUMN cover_url TEXT;
        ALTER TABLE titles ADD COLUMN source_provider TEXT;
        ALTER TABLE titles ADD COLUMN source_id TEXT;
        ALTER TABLE titles ADD COLUMN source_url TEXT;
      `);
      await db.execAsync(
        "CREATE UNIQUE INDEX IF NOT EXISTS idx_titles_source ON titles(source_provider, source_id) WHERE source_provider IS NOT NULL AND source_id IS NOT NULL;",
      );
      await db.execAsync("PRAGMA user_version = 2;");
    });
  } else {
    await db.execAsync(
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_titles_source ON titles(source_provider, source_id) WHERE source_provider IS NOT NULL AND source_id IS NOT NULL;",
    );
  }

  if (version.user_version < 3) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS sync_mutations (
          id TEXT PRIMARY KEY NOT NULL,
          operation TEXT NOT NULL,
          payload TEXT NOT NULL,
          attempts INTEGER NOT NULL DEFAULT 0,
          last_error TEXT,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_sync_mutations_created
          ON sync_mutations(created_at ASC);
        PRAGMA user_version = 3;
      `);
    });
  }
}
