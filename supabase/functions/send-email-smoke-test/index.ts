import { deliver } from '../_shared/mailer.ts';
import {
  ACADEMY_NAME,
  getResendSenderAddress,
} from '../_shared/emailConfig.ts';
import { verifyRequestJwt } from '../_shared/requestAuth.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-test-key',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type SmokeResult = {
  type: 'automated' | 'onboarding' | 'updates';
  from: string;
  ok: boolean;
  status: number;
  id?: string | null;
  error?: unknown;
};

async function wait(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function json(status: number, payload: unknown) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')?.trim();
  const TEST_RECIPIENT = Deno.env.get('SMOKE_TEST_RECIPIENT')?.trim();
  const expectedTestKey = Deno.env.get('EMAIL_SMOKE_TEST_KEY')?.trim();

  if (!RESEND_API_KEY || !TEST_RECIPIENT || !expectedTestKey) {
    return json(500, {
      error:
        'Missing one or more required env vars: RESEND_API_KEY, SMOKE_TEST_RECIPIENT, EMAIL_SMOKE_TEST_KEY',
    });
  }

  try {
    await verifyRequestJwt(req);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unauthorized request';
    return json(401, { error: message });
  }

  const testKey = req.headers.get('x-test-key')?.trim();
  if (!testKey || testKey !== expectedTestKey) {
    return json(401, { error: 'Invalid test key' });
  }

  const now = new Date().toISOString();

  const results: SmokeResult[] = [];
  for (const type of ['automated', 'onboarding', 'updates'] as const) {
    const from = getResendSenderAddress(type);
    const result = await deliver(
      type,
      [TEST_RECIPIENT],
      {
        subject: 'GSAI delivery check · ' + type,
        intro: 'This message checks the academy email configuration.',
        rows: [
          ['Sender', from],
          ['Time (UTC)', now],
        ],
      },
      'smoke/' + type + '/' + now
    );
    results.push({
      type,
      from,
      ok: result.ok,
      status: result.status,
      id: result.id ?? undefined,
    });
    if (type !== 'updates') await wait(650);
  }
  const failed = results.filter((r) => !r.ok);
  if (failed.length > 0) {
    return json(502, {
      success: false,

      failed: failed.length,
      results,
    });
  }

  return json(200, {
    success: true,

    sent: results.length,
    results,
  });
});
