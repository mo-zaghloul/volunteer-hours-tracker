/** One field error from the server (400 VALIDATION_ERROR). */
export interface FieldIssue {
  field: string;
  message: string;
}

/** Any non-2xx answer, with the server's message so pages can show it as is. */
export class ApiError extends Error {
  readonly status: number;
  readonly issues: FieldIssue[];

  constructor(status: number, message: string, issues: FieldIssue[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.issues = issues;
  }

  /** The server's message for one form field, if it sent one. */
  fieldError(field: string): string | undefined {
    return this.issues.find((issue) => issue.field === field)?.message;
  }
}

export interface ApiOptions {
  getToken: () => string | null;
  /** Called when a signed-in request gets 401: the session is no longer valid. */
  onUnauthorized?: () => void;
  fetchImpl?: typeof fetch;
}

interface ErrorBody {
  message?: unknown;
  issues?: unknown;
}

function issuesOf(body: ErrorBody | undefined): FieldIssue[] {
  return Array.isArray(body?.issues) ? (body.issues as FieldIssue[]) : [];
}

function messageOf(body: ErrorBody | undefined, status: number): string {
  if (typeof body?.message === 'string' && body.message) return body.message;
  const first = issuesOf(body)[0];
  if (first) return first.message;
  if (status === 403) return 'You are not allowed to do this';
  if (status === 404) return 'Not found';
  return 'Something went wrong, please try again';
}

/** Thin client for /api: adds the token, sends JSON, turns errors into ApiError. */
export function createApi(options: ApiOptions) {
  const doFetch = options.fetchImpl ?? globalThis.fetch.bind(globalThis);

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const token = options.getToken();
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    let response: Response;
    try {
      response = await doFetch(`/api${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(0, 'Cannot reach the server');
    }

    const data: unknown =
      response.status === 204 ? undefined : await response.json().catch(() => undefined);
    if (!response.ok) {
      // A wrong password also answers 401, but without a token: that is not an expired session.
      if (response.status === 401 && token) options.onUnauthorized?.();
      throw new ApiError(
        response.status,
        messageOf(data as ErrorBody, response.status),
        issuesOf(data as ErrorBody),
      );
    }
    return data as T;
  }

  return {
    get: <T>(path: string) => request<T>('GET', path),
    post: <T>(path: string, body: unknown = {}) => request<T>('POST', path, body),
    put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  };
}

export type Api = ReturnType<typeof createApi>;
