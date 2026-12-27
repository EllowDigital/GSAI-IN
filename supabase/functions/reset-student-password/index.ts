import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { RequestAuthError, requireAdminUser } from '../_shared/adminAuth.ts';

const corsHeaders = {
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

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
    const { auth_user_id, new_password } = body;

    if (!auth_user_id || typeof auth_user_id !== 'string') {
      return new Response(JSON.stringify({ error: 'Invalid auth_user_id' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const sanitizedPassword = (new_password || '').toString().trim();
    if (sanitizedPassword.length < 6) {
      return new Response(
        JSON.stringify({ error: 'Password must be at least 6 characters' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: linked, error: linkError } = await supabaseAdmin
      .from('student_portal_accounts')
      .select('student_id')
      .eq('auth_user_id', auth_user_id)
      .maybeSingle();
    if (linkError) throw linkError;
    if (!linked)
      return Response.json(
        { error: 'Student portal account not found.' },
        { status: 404, headers: corsHeaders }
      );
    const { data: roles, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', auth_user_id);
    if (roleError) throw roleError;
    if (roles?.some(({ role }) => role !== 'student'))
      return Response.json(
        { error: 'Only student accounts can be reset here.' },
        { status: 403, headers: corsHeaders }
      );
    const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(
      auth_user_id,
      {
        password: sanitizedPassword,
        user_metadata: { require_password_setup: true },
      }
    );

    if (updateErr) {
      return new Response(JSON.stringify({ error: updateErr.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch {
    const message =
      'Account operation failed. Please check the account and try again.';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
