export interface Ranked<T> {
  rank: number;
  item: T;
}

/**
 * LEAD-1: highest hours first; equal hours share a rank and the next rank skips (1, 2, 2, 4).
 * Students with 0 verified hours are left out. Ties are listed by name so the order is stable.
 */
export function rankByHours<T extends { hours: number; name: string }>(
  items: readonly T[],
): Ranked<T>[] {
  const sorted = items
    .filter((item) => item.hours > 0)
    .sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));
  return sorted.map((item) => ({
    rank: sorted.findIndex((other) => other.hours === item.hours) + 1,
    item,
  }));
}
