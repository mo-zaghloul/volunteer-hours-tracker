import { ConflictError } from '../errors';
import type { ApplicationDecision } from '@vht/shared';

/**
 * MVP 2 business rules (VHT-25, VHT-27, VHT-28): pure functions, no database, no HTTP.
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

/** VHT-25. Checks run in a fixed order, so the same input always gives the same error. */
export function assertCanApply(check: ApplyCheck): void {
  if (check.alreadyApplied) throw new ConflictError('You already applied');
  if (check.acceptedCount >= check.places) throw new ConflictError('No places left');
}

export interface DecisionCheck {
  /** APPLIED | ACCEPTED | REJECTED */
  status: string;
  decision: ApplicationDecision;
  acceptedCount: number;
  places: number;
}

/** VHT-27, VHT-28. Only a pending application can be decided; only accepting needs a free place. */
export function assertCanDecide(check: DecisionCheck): void {
  if (check.status !== 'APPLIED') throw new ConflictError('This application was already decided');
  if (check.decision === 'ACCEPTED' && check.acceptedCount >= check.places) {
    throw new ConflictError('No places left');
  }
}
