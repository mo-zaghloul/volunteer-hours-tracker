export type ApplicationStatus = 'APPLIED' | 'ACCEPTED' | 'REJECTED';

/** Same shape as ApplicationDto in src/shared/applications.ts (what the API returns). */
export interface Application {
  id: number;
  studentId: number;
  studentName: string;
  opportunityId: number;
  opportunityTitle: string;
  ngoName: string;
  opportunityDate: string;
  status: ApplicationStatus;
}

/** The token is read from localStorage key "token": change it if the auth screens store it elsewhere. */
async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = localStorage.getItem('token');
  const response = await fetch(path, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message ?? 'Something went wrong. Please try again.');
  return data as T;
}

export const applicationsApi = {
  /** VHT-10 */
  apply: (opportunityId: number) =>
    request<Application>('POST', `/api/opportunities/${opportunityId}/applications`),
};

export type ApplicationsApi = typeof applicationsApi;
