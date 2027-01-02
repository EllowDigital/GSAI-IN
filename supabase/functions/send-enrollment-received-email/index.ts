import { withCors } from '../_shared/cors.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { deliver } from '../_shared/mailer.ts';
import { recipients } from '../_shared/academyRules.ts';
import { submission, enrollmentFields } from '../_shared/letters.ts';

const ADMIN_EMAIL = Deno.env.get('ACADEMY_CONTACT_EMAIL')?.trim() || '';
const ADMIN_CC = Deno.env.get('ADMIN_CC_EMAIL')?.trim() || '';
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;

const requestBuckets = new Map<string, number[]>();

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

  if (requestBuckets.size >= 2048 && !requestBuckets.has(key))
    requestBuckets.delete(requestBuckets.keys().next().value!);
  if (requests.length >= MAX_REQUESTS_PER_WINDOW) {
    requestBuckets.set(key, requests);
    return false;
  }

  requests.push(now);
  requestBuckets.set(key, requests);
  return true;
}

Deno.serve(
  withCors(async (req) => {
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');

    if (!RESEND_API_KEY || !ADMIN_EMAIL) {
      return new Response(JSON.stringify({ error: 'Server misconfigured' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!req.headers.get('origin'))
      return Response.json(
        { error: 'Browser origin required.' },
        { status: 403 }
      );
    const requesterKey = getClientAddress(req);
    if (!enforceRateLimit(requesterKey)) {
      return new Response(JSON.stringify({ error: 'Rate limited' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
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
          { status: 400 }
        );
      const db = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        { auth: { persistSession: false, autoRefreshToken: false } }
      );
      // Never send client-supplied addresses or unverified enrollment details.
      // Each fresh application can notify the academy exactly once: the
      // claim below is atomic, so a repeated or replayed reference does nothing.
      const { data, error } = await db
        .from('enrollment_requests')
        .update({ staff_notified_at: new Date().toISOString() })
        .eq('id', enrollmentId)
        .eq('status', 'pending')
        .is('staff_notified_at', null)
        .gte('created_at', new Date(Date.now() - 900000).toISOString())
        .select(enrollmentFields)
        .single();
      if (error || !data)
        return Response.json(
          { error: 'Enrollment unavailable.' },
          { status: 400 }
        );
      if (!recipients(ADMIN_EMAIL).length)
        throw new Error('Missing academy contact');
      // Only fixed academy inboxes receive public submissions. A family is
      // notified after an authenticated admin reviews the saved request.
      const result = await deliver(
        'onboarding',
        [ADMIN_EMAIL, ADMIN_CC],
        submission(data),
        'submission/' + data.id
      );
      // Release the claim only when nothing was sent, so the form can retry.
      if (!result.ok)
        await db
          .from('enrollment_requests')
          .update({ staff_notified_at: null })
          .eq('id', enrollmentId);
      return Response.json(
        { success: result.ok },
        { status: result.ok ? 200 : 502 }
      );
    } catch {
      return Response.json(
        { error: 'Notification unavailable.' },
        { status: 500 }
      );
    }
  })
);
