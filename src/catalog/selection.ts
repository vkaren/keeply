import AsyncStorage from "@react-native-async-storage/async-storage";
import { scopedStorageKey } from "../lib/scoped-storage";

import type { CatalogResult } from "./types";

const CATALOG_SELECTION_KEY = "keeply:catalog-selection";

export async function saveCatalogSelection(result: CatalogResult) {
  await AsyncStorage.setItem(
    await scopedStorageKey(CATALOG_SELECTION_KEY),
    JSON.stringify(result),
  );
}

export async function getCatalogSelection() {
  const value = await AsyncStorage.getItem(
    await scopedStorageKey(CATALOG_SELECTION_KEY),
  );
  return value ? (JSON.parse(value) as CatalogResult) : null;
}

export async function clearCatalogSelection() {
  await AsyncStorage.removeItem(await scopedStorageKey(CATALOG_SELECTION_KEY));
}
