import {
  ITEM_STATUSES,
  MEDIA_TYPES,
  PROGRESS_UNITS,
  type CreateConsumptionInput,
  type CreateLibraryItemInput,
} from "./types";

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
    errors.title = "El título es obligatorio.";
  }

  if (!MEDIA_TYPES.includes(input.type)) {
    errors.type = "Categoría no válida.";
  }

  if (!ITEM_STATUSES.includes(input.status)) {
    errors.status = "Estado no válido.";
  }

  if (input.rating !== null && input.rating !== undefined) {
    if (
      !Number.isInteger(input.rating) ||
      input.rating < 0 ||
      input.rating > 5
    ) {
      errors.rating = "La valoración debe estar entre 0 y 5.";
    }
  }

  if (input.progressValue !== null && input.progressValue !== undefined) {
    if (!Number.isFinite(input.progressValue) || input.progressValue < 0) {
      errors.progressValue = "El progreso debe ser un número positivo.";
    }
  }

  if (input.progressTotal !== null && input.progressTotal !== undefined) {
    if (!Number.isFinite(input.progressTotal) || input.progressTotal <= 0) {
      errors.progressTotal = "El total debe ser mayor que cero.";
    }
  }

  if (
    input.progressValue !== null &&
    input.progressValue !== undefined &&
    input.progressTotal !== null &&
    input.progressTotal !== undefined &&
    input.progressValue > input.progressTotal
  ) {
    errors.progressValue = "El progreso no puede superar el total.";
  }

  if (input.progressUnit && !PROGRESS_UNITS.includes(input.progressUnit)) {
    errors.progressUnit = "Unidad de progreso no válida.";
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateConsumption(
  input: CreateConsumptionInput,
): ValidationResult {
  const errors: Partial<Record<string, string>> = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.consumedOn)) {
    errors.consumedOn = "Usa una fecha válida con formato AAAA-MM-DD.";
  }

  if (input.rating !== null && input.rating !== undefined) {
    if (
      !Number.isInteger(input.rating) ||
      input.rating < 0 ||
      input.rating > 5
    ) {
      errors.rating = "La valoración debe estar entre 0 y 5.";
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
