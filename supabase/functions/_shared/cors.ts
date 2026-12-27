// One policy for preflight, early returns, streams and failures. Server-to-server
// requests have no Origin and still pass through the handler's authorization.
const allowed = new Set([
  'https://ghataksportsacademy.com',
  'https://www.ghataksportsacademy.com',
]);
for (const key of ['ALLOWED_ORIGINS', 'ALLOWED_EMAIL_ORIGINS', 'SITE_URL']) {
  for (const value of (globalThis.Deno?.env.get(key) ?? '').split(',')) {
    if (!value.trim()) continue;
    try {
      const url = new URL(value.trim());
      if (url.protocol === 'https:' || url.protocol === 'http:')
        allowed.add(url.origin);
    } catch {
      /* Invalid settings never grant access. */
    }
  }
}

function permits(origin: string) {
  try {
    const url = new URL(origin);
    return (
      url.origin === origin &&
      (allowed.has(origin) ||
        (['http:', 'https:'].includes(url.protocol) &&
          ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))
    );
  } catch {
    return false;
  }
}

export function withCors(handle: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    const origin = req.headers.get('origin');
    const headers = new Headers({
      Vary: 'Origin',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers':
        'authorization, apikey, content-type, x-client-info, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version, x-test-key, x-region, x-supabase-api-version',
      'Access-Control-Max-Age': '600',
    });
    if (origin !== null) {
      if (!permits(origin))
        return Response.json(
          { error: 'Origin not allowed' },
          { status: 403, headers }
        );
      headers.set('Access-Control-Allow-Origin', origin);
    }
    if (req.method === 'OPTIONS')
      return new Response(null, { status: 204, headers });
    if (req.method !== 'POST')
      return Response.json({ error: 'Use POST.' }, { status: 405, headers });
    try {
      const response = await handle(req);
      const result = new Headers(response.headers);
      headers.forEach((value, key) =>
        key === 'vary' ? result.append(key, value) : result.set(key, value)
      );
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: result,
      });
    } catch {
      console.error('Edge request failed');
      return Response.json(
        { error: 'Request unavailable. Try again.' },
        { status: 500, headers }
      );
    }
  };
}
