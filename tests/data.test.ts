import { describe, expect, it } from '@jest/globals';

import { elapsedFrom, normalizeTags, validateConsumption, validateLibraryItem } from '../src/data';

describe('Keeply data rules', () => {
  it('normalizes duplicate tags without losing their readable label', () => {
    expect(normalizeTags(['  Fantasía ', 'fantasía', 'Drama'])).toEqual(['Drama', 'Fantasía']);
  });

  it('validates a library item and rejects invalid progress and ratings', () => {
    const result = validateLibraryItem({
      title: 'A story',
      type: 'book',
      status: 'completed',
      progressValue: 12,
      progressTotal: 10,
      rating: 6,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.rating).toBeTruthy();
    expect(result.errors.progressValue).toBeTruthy();
  });

  it('accepts past consumption dates and rejects malformed dates', () => {
    expect(
      validateConsumption({ libraryItemId: 'item-1', consumedOn: '2026-12-04' }).valid,
    ).toBe(true);
    expect(
      validateConsumption({ libraryItemId: 'item-1', consumedOn: '04/12/2026' }).valid,
    ).toBe(false);
  });

  it('formats elapsed time from a calendar date', () => {
    expect(elapsedFrom('2026-12-03', new Date(2026, 11, 4), 'es')).toBe('ayer');
    expect(elapsedFrom('2025-12-04', new Date(2026, 11, 4), 'es')).toBe('hace 1 año');
  });
});
