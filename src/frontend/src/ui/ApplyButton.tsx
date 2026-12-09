import { useState } from 'react';
import type { ApplicationDto } from '@vht/shared';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';

/**
 * VHT-25: a student applies to one opportunity. Put it in a row of the opportunities list
 * (pass `isFull` from the opportunity so the button reads "Full").
 */
export function ApplyButton({
  opportunityId,
  isFull = false,
}: {
  opportunityId: number;
  isFull?: boolean;
}) {
  const { api } = useAuth();
  const [applied, setApplied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function apply() {
    setBusy(true);
    setMessage(null);
    try {
      await api.post<ApplicationDto>(`/opportunities/${opportunityId}/applications`);
      setApplied(true);
    } catch (e) {
      setMessage(e instanceof ApiError ? e.message : 'Something went wrong'); // "You already applied"
    } finally {
      setBusy(false);
    }
  }

  return (
    <span>
      <button type="button" onClick={apply} disabled={busy || applied || isFull}>
        {isFull ? 'Full' : applied ? 'Applied' : 'Apply'}
      </button>
      {message && <span className="field-error"> {message}</span>}
    </span>
  );
}
