import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { RequestAuthError, requireAdminUser } from '../_shared/adminAuth.ts';
import {
  enrollmentFields,
  welcome,
  sendEnrollment,
  type Enrollment,
} from '../_shared/letters.ts';
import { recipients, mobilePattern } from '../_shared/academyRules.ts';
import { deliver } from '../_shared/mailer.ts';

const corsHeaders = {
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const reply = (status: number, body: object) =>
  Response.json(body, { status, headers: corsHeaders });
const fail = (status: number, error: string) => reply(status, { error });
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS')
    return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return fail(405, 'Use POST.');
  try {
    const admin = await requireAdminUser(req);
    const body = await req.json().catch(() => null);
    const requestId = body?.enrollment_id ?? null;
    const studentId = body?.student_id ?? null;
    if (
      !!requestId === !!studentId ||
      !uuid.test(requestId || studentId) ||
      body?.login_id ||
      body?.temporary_password
    )
      return fail(
        400,
        'Select exactly one student or enrollment. Refresh the application to generate the ID automatically.'
      );
    const db = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    let e: Enrollment;
    let joinDate: string;
    let aadhaar: string | null = null;
    if (requestId) {
      const { data, error } = await db
        .from('enrollment_requests')
        .select(enrollmentFields + ',linked_student_id')
        .eq('id', requestId)
        .single();
      if (error || !data) return fail(404, 'Enrollment unavailable.');
      if (
        data.linked_student_id ||
        !['pending', 'contacted'].includes(data.status)
      )
        return fail(409, 'Already processed. Refresh the enrollment list.');
      e = data as unknown as Enrollment;
      joinDate = body.join_date;
      aadhaar = String(body.aadhaar ?? '').trim();
      if (!/^\d{12}$/.test(aadhaar))
        return fail(400, 'Enter a valid 12-digit Aadhaar number.');
      if (
        !recipients(e.parent_email, e.student_email).length ||
        !mobilePattern.test(e.parent_phone || e.student_phone || '')
      )
        return fail(422, 'Check the mobile number and email before approving.');
      const duplicate = await db
        .from('students')
        .select('id')
        .eq('aadhar_number', aadhaar)
        .maybeSingle();
      if (duplicate.error) throw duplicate.error;
      if (duplicate.data)
        return fail(
          409,
          'A student with this Aadhaar already exists. Check the student roster.'
        );
    } else {
      const student = await db
        .from('students')
        .select(
          'id,name,program,join_date,parent_name,parent_email,parent_contact'
        )
        .eq('id', studentId)
        .single();
      if (student.error || !student.data)
        return fail(404, 'Student unavailable.');
      const s = student.data;
      const [account, linked] = await Promise.all([
        db
          .from('student_portal_accounts')
          .select('id')
          .eq('student_id', studentId)
          .maybeSingle(),
        db
          .from('enrollment_requests')
          .select(enrollmentFields)
          .eq('linked_student_id', studentId)
          .eq('status', 'approved')
          .order('reviewed_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);
      if (account.error || linked.error) throw new Error('Lookup failed');
      if (account.data)
        return fail(
          409,
          'This student already has a login. Use the reset action.'
        );
      joinDate = s.join_date;
      e = linked.data ?? {
        id: '',
        status: 'approved',
        student_name: s.name,
        program: s.program,
        parent_name: s.parent_name,
        parent_email: s.parent_email,
        parent_phone: s.parent_contact,
      };
    }
    if (
      typeof joinDate !== 'string' ||
      !/^\d{4}-\d\d-\d\d$/.test(joinDate) ||
      !Number.isFinite(Date.parse(joinDate)) ||
      new Date(joinDate).toISOString().slice(0, 10) !== joinDate
    )
      return fail(400, 'Choose a valid admission date.');

    const { data: loginId, error: allocation } = await db.rpc(
      'reserve_student_login',
      { p_join_date: joinDate }
    );
    if (allocation || !loginId) throw new Error('Allocation failed');
    const password = 'GSAI-STUDENT-' + joinDate.slice(0, 4);
    // The shared year alone is never a valid Supabase password. Only the
    // recipient gets the random activation component. Neither part is persisted here.
    const code = Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) =>
      n.toString(16).padStart(2, '0')
    ).join('');
    const { data: identity, error: authError } = await db.auth.admin.createUser(
      {
        email: loginId.toLowerCase() + '@student.gsai.app',
        password: password + '!' + code,
        email_confirm: true,
        app_metadata: { gsai_setup: true },
        user_metadata: {
          role: 'student',
          login_id: loginId,
          require_password_setup: true,
        },
      }
    );
    if (authError || !identity.user?.id)
      return fail(
        authError?.status === 422 ? 409 : 502,
        'Could not activate the login. Check student accounts and try again.'
      );
    const authId = identity.user.id;
    const result = await db.rpc('link_student_login', {
      p_auth: authId,
      p_login: loginId,
      p_student: studentId,
      p_request: requestId,
      p_admin: admin,
      p_join_date: joinDate,
      p_aadhaar: aadhaar,
    });
    if (result.error) {
      // Only compensate a definite SQL rejection. A network failure may
      // have occurred after commit, in which case never delete the identity.
      if (/^[0-9A-Z]{5}$/.test(result.error.code) && result.status < 500) {
        const cleanup = await db.auth.admin.deleteUser(authId);
        if (cleanup.error)
          console.error('Unlinked student identity needs reconciliation');
        return fail(
          409,
          'Approval did not complete. Check duplicate enrollments and student accounts.'
        );
      }
      const linked = await db
        .from('student_portal_accounts')
        .select('student_id')
        .eq('auth_user_id', authId)
        .maybeSingle();
      if (!linked.data)
        return fail(
          503,
          'Link status unknown. Check student accounts before retrying.'
        );
    }
    let delivery = 'missing';
    try {
      const letter = welcome(e, { loginId, password, code });
      if (requestId)
        delivery = await sendEnrollment(db, e, 'approved', letter, admin);
      else if (recipients(e.student_email, e.parent_email).length) {
        const sent = await deliver(
          'onboarding',
          [e.student_email, e.parent_email],
          letter,
          'account/' + authId
        );
        delivery = sent.ok ? 'accepted' : 'failed';
      }
    } catch {
      delivery = 'failed';
      console.error('Account created, notification unconfirmed');
    }
    return reply(200, {
      success: true,
      login_id: loginId,
      default_password: password,
      activation_code: code,
      delivery,
    });
  } catch (error) {
    if (error instanceof RequestAuthError)
      return fail(error.status, 'Admin access required.');
    return fail(
      500,
      'Account status unconfirmed. Refresh the student roster before retrying.'
    );
  }
});
