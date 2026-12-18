import {
  ITEM_STATUSES,
  MEDIA_TYPES,
  PROGRESS_UNITS,
  type CreateConsumptionInput,
  type CreateLibraryItemInput,
} from "./types";
import { parseDateKey, toDateKey } from "./dates";

export type ValidationResult = {
  valid: boolean;
  errors: Partial<Record<string, string>>;
};

export function validateLibraryItem(
  input: CreateLibraryItemInput,
): ValidationResult {
  const errors: Partial<Record<string, string>> = {};
  const title = input.title.trim();

  if (!title) {
    errors.title = "Title is required.";
  }

  if (!MEDIA_TYPES.includes(input.type)) {
    errors.type = "Category is invalid.";
  }

  if (!ITEM_STATUSES.includes(input.status)) {
    errors.status = "Status is invalid.";
  }

  if (input.rating !== null && input.rating !== undefined) {
    if (
      !Number.isInteger(input.rating) ||
      input.rating < 0 ||
      input.rating > 5
    ) {
      errors.rating = "Rating must be between 0 and 5.";
    }
  }

  if (input.progressValue !== null && input.progressValue !== undefined) {
    if (!Number.isFinite(input.progressValue) || input.progressValue < 0) {
      errors.progressValue = "Progress must be a positive number.";
    }
  }

  if (input.progressTotal !== null && input.progressTotal !== undefined) {
    if (!Number.isFinite(input.progressTotal) || input.progressTotal <= 0) {
      errors.progressTotal = "Total progress must be greater than zero.";
    }
  }

  if (
    input.progressValue !== null &&
    input.progressValue !== undefined &&
    input.progressTotal !== null &&
    input.progressTotal !== undefined &&
    input.progressValue > input.progressTotal
  ) {
    errors.progressValue = "Progress cannot exceed the total.";
  }

  if (input.progressUnit && !PROGRESS_UNITS.includes(input.progressUnit)) {
    errors.progressUnit = "Progress unit is invalid.";
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateConsumption(
  input: CreateConsumptionInput,
): ValidationResult {
  const errors: Partial<Record<string, string>> = {};
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.consumedOn) ||
    toDateKey(parseDateKey(input.consumedOn)) !== input.consumedOn
  ) {
    errors.consumedOn = "Use a valid date in YYYY-MM-DD format.";
  }

  if (input.rating !== null && input.rating !== undefined) {
    if (
      !Number.isInteger(input.rating) ||
      input.rating < 0 ||
      input.rating > 5
    ) {
      errors.rating = "Rating must be between 0 and 5.";
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function normalizeTags(tags: string[] = []) {
  const unique = new Map<string, string>();

  for (const rawTag of tags) {
    const tag = rawTag.trim();
    if (tag && !unique.has(tag.toLocaleLowerCase())) {
      unique.set(tag.toLocaleLowerCase(), tag);
    }
  }

  return Array.from(unique.values()).sort((a, b) => a.localeCompare(b));
}
