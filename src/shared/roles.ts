export const ROLES = ['STUDENT', 'NGO', 'COORDINATOR'] as const;
export type Role = (typeof ROLES)[number];

export const MAX_HOURS_PER_DAY = 8;
