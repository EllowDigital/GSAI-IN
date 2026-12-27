import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { RequestAuthError, requireAdminUser } from '../_shared/adminAuth.ts';

const corsHeaders = {
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

function validateHttpsUrl(value: string): string {
  const trimmed = value.trim();

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('redirect_to must be a valid URL');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('redirect_to must use HTTPS');
  }

  return parsed.toString();
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== 'POST')
    return new Response(null, { status: 405, headers: corsHeaders });
  try {
    try {
      await requireAdminUser(req);
    } catch (error) {
      if (error instanceof RequestAuthError) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: error.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({ error: 'Auth verification failed' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object')
      return Response.json(
        { error: 'Invalid request.' },
        { status: 400, headers: corsHeaders }
      );
    const { student_id, login_id, redirect_to } = body;

    if (!student_id || typeof student_id !== 'string') {
      return new Response(JSON.stringify({ error: 'Invalid student_id' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Validate login_id format
    const sanitizedLoginId = (login_id || '').toString().trim();
    if (
      typeof login_id !== 'string' ||
      !/^[a-z0-9][a-z0-9._-]{2,29}$/i.test(sanitizedLoginId) ||
      sanitizedLoginId.includes('..') ||
      sanitizedLoginId.endsWith('.')
    ) {
      return new Response(
        JSON.stringify({
          error:
            'Use 3-30 letters, digits, underscores, dots or hyphens for the login ID.',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (redirect_to) {
      // Keep request compatibility while not using recovery/setup links anymore.
      validateHttpsUrl(String(redirect_to));
    }

    // Use service role to create auth user
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Verify student exists
    const { data: student, error: studentErr } = await supabaseAdmin
      .from('students')
      .select('id, name')
      .eq('id', student_id)
      .maybeSingle();

    if (studentErr || !student) {
      return new Response(JSON.stringify({ error: 'Student not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if student already has a portal account
    const { data: existingAccount, error: lookupError } = await supabaseAdmin
      .from('student_portal_accounts')
      .select('id')
      .eq('student_id', student_id)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (existingAccount) {
      return new Response(
        JSON.stringify({ error: 'Student already has a portal account' }),
        {
          status: 409,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const email = `${sanitizedLoginId.toLowerCase()}@student.gsai.app`;

    // Older clients send a predictable password field. Never use that value.
    const custom =
      typeof body.temporary_password === 'string'
        ? body.temporary_password.trim()
        : '';
    if (
      custom &&
      (custom.length < 12 || new TextEncoder().encode(custom).length > 72)
    )
      return Response.json(
        {
          error:
            'Choose a temporary password of at least 12 characters and at most 72 bytes.',
        },
        { status: 400, headers: corsHeaders }
      );
    const temporaryPassword =
      custom ||
      Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
        byte.toString(16).padStart(2, '0')
      ).join('') + 'A!a1';
    const { data: authData, error: authErr } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password: temporaryPassword,
        email_confirm: true,
        user_metadata: {
          role: 'student',
          login_id: sanitizedLoginId,
          require_password_setup: true,
        },
      });

    // An email collision never authorizes a password change or reassignment.
    if (authErr || !authData?.user?.id) {
      const conflict =
        ['email_exists', 'user_already_exists'].includes(authErr?.code ?? '') ||
        /already.*registered/i.test(authErr?.message ?? '');
      return Response.json(
        {
          error: conflict
            ? 'Login ID already in use. Choose a different ID.'
            : 'Could not create the student login.',
        },
        { status: conflict ? 409 : 400, headers: corsHeaders }
      );
    }
    const authUserId = authData.user.id;
    // Assign the role before linking. Only this newly created identity can be
    // compensated on a rejected insert, never an account found by email.
    const { error: roleError } = await supabaseAdmin
      .from('user_roles')
      .upsert(
        { user_id: authUserId, role: 'student' },
        { onConflict: 'user_id,role' }
      );
    if (roleError) {
      await supabaseAdmin.auth.admin.deleteUser(authUserId);
      throw roleError;
    }

    // Create portal account record
    const { error: insertErr } = await supabaseAdmin
      .from('student_portal_accounts')
      .insert({
        student_id,
        login_id: sanitizedLoginId.toLowerCase(),
        auth_user_id: authUserId,
      });

    if (insertErr) {
      await supabaseAdmin.auth.admin.deleteUser(authUserId);
      return Response.json(
        {
          error: 'Could not link this login. Verify the student and login ID.',
        },
        { status: 409, headers: corsHeaders }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        login_id: sanitizedLoginId,
        default_password: temporaryPassword,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch {
    const message =
      'Account operation failed. Please check the account and try again.';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
