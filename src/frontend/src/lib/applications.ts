import type { ApplicationStatus } from '@vht/shared';

/** The words a person sees for an application status. */
export function statusLabel(status: ApplicationStatus): string {
  if (status === 'APPLIED') return 'Pending';
  if (status === 'ACCEPTED') return 'Accepted';
  return 'Rejected';
}

/** VHT-27, VHT-28: only a pending application can still be accepted or rejected. */
export function canDecide(status: ApplicationStatus): boolean {
  return status === 'APPLIED';
}
