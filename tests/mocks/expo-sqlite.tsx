import type { PropsWithChildren } from 'react';
import { createContext, useContext } from 'react';

async function getAllAsync<T>() {
  return [] as T[];
}

async function getFirstAsync<T>() {
  return null as T | null;
}

const database = {
  execAsync: async () => undefined,
  getAllAsync,
  getFirstAsync,
  runAsync: async () => ({ changes: 1, lastInsertRowId: 1 }),
  withTransactionAsync: async (callback: () => Promise<void>) => callback(),
};

const DatabaseContext = createContext(database);

export function SQLiteProvider({ children }: PropsWithChildren) {
  return <DatabaseContext.Provider value={database}>{children}</DatabaseContext.Provider>;
}

export function useSQLiteContext() {
  return useContext(DatabaseContext);
}
