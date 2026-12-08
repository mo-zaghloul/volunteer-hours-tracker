import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApi } from '../../../src/frontend/src/lib/api';

const json = (status: number, body: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

function setup(response: Response | Error, token: string | null = 'abc') {
  const fetchImpl = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  const onUnauthorized = vi.fn();
  const api = createApi({ getToken: () => token, onUnauthorized, fetchImpl });
  return { api, fetchImpl, onUnauthorized };
}

describe('createApi (VHT-51)', () => {
  it('sends the token and JSON body to /api and returns the data', async () => {
    const { api, fetchImpl } = setup(json(201, { id: 7 }));

    await expect(api.post('/opportunities', { title: 'Beach' })).resolves.toEqual({ id: 7 });

    expect(fetchImpl).toHaveBeenCalledWith('/api/opportunities', {
      method: 'POST',
      headers: { Authorization: 'Bearer abc', 'Content-Type': 'application/json' },
      body: '{"title":"Beach"}',
    });
  });

  it('sends no Authorization header when signed out', async () => {
    const { api, fetchImpl } = setup(json(200, []), null);
    await api.get('/certificates/X');
    expect(fetchImpl).toHaveBeenCalledWith('/api/certificates/X', {
      method: 'GET',
      headers: {},
      body: undefined,
    });
  });

  it('turns an error answer into ApiError with the server message', async () => {
    const { api } = setup(json(404, { error: 'NOT_FOUND', message: 'Certificate not found' }));
    const error = await api.get('/certificates/X').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, message: 'Certificate not found' });
  });

  it('keeps field errors so a form can show them next to the field', async () => {
    const issues = [{ field: 'places', message: 'Places must be at least 1' }];
    const { api } = setup(json(400, { error: 'VALIDATION_ERROR', issues }));
    const error = (await api.post('/opportunities').catch((e: unknown) => e)) as ApiError;
    expect(error.message).toBe('Places must be at least 1');
    expect(error.fieldError('places')).toBe('Places must be at least 1');
    expect(error.fieldError('title')).toBeUndefined();
  });

  it('signs out when a signed-in request gets 401', async () => {
    const { api, onUnauthorized } = setup(json(401, { message: 'Token expired' }));
    await expect(api.get('/me/profile')).rejects.toThrow('Token expired');
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('does not sign out on a wrong password (401 without a token)', async () => {
    const { api, onUnauthorized } = setup(
      json(401, { message: 'Invalid email or password' }),
      null,
    );
    await expect(api.post('/auth/login', {})).rejects.toThrow('Invalid email or password');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('reports a network failure in plain words', async () => {
    const { api } = setup(new TypeError('Failed to fetch'));
    await expect(api.get('/me')).rejects.toMatchObject({
      status: 0,
      message: 'Cannot reach the server',
    });
  });
});
