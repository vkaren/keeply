import AsyncStorage from "@react-native-async-storage/async-storage";
import { scopedStorageKey } from "../lib/scoped-storage";

const ITEM_DRAFT_KEY = "keeply:draft:item";
const CONSUMPTION_DRAFT_PREFIX = "keeply:draft:consumption:";

export async function saveItemDraft<T>(draft: T) {
  await AsyncStorage.setItem(
    await scopedStorageKey(ITEM_DRAFT_KEY),
    JSON.stringify(draft),
  );
}

export async function getItemDraft<T>() {
  const raw = await AsyncStorage.getItem(
    await scopedStorageKey(ITEM_DRAFT_KEY),
  );
  return raw ? (JSON.parse(raw) as T) : null;
}

export async function clearItemDraft() {
  await AsyncStorage.removeItem(await scopedStorageKey(ITEM_DRAFT_KEY));
}

export async function saveConsumptionDraft<T>(itemId: string, draft: T) {
  await AsyncStorage.setItem(
    await scopedStorageKey(`${CONSUMPTION_DRAFT_PREFIX}${itemId}`),
    JSON.stringify(draft),
  );
}

export async function getConsumptionDraft<T>(itemId: string) {
  const raw = await AsyncStorage.getItem(
    await scopedStorageKey(`${CONSUMPTION_DRAFT_PREFIX}${itemId}`),
  );
  return raw ? (JSON.parse(raw) as T) : null;
}

export async function clearConsumptionDraft(itemId: string) {
  await AsyncStorage.removeItem(
    await scopedStorageKey(`${CONSUMPTION_DRAFT_PREFIX}${itemId}`),
  );
}
