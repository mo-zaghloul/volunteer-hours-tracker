import { describe, expect, it } from 'vitest';
import { splitIntoPages } from '@vht/shared';

const rows = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

describe('splitIntoPages (CERT-2)', () => {
  it('keeps 10 or fewer activities on one page', () => {
    expect(splitIntoPages(rows(10))).toEqual([rows(10)]);
  });

  it('continues on a second page after 10 activities, never splitting a row', () => {
    const pages = splitIntoPages(rows(13));
    expect(pages.map((p) => p.length)).toEqual([10, 3]);
    expect(pages.flat()).toEqual(rows(13));
  });

  it('still prints one (empty) page when there are no activities', () => {
    expect(splitIntoPages([])).toEqual([[]]);
  });
});
