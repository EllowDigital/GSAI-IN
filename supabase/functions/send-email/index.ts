import { withCors } from '../_shared/cors.ts';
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

function jsonResponse(status: number, payload: unknown) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  details?: unknown
) {
  const payload: ApiErrorResponse = {
    success: false,
    error: { code, message, ...(details !== undefined ? { details } : {}) },
  };
  return jsonResponse(status, payload);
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

Deno.serve(
  withCors(async (req) => {
    let userId = '';
    try {
      userId = await requireAdminUser(req);
    } catch (error) {
      if (error instanceof RequestAuthError) {
        const code = error.status === 403 ? 'forbidden' : 'unauthorized';
        return errorResponse(error.status, code, error.message);
      }
      return errorResponse(500, 'internal_error', 'Auth verification failed');
    }

    if (!enforceRateLimit(userId)) {
      return errorResponse(
        429,
        'rate_limited',
        'Too many email requests. Please retry later.'
      );
    }

    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    if (!RESEND_API_KEY) {
      return errorResponse(
        500,
        'server_misconfigured',
        'RESEND_API_KEY not configured'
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
            'Choose a student or role.'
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
          const addresses = recipients(
            member.student_email,
            member.parent_email
          );
          if (!addresses.length) {
            missing++;
            continue;
          }
          const letter = accessLetter(member);
          const key = await mailKey(
            JSON.stringify([
              member.user_id,
              typeof body.changeId === 'string'
                ? body.changeId.slice(0, 36)
                : '',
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
        return jsonResponse(200, { sent, failed, missing });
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
          return errorResponse(409, 'stale', 'Refresh the enrollment.');
        const delivery = await sendEnrollment(
          db,
          data,
          body.action,
          stageLetter(data, body.action),
          userId
        );
        return jsonResponse(200, { delivery });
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
            'Check the email, balance and message.'
          );
        const letter = {
          subject:
            'Training fee reminder · ' + String(body.period).slice(0, 35),
          intro:
            body.useDefaultMessage === true
              ? 'Please clear the outstanding training fee at your earliest convenience. If you have already paid, contact the academy to confirm your payment.'
              : 'Please review the outstanding training fee below.',
          hi: {
            subject: 'प्रशिक्षण शुल्क का अनुस्मारक · ' + body.period,
            intro:
              body.useDefaultMessage === true
                ? 'कृपया बकाया प्रशिक्षण शुल्क जल्द जमा करें। अगर आपने भुगतान कर दिया है, तो पुष्टि के लिए अकादमी से संपर्क करें।'
                : 'कृपया नीचे दिए गए बकाया प्रशिक्षण शुल्क का विवरण देखें।',
          },
          rows: [
            ['Student', String(body.studentName)],
            ['Outstanding balance', '₹' + body.amount.toLocaleString('en-IN')],
            ['Fee period', String(body.period)],
            [
              'Message from the academy',
              body.useDefaultMessage === true ? '' : message,
            ],
          ] as [string, string][],
          action: [
            'View fee details',
            site + '/student/dashboard?tab=fees',
          ] as [string, string],
        };
        const key = await mailKey(JSON.stringify([address, letter]));
        const result = await deliver(
          'automated',
          address,
          letter,
          'fee/' + key
        );
        return jsonResponse(result.ok ? 200 : 502, { success: result.ok });
      }
      return errorResponse(
        400,
        'invalid_payload',
        'Unknown email action. Refresh your application.'
      );
    } catch {
      return errorResponse(
        500,
        'unavailable',
        'Delivery could not be confirmed.'
      );
    }
  })
);
