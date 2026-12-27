import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { deliver } from '../_shared/mailer.ts';
import { recipients } from '../_shared/academyRules.ts';
import { submission, enrollmentFields } from '../_shared/letters.ts';
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ADMIN_EMAIL = Deno.env.get('ACADEMY_CONTACT_EMAIL')?.trim() || '';
const ADMIN_CC = Deno.env.get('ADMIN_CC_EMAIL')?.trim() || '';
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;

const requestBuckets = new Map<string, number[]>();

function normalizeOrigin(origin: string): string | null {
  const trimmed = origin.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')
      return null;
    return `${parsed.protocol}//${parsed.host}`.toLowerCase();
  } catch {
    return null;
  }
}

const ALLOWED_ORIGINS = new Set(
  (Deno.env.get('ALLOWED_EMAIL_ORIGINS') ?? '')
    .split(',')
    .map((origin) => normalizeOrigin(origin))
    .filter((origin): origin is string => Boolean(origin))
);

function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return ALLOWED_ORIGINS.size === 0;

  const normalizedOrigin = normalizeOrigin(origin);
  if (!normalizedOrigin) return false;

  if (ALLOWED_ORIGINS.size === 0) return true;
  if (ALLOWED_ORIGINS.has(normalizedOrigin)) return true;

  const url = new URL(normalizedOrigin);
  if (url.hostname.startsWith('www.')) {
    const withoutWww = `${url.protocol}//${url.host.replace(/^www\./, '')}`;
    return ALLOWED_ORIGINS.has(withoutWww);
  }

  const withWww = `${url.protocol}//www.${url.host}`;
  return ALLOWED_ORIGINS.has(withWww);
}

function getClientAddress(req: Request): string {
  const xff =
    req.headers.get('x-forwarded-for') ||
    req.headers.get('X-Forwarded-For') ||
    '';
  const firstXff = xff.split(',')[0]?.trim();
  if (firstXff) return firstXff;
  return (
    req.headers.get('x-real-ip') || req.headers.get('X-Real-IP') || 'unknown'
  );
}

function enforceRateLimit(key: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const requests = (requestBuckets.get(key) ?? []).filter(
    (stamp) => stamp >= windowStart
  );

  if (requests.length >= MAX_REQUESTS_PER_WINDOW) {
    requestBuckets.set(key, requests);
    return false;
  }

  requests.push(now);
  requestBuckets.set(key, requests);
  return true;
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin');

  if (req.method === 'OPTIONS') {
    if (!isOriginAllowed(origin)) {
      return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');

  if (!RESEND_API_KEY || !ADMIN_EMAIL) {
    return new Response(JSON.stringify({ error: 'Server misconfigured' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (!isOriginAllowed(origin)) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const requesterKey = getClientAddress(req);
  if (!enforceRateLimit(requesterKey)) {
    return new Response(JSON.stringify({ error: 'Rate limited' }), {
      status: 429,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const { enrollmentId } = await req.json();
    if (
      typeof enrollmentId !== 'string' ||
      !/^[0-9a-f-]{36}$/i.test(enrollmentId)
    )
      return Response.json(
        { error: 'Enrollment reference required.' },
        { status: 400, headers: corsHeaders }
      );
    const db = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    // Never send client-supplied addresses or unverified enrollment details.
    const { data, error } = await db
      .from('enrollment_requests')
      .select(enrollmentFields)
      .eq('id', enrollmentId)
      .eq('status', 'pending')
      .gte('created_at', new Date(Date.now() - 3600000).toISOString())
      .single();
    if (error || !data)
      return Response.json(
        { error: 'Enrollment unavailable.' },
        { status: 400, headers: corsHeaders }
      );
    if (!recipients(ADMIN_EMAIL).length)
      throw new Error('Missing academy contact');
    const result = await deliver(
      'onboarding',
      [ADMIN_EMAIL, ADMIN_CC],
      submission(data),
      'submission/' + data.id
    );
    return Response.json(
      { success: result.ok },
      { status: result.ok ? 200 : 502, headers: corsHeaders }
    );
  } catch {
    return Response.json(
      { error: 'Notification unavailable.' },
      { status: 500, headers: corsHeaders }
    );
  }
});
