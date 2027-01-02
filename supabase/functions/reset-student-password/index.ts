import { issuePin, verifyPin } from '../_shared/studentPin.ts';
import { deliver } from '../_shared/mailer.ts';
import { freshPin, passwordChanged } from '../_shared/letters.ts';
import { recipients } from '../_shared/academyRules.ts';
import { withCors } from '../_shared/cors.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { RequestAuthError, requireAdminUser } from '../_shared/adminAuth.ts';

Deno.serve(
  withCors(async (req) => {
    try {
      const body = await req.json().catch(() => null);
      const setup = body?.action === 'complete-setup';
      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        { auth: { persistSession: false, autoRefreshToken: false } }
      );
      if (body?.action === 'verify-pin') {
        const client = createClient(
          Deno.env.get('SUPABASE_URL')!,
          Deno.env.get('SUPABASE_ANON_KEY')!,
          { auth: { persistSession: false, autoRefreshToken: false } }
        );
        return await verifyPin(req, body, supabaseAdmin, client.auth);
      }
      let auth_user_id = body?.auth_user_id;
      // Staff can never choose a student's password. Every staff request
      // issues a one-time PIN that is emailed to the family's saved contacts.
      const reissue = !setup;
      try {
        if (setup) {
          const token = req.headers
            .get('authorization')
            ?.replace(/^Bearer\s+/i, '');
          if (!token) throw new RequestAuthError(401, 'Sign in first.');
          const { data, error } = await supabaseAdmin.auth.getUser(token);
          if (error || !data.user?.app_metadata?.gsai_setup)
            throw new RequestAuthError(403, 'Password setup is not pending.');
          auth_user_id = data.user.id;
        } else await requireAdminUser(req);
      } catch (error) {
        if (error instanceof RequestAuthError) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: error.status,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(
          JSON.stringify({ error: 'Auth verification failed' }),
          {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      if (!body || typeof body !== 'object')
        return Response.json({ error: 'Invalid request.' }, { status: 400 });
      const { new_password } = body;

      if (!auth_user_id || typeof auth_user_id !== 'string') {
        return new Response(JSON.stringify({ error: 'Invalid auth_user_id' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const sanitizedPassword =
        typeof new_password === 'string' ? new_password : '';
      if (
        !reissue &&
        (sanitizedPassword.length < 8 ||
          new TextEncoder().encode(sanitizedPassword).length > 72 ||
          !/[A-Z]/.test(sanitizedPassword) ||
          !/[a-z]/.test(sanitizedPassword) ||
          !/[0-9]/.test(sanitizedPassword) ||
          !/[^a-z0-9\s]/i.test(sanitizedPassword) ||
          /^GSAI-STUDENT-/i.test(sanitizedPassword))
      ) {
        return new Response(
          JSON.stringify({
            error:
              'Use 8 or more characters with upper and lowercase letters, a digit and a symbol.',
          }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      const { data: linked, error: linkError } = await supabaseAdmin
        .from('student_portal_accounts')
        .select('student_id,login_id')
        .eq('auth_user_id', auth_user_id)
        .maybeSingle();
      if (linkError) throw linkError;
      if (!linked)
        return Response.json(
          { error: 'Student portal account not found.' },
          { status: 404 }
        );
      const { data: roles, error: roleError } = await supabaseAdmin
        .from('user_roles')
        .select('role')
        .eq('user_id', auth_user_id);
      if (roleError) throw roleError;
      if (roles?.some(({ role }) => role !== 'student'))
        return Response.json(
          { error: 'Only student accounts can be reset here.' },
          { status: 403 }
        );
      async function notify(letter: ReturnType<typeof freshPin>, key: string) {
        try {
          const request = await supabaseAdmin
            .from('enrollment_requests')
            .select('student_email,parent_email')
            .eq('linked_student_id', linked!.student_id)
            .eq('status', 'approved')
            .order('reviewed_at', { ascending: false })
            .limit(1)
            .maybeSingle();
          if (request.error) throw request.error;
          let parent = request.data?.parent_email;
          if (!request.data) {
            const student = await supabaseAdmin
              .from('students')
              .select('parent_email')
              .eq('id', linked!.student_id)
              .single();
            if (student.error) throw student.error;
            parent = student.data?.parent_email;
          }
          const to = recipients(request.data?.student_email, parent);
          if (!to.length) return 'missing';
          const result = await deliver('onboarding', to, letter, key);
          return result.ok ? 'accepted' : 'failed';
        } catch {
          console.error('Account notification unavailable');
          return 'failed';
        }
      }
      if (reissue) {
        const { data, error } =
          await supabaseAdmin.auth.admin.getUserById(auth_user_id);
        if (error) throw error;
        const meta = data.user.app_metadata;
        const short = /^GSAI-(\d{2})-\d{3,}$/i.exec(linked.login_id)?.[1];
        const year = /^\d{4}$/.test(meta.gsai_year)
          ? meta.gsai_year
          : short
            ? '20' + short
            : '';
        if (!year)
          return Response.json(
            { error: 'This Student ID cannot use a first-login PIN.' },
            { status: 409 }
          );
        if (!meta.gsai_setup || !meta.gsai_pin) {
          // Return the account to first-login: the old password stops working
          // and the student chooses a new one after entering the PIN.
          const locked = await supabaseAdmin.auth.admin.updateUserById(
            auth_user_id,
            {
              password: 'Aa!1' + crypto.randomUUID(),
              app_metadata: {
                gsai_setup: true,
                gsai_pin: true,
                gsai_year: year,
              },
              user_metadata: { require_password_setup: true },
            }
          );
          if (locked.error) throw locked.error;
        }
        const creds = await issuePin(
          supabaseAdmin,
          auth_user_id,
          linked.login_id,
          year
        );
        if (!creds)
          return Response.json(
            { error: 'Wait one minute before requesting another PIN.' },
            { status: 429 }
          );
        const delivery = await notify(
          freshPin(creds),
          'pin/' + crypto.randomUUID()
        );
        return Response.json({
          success: true,
          login_id: creds.loginId,
          default_password: creds.password,
          activation_code: creds.code,
          delivery,
        });
      }
      const { error: updateErr, data: updated } =
        await supabaseAdmin.auth.admin.updateUserById(auth_user_id, {
          password: sanitizedPassword,
          app_metadata: { gsai_setup: !setup, gsai_pin: false },
          user_metadata: { require_password_setup: !setup },
        });

      if (updateErr) {
        return new Response(
          JSON.stringify({
            error:
              'Password could not be updated. Check the password requirements.',
          }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      const delivery = await notify(
        passwordChanged(linked.login_id, setup),
        'password/' +
          auth_user_id +
          '/' +
          (updated?.user?.updated_at ?? crypto.randomUUID())
      );
      return new Response(JSON.stringify({ success: true, delivery }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch {
      const message =
        'Account operation failed. Please check the account and try again.';
      return new Response(JSON.stringify({ error: message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
