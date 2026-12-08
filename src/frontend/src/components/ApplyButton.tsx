import { useState } from 'react';
import { applicationsApi, type ApplicationsApi } from '../api/applications';

interface Props {
  opportunityId: number;
  /** Opportunity "isFull" from the list (VHT-8). */
  isFull?: boolean;
  api?: Pick<ApplicationsApi, 'apply'>;
}

/** VHT-10. Drop it into each row of the opportunities list, for students only. */
export default function ApplyButton({
  opportunityId,
  isFull = false,
  api = applicationsApi,
}: Props) {
  const [message, setMessage] = useState('');
  const [applied, setApplied] = useState(false);
  const [busy, setBusy] = useState(false);

  async function apply() {
    setBusy(true);
    setMessage('');
    try {
      await api.apply(opportunityId);
      setApplied(true);
      setMessage('Application sent');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <span>
      <button type="button" onClick={apply} disabled={busy || applied || isFull}>
        {isFull ? 'Full' : applied ? 'Applied' : 'Apply'}
      </button>
      {message && <span role="status"> {message}</span>}
    </span>
  );
}
