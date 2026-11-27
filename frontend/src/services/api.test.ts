import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('portfolio API client', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetModules();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses the same-origin API and includes the CSRF token on contact submissions', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ data: { token: 'csrf-token' } }))
      .mockResolvedValueOnce(Response.json({ data: { id: 'message-1' } }, { status: 201 }));
    const { initializeCsrf, portfolioApi } = await import('./api');

    await initializeCsrf();
    await portfolioApi.sendMessage({
      name: 'Visitor Name',
      email: 'visitor@example.com',
      subject: 'A question',
      message: 'A sufficiently long message.',
    });

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/auth/csrf', expect.objectContaining({
      credentials: 'include',
    }));
    const [url, options] = fetchMock.mock.calls[1] as [string, RequestInit];
    const headers = new Headers(options.headers);
    expect(url).toBe('/api/contact');
    expect(options).toMatchObject({ credentials: 'include', method: 'POST' });
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('X-CSRF-Token')).toBe('csrf-token');
  });

  it('surfaces API errors and their HTTP status to callers', async () => {
    fetchMock.mockResolvedValueOnce(Response.json(
      { error: { message: 'Message rejected.' } },
      { status: 400 },
    ));
    const { portfolioApi } = await import('./api');

    await expect(portfolioApi.get()).rejects.toMatchObject({
      message: 'Message rejected.',
      status: 400,
    });
  });

  it('returns a local asset path unchanged and handles an absent path', async () => {
    const { getAssetUrl } = await import('./api');

    expect(getAssetUrl('/Alemneh_Enawgaw_FlowCV_Resume_2026-05-06.pdf'))
      .toBe('/Alemneh_Enawgaw_FlowCV_Resume_2026-05-06.pdf');
    expect(getAssetUrl(null)).toBe('');
  });
});
