import { withCors } from '../_shared/cors.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { deliver, mailKey, site, type Letter } from '../_shared/mailer.ts';
import { recipients } from '../_shared/academyRules.ts';
import {
  accessLetter,
  batchLetter,
  enrollmentFields,
  sendEnrollment,
  stageLetter,
  type AccessNotice,
} from '../_shared/letters.ts';
import { studentTiming } from '../_shared/batchTimings.ts';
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

function buildFeeLetter(params: {
  studentName: string;
  period: string;
  amount: number;
  message: string;
  useDefaultMessage: boolean;
}): Letter {
  const studentName = params.studentName.trim();
  const period = params.period.trim();
  const formattedAmount = '₹' + params.amount.toLocaleString('en-IN');
  const hasBalance = params.amount > 0;

  return {
    subject: hasBalance
      ? `Training fee reminder · ${period} (${formattedAmount} due)`
      : `Training fee update · ${period}`,
    intro: params.useDefaultMessage
      ? `Dear ${studentName} / Parent, this is a friendly reminder regarding the training fee for ${period}. Please complete the payment at your earliest convenience.`
      : `Dear ${studentName} / Parent, please review the training fee details for ${period} and the message from the academy below.`,
    hi: {
      subject: hasBalance
        ? `प्रशिक्षण शुल्क अनुस्मारक · ${period} (${formattedAmount} बकाया)`
        : `प्रशिक्षण शुल्क विवरण · ${period}`,
      intro: params.useDefaultMessage
        ? `प्रिय ${studentName} / अभिभावक, यह ${period} के प्रशिक्षण शुल्क का अनुस्मारक है। कृपया जल्द से जल्द भुगतान पूरा करें।`
        : `प्रिय ${studentName} / अभिभावक, कृपया नीचे ${period} के प्रशिक्षण शुल्क का विवरण और अकादमी का संदेश देखें।`,
      notes: hasBalance
        ? [
            'चरण 1: शुल्क का पूरा विवरण देखने के लिए नीचे दिए गए बटन से अपना छात्र डैशबोर्ड खोलें।',
            'चरण 2: अकादमी द्वारा निर्धारित माध्यम से अपना भुगतान पूरा करें।',
            'महत्वपूर्ण: क्या आप भुगतान कर चुके हैं? कृपया रिकॉर्ड तुरंत अपडेट कराने के लिए भुगतान की पुष्टि के साथ अकादमी से संपर्क करें।',
          ]
        : [
            'महत्वपूर्ण: ऊपर कोई बकाया राशि नहीं दिख रही है। रसीद या किसी भी जानकारी के लिए अकादमी से संपर्क करें।',
          ],
    },
    rows: [
      ['Student', studentName],
      ['Outstanding balance', formattedAmount],
      ['Fee period', period],
      [
        'Message from the academy',
        params.useDefaultMessage ? '' : params.message,
      ],
    ],
    notes: hasBalance
      ? [
          'Step 1: Open your student dashboard using the button below to check the full fee breakdown.',
          'Step 2: Complete the payment using the academy-approved method.',
          'Note: Already paid? Please contact the academy with your payment confirmation so your records can be updated promptly.',
        ]
      : [
          'Note: No pending balance is shown above. Contact the academy if you need a receipt or have any questions.',
        ],
    action: ['View fee details', site + '/student/dashboard?tab=fees'],
  };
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
        'Too many email requests in the last minute. Please wait a moment and try again.'
      );
    }

    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    if (!RESEND_API_KEY) {
      return errorResponse(
        500,
        'server_misconfigured',
        'Email service is not configured (missing RESEND_API_KEY).'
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
        if (!!body.userId === !!body.roleId) {
          return errorResponse(
            400,
            'invalid_target',
            'Select either a single student or a role—not both.'
          );
        }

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

        if (error || !data) {
          return errorResponse(
            409,
            'stale',
            'This enrollment record has changed. Refresh the list and try again.'
          );
        }

        const delivery = await sendEnrollment(
          db,
          data,
          body.action,
          stageLetter(data, body.action),
          userId
        );
        return jsonResponse(200, { delivery });
      }

      if (body.kind === 'batch') {
        if (
          typeof body.studentId !== 'string' ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            body.studentId
          )
        ) {
          return errorResponse(400, 'invalid_student', 'Choose a student.');
        }
        // Read the saved record so the email can only state what is stored.
        const [student, programs, requests] = await Promise.all([
          db
            .from('students')
            .select('name, parent_name, parent_email')
            .eq('id', body.studentId)
            .maybeSingle(),
          db
            .from('student_programs')
            .select(
              'program_name, batch, is_primary, academy_batch_id, custom_timing'
            )
            .eq('student_id', body.studentId)
            .order('is_primary', { ascending: false })
            .order('program_name'),
          db
            .from('enrollment_requests')
            .select('student_email, parent_email')
            .eq('linked_student_id', body.studentId),
        ]);
        if (student.error || programs.error || requests.error)
          throw new Error('lookup failed');
        if (!student.data)
          return errorResponse(404, 'not_found', 'Student not found.');

        const batchIds = (programs.data ?? [])
          .map((p) => p.academy_batch_id)
          .filter(Boolean);
        const academy = batchIds.length
          ? await db
              .from('academy_batches')
              .select('id, name, days, start_time, end_time')
              .in('id', batchIds)
          : { data: [], error: null };
        if (academy.error) throw new Error('lookup failed');
        const assigned = (programs.data ?? [])
          .map((p) => ({
            name: p.program_name,
            en: studentTiming(p, academy.data ?? []).summary,
            hi: studentTiming(p, academy.data ?? [], 'hi').summary,
          }))
          .filter((p) => p.en);
        if (!assigned.length)
          return jsonResponse(200, { success: false, reason: 'no_batch' });

        const addresses = recipients(
          student.data.parent_email,
          ...(requests.data ?? []).flatMap((r) => [
            r.parent_email,
            r.student_email,
          ])
        );
        if (!addresses.length)
          return jsonResponse(200, { success: false, reason: 'no_email' });

        const letter = batchLetter({
          studentName: student.data.name,
          parentName: student.data.parent_name,
          programs: assigned,
        });
        const key = await mailKey(JSON.stringify([addresses, letter]));
        const result = await deliver(
          'automated',
          addresses,
          letter,
          'batch/' + key
        );
        return jsonResponse(result.ok ? 200 : 502, { success: result.ok });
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
        ) {
          return errorResponse(
            400,
            'invalid_fee',
            'Check the recipient email, student name, fee period (max 35 chars), non-negative balance, and message (max 3,000 chars).'
          );
        }

        // Fee letters go only to an address already saved for a student.
        const like = address[0].replace(/[\\%_]/g, '\\$&');
        const onFile = await Promise.all([
          db.from('students').select('id').ilike('parent_email', like).limit(1),
          db
            .from('enrollment_requests')
            .select('id')
            .ilike('parent_email', like)
            .limit(1),
          db
            .from('enrollment_requests')
            .select('id')
            .ilike('student_email', like)
            .limit(1),
        ]);
        if (onFile.some((r) => r.error)) throw new Error('lookup failed');
        if (!onFile.some((r) => r.data?.length))
          return errorResponse(
            400,
            'unknown_recipient',
            'This email address is not saved on any student record. Update the student record first.'
          );

        const letter = buildFeeLetter({
          studentName: body.studentName,
          period: body.period,
          amount: body.amount,
          message,
          useDefaultMessage: body.useDefaultMessage === true,
        });

        const key = await mailKey(JSON.stringify([address, letter]));
        const result = await deliver(
          'automated',
          address.slice(0, 1),
          letter,
          'fee/' + key
        );
        return jsonResponse(result.ok ? 200 : 502, { success: result.ok });
      }

      return errorResponse(
        400,
        'invalid_payload',
        'Unknown email action. Please refresh the page and try again.'
      );
    } catch {
      return errorResponse(
        500,
        'unavailable',
        'Email delivery could not be confirmed. Please refresh and verify before retrying.'
      );
    }
  })
);
