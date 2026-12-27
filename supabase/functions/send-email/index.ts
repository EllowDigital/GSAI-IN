import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { deliver, mailKey, site } from '../_shared/mailer.ts';
import { recipients } from '../_shared/academyRules.ts';
import {
  accessLetter,
  enrollmentFields,
  sendEnrollment,
  stageLetter,
  type AccessNotice,
} from '../_shared/letters.ts';
import { RequestAuthError, requireAdminUser } from '../_shared/adminAuth.ts';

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

const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;

const requestBuckets = new Map<string, number[]>();

interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return true;

  const normalizedOrigin = normalizeOrigin(origin);
  if (!normalizedOrigin) return false;

  // Fail open if no allowlist is configured so production does not break.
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

function getCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };

  if (isOriginAllowed(origin)) {
    headers['Access-Control-Allow-Origin'] = origin ?? '*';
  }

  return headers;
}

function jsonResponse(status: number, payload: unknown, origin: string | null) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...getCorsHeaders(origin),
      'Content-Type': 'application/json',
    },
  });
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  origin: string | null,
  details?: unknown
) {
  const payload: ApiErrorResponse = {
    success: false,
    error: { code, message, ...(details !== undefined ? { details } : {}) },
  };
  return jsonResponse(status, payload, origin);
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
      return errorResponse(
        403,
        'forbidden_origin',
        'Origin is not allowed',
        origin
      );
    }
    return new Response('ok', { headers: getCorsHeaders(origin) });
  }

  if (req.method !== 'POST') {
    return errorResponse(
      405,
      'method_not_allowed',
      'Only POST is allowed',
      origin
    );
  }

  let userId = '';
  try {
    userId = await requireAdminUser(req);
  } catch (error) {
    if (error instanceof RequestAuthError) {
      const code = error.status === 403 ? 'forbidden' : 'unauthorized';
      return errorResponse(error.status, code, error.message, origin);
    }
    return errorResponse(
      500,
      'internal_error',
      'Auth verification failed',
      origin
    );
  }

  if (!isOriginAllowed(origin)) {
    return errorResponse(
      403,
      'forbidden_origin',
      'Origin is not allowed',
      origin
    );
  }

  if (!enforceRateLimit(userId)) {
    return errorResponse(
      429,
      'rate_limited',
      'Too many email requests. Please retry later.',
      origin
    );
  }

  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
  if (!RESEND_API_KEY) {
    return errorResponse(
      500,
      'server_misconfigured',
      'RESEND_API_KEY not configured',
      origin
    );
  }

  try {
    const body = await req.json();
    const db = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    if (body.kind === 'cms') {
      if (!!body.userId === !!body.roleId)
        return errorResponse(
          400,
          'invalid_target',
          'Choose a student or role.',
          origin
        );
      const { data, error } = await db.rpc('cms_notice_recipients', {
        p_user: body.userId || null,
        p_role: body.roleId || null,
      });
      if (error) throw error;
      let sent = 0,
        failed = 0,
        missing = 0;
      for (const member of (data ?? []) as AccessNotice[]) {
        if (!member.grants.some((g) => g.endsWith('.read'))) continue;
        const addresses = recipients(member.student_email, member.parent_email);
        if (!addresses.length) {
          missing++;
          continue;
        }
        const letter = accessLetter(member);
        const key = await mailKey(
          JSON.stringify([
            member.user_id,
            typeof body.changeId === 'string' ? body.changeId.slice(0, 36) : '',
            member.role_names,
            member.grants,
            addresses,
          ])
        );
        const result = await deliver(
          'onboarding',
          [addresses[0]],
          letter,
          'cms/' + key
        );
        if (result.ok) sent++;
        else failed++;
      }
      return jsonResponse(200, { sent, failed, missing }, origin);
    }
    if (
      body.kind === 'enrollment' &&
      ['contacted', 'rejected'].includes(body.action)
    ) {
      const { data, error } = await db
        .from('enrollment_requests')
        .select(enrollmentFields)
        .eq('id', body.id)
        .eq('status', body.action)
        .single();
      if (error || !data)
        return errorResponse(409, 'stale', 'Refresh the enrollment.', origin);
      const delivery = await sendEnrollment(
        db,
        data,
        body.action,
        stageLetter(data, body.action),
        userId
      );
      return jsonResponse(200, { delivery }, origin);
    }
    if (body.kind === 'fee') {
      const address = recipients(body.to);
      const message =
        typeof body.message === 'string' ? body.message.trim() : '';
      if (
        !address.length ||
        typeof body.period !== 'string' ||
        !body.period.trim() ||
        body.period.length > 35 ||
        typeof body.studentName !== 'string' ||
        !body.studentName.trim() ||
        body.studentName.length > 120 ||
        !message ||
        message.length > 3000 ||
        !Number.isFinite(body.amount) ||
        body.amount < 0
      )
        return errorResponse(
          400,
          'invalid_fee',
          'Check the email, balance and message.',
          origin
        );
      const letter = {
        subject: 'Training fee reminder · ' + String(body.period).slice(0, 35),
        intro: message,
        rows: [
          ['Student', String(body.studentName)],
          ['Outstanding balance', '₹' + body.amount.toLocaleString('en-IN')],
          ['Fee period', String(body.period)],
        ] as [string, string][],
        action: ['View fee details', site + '/student/dashboard?tab=fees'] as [
          string,
          string,
        ],
      };
      const key = await mailKey(JSON.stringify([address, letter]));
      const result = await deliver('automated', address, letter, 'fee/' + key);
      return jsonResponse(
        result.ok ? 200 : 502,
        { success: result.ok },
        origin
      );
    }
    return errorResponse(
      400,
      'invalid_payload',
      'Unknown email action. Refresh your application.',
      origin
    );
  } catch {
    return errorResponse(
      500,
      'unavailable',
      'Delivery could not be confirmed.',
      origin
    );
  }
});
