import type { PropsWithChildren } from "react";
import { SQLiteProvider } from "expo-sqlite";

import { initializeDatabase } from "./schema";

export function KeeplyDatabaseProvider({ children }: PropsWithChildren) {
  return (
    <SQLiteProvider databaseName="keeply.db" onInit={initializeDatabase}>
      {children}
    </SQLiteProvider>
  );
}
