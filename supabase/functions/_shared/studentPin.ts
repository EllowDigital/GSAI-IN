import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

const encoder = new TextEncoder();
export function randomPin(year: string) {
  for (;;) {
    const n = crypto.getRandomValues(new Uint16Array(1))[0];
    // Reject the incomplete range so every allowed value is equally likely.
    if (n >= 63000) continue;
    const pin = String(1000 + (n % 9000));
    if (
      pin === year ||
      new Set(pin).size < 3 ||
      '0123456789012'.includes(pin) ||
      '0987654321098'.includes(pin) ||
      pin === '2580'
    )
      continue;
    return pin;
  }
}

// A plain hash of four digits can be enumerated offline. Bind the proof to
// the account and the entire admission year with a secret outside Postgres.
async function keyed(parts: string[]) {
  const secret =
    Deno.env.get('STUDENT_PIN_PEPPER')?.trim() ||
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!secret) throw new Error('Missing account configuration');
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const bytes = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(JSON.stringify(parts))
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, '0')
  ).join('');
}

export function proof(login: string, password: string, pin: string) {
  return keyed(['gsai/first-login/v1', login.toUpperCase(), password, pin]);
}

export async function issuePin(
  db: SupabaseClient,
  authId: string,
  loginId: string,
  year: string
) {
  // A fresh random temporary password each time: nothing about it can be
  // worked out from the admission year or the Student ID.
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const password =
    'GSAI-STUDENT-' +
    Array.from(
      crypto.getRandomValues(new Uint8Array(8)),
      (n) => alphabet[n % 32]
    ).join('');
  for (let i = 0; i < 20; i++) {
    const code = randomPin(year);
    const { data, error } = await db.rpc('issue_student_pin', {
      p_auth: authId,
      p_digest: await proof(loginId, password, code),
      p_tag: await keyed(['gsai/active-pin/v1', code]),
    });
    if (error) throw new Error('PIN storage unavailable');
    if (data === 'issued') return { loginId, password, code };
    if (data === 'wait') return null;
    if (data !== 'retry') break;
  }
  throw new Error('PIN issuance unavailable');
}

const buckets = new Map<string, number[]>();
function limited(req: Request) {
  const ip =
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown';
  const now = Date.now();
  const requests = (buckets.get(ip) ?? []).filter((t) => now - t < 60000);
  if (requests.length >= 20) return true;
  if (buckets.size >= 2048 && !buckets.has(ip))
    buckets.delete(buckets.keys().next().value!);
  buckets.set(ip, [...requests, now]);
  return false;
}

export async function verifyPin(
  req: Request,
  body: Record<string, unknown>,
  db: SupabaseClient,
  auth: SupabaseClient['auth']
) {
  if (limited(req))
    return Response.json(
      { error: 'Please wait before trying again.' },
      { status: 429 }
    );
  const login =
    typeof body.login_id === 'string' ? body.login_id.trim().toUpperCase() : '';
  const { pin } = body;
  const password =
    typeof body.temporary_password === 'string'
      ? body.temporary_password.trim().toUpperCase()
      : null;
  const denied = () =>
    Response.json(
      { error: 'Check your details or request a fresh PIN.' },
      { status: 400 }
    );
  if (
    !/^GSAI-\d{2}-\d{3,19}$/.test(login) ||
    typeof password !== 'string' ||
    !/^GSAI-STUDENT-[A-Z0-9]{4,12}$/.test(password) ||
    typeof pin !== 'string' ||
    !/^\d{4}$/.test(pin)
  )
    return denied();
  // The database enforces the account limit across IPs and isolates and
  // atomically invalidates the PIN before any token can be minted.
  const { data: id, error } = await db.rpc('consume_student_pin', {
    p_login: login,
    p_digest: await proof(login, password, pin),
  });
  if (error) throw error;
  if (!id) return denied();
  const email = login.toLowerCase() + '@student.gsai.app';
  const link = await db.auth.admin.generateLink({ type: 'magiclink', email });
  if (
    link.error ||
    link.data.user.id !== id ||
    !link.data.user.app_metadata.gsai_pin ||
    !link.data.user.app_metadata.gsai_setup
  )
    return denied();
  const { data, error: otpError } = await auth.verifyOtp({
    type: 'email',
    token_hash: link.data.properties.hashed_token,
  });
  if (otpError || !data.session || data.session.user.id !== id) return denied();
  return Response.json({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
}
