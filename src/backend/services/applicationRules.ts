import { ConflictError } from '../errors';

/**
 * MVP 2 business rules (VHT-10, VHT-11a, VHT-11b): pure functions, no database, no HTTP.
 * The service loads the data, these functions decide. "Full" means accepted volunteers >= places;
 * pending applications do not take a place.
 */

export interface ApplyCheck {
  /** The student already has an application for this opportunity. */
  alreadyApplied: boolean;
  /** Number of ACCEPTED applications of the opportunity. */
  acceptedCount: number;
  places: number;
}

/** VHT-10. Checks run in a fixed order, so the same input always gives the same error. */
export function assertCanApply(check: ApplyCheck): void {
  if (check.alreadyApplied) throw new ConflictError('You already applied');
  if (check.acceptedCount >= check.places) throw new ConflictError('No places left');
}
