import { publishingGuide, publishingRule, recipients } from './academyRules.ts';
import { site, deliver, type Letter } from './mailer.ts';
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

export type Enrollment = {
  id: string;
  student_name: string;
  program: string;
  parent_name: string;
  parent_email?: string | null;
  parent_phone?: string | null;
  student_email?: string | null;
  student_phone?: string | null;
  age?: number;
  gender?: string;
  message?: string | null;
  admin_notes?: string | null;
  status: string;
};
export type AccessNotice = {
  user_id: string;
  login_id: string;
  display_name: string;
  student_email: string | null;
  parent_email: string | null;
  role_names: string[];
  grants: string[];
};
export type Credentials = { loginId: string; password: string; code: string };
export const enrollmentFields =
  'id,student_name,program,parent_name,parent_email,parent_phone,student_email,student_phone,age,gender,message,admin_notes,status,linked_student_id';
export function contactRows(e: Enrollment): Letter['rows'] {
  return [
    ['Student', e.student_name],
    ['Programme', e.program],
    ['Parent', e.parent_name],
    ['Parent mobile', e.parent_phone],
    ['Parent email', e.parent_email],
    ['Student mobile', e.student_phone],
    ['Student email', e.student_email],
  ];
}

export function submission(e: Enrollment): Letter {
  return {
    subject: 'New enrollment request',
    intro:
      'Review the application and confirm the contact details before approval.',
    rows: [
      ...contactRows(e)!,
      ['Age', e.age?.toString()],
      ['Gender', e.gender],
      ['Message', e.message],
    ],
    action: ['Review enrollment', site + '/admin/dashboard/enrollments'],
  };
}

export function welcome(e: Enrollment, c: Credentials): Letter {
  return {
    subject: 'Enrollment approved · Your GSAI login',
    intro: 'Welcome, ' + e.student_name + '! Your student account is active.',
    rows: [
      ['Student ID', c.loginId],
      ['Temporary password', c.password],
      ['First-login code', c.code],
      ...contactRows(e)!,
    ],
    notes: [
      'Enter all three details on the student sign-in page. Choose a new private password when prompted. After that, use only your student ID and new password.',
      'Keep the code private. If these details are incorrect, contact the academy before signing in.',
    ],
    action: ['Sign in to the student portal', site + '/student/login'],
  };
}

export function accessLetter(data: AccessNotice): Letter {
  const actions: Record<string, string> = {
    read: 'view',
    create: 'create and publish',
    update: 'edit',
    delete: 'delete',
  };
  const allowed: [string, string][] = [];
  for (const [category] of publishingGuide) {
    const key = category.toLowerCase() + '.';
    if (!data.grants.includes(key + 'read')) continue;
    const rights = Object.keys(actions)
      .filter((a) => data.grants.includes(key + a))
      .map((a) => actions[a]);
    allowed.push([category, rights.join(', ')]);
  }
  return {
    subject: 'Your GSAI website publishing access',
    intro:
      'Hello ' +
      data.display_name +
      ', the academy has granted you access to the website CMS.',
    rows: [
      ['Role', data.role_names.join(', ') || 'Direct permissions'],
      ['Student ID', data.login_id.toUpperCase()],
      ...allowed,
    ],
    notes: [
      'Use your student ID and current password at the CMS link below. If this is your first login, set your password in the student portal first.',
      'Only the actions listed above are enabled. The category guide does not grant additional access. Fees and enrollments are excluded.',
      publishingRule,
    ],
    guide: publishingGuide,
    action: ['Open the CMS portal', site + '/cms/login'],
  };
}

export function stageLetter(
  e: Enrollment,
  action: 'contacted' | 'rejected'
): Letter {
  const contacted = action === 'contacted';
  return {
    subject: contacted
      ? 'Next steps for your enrollment'
      : 'Update on your enrollment',
    intro: contacted
      ? 'Thank you for your interest. Please contact the academy to confirm the next steps.'
      : 'We are unable to approve this enrollment at this time. Please contact the academy for guidance.',
    rows: [
      ['Student', e.student_name],
      ['Programme', e.program],
      ['Message from the academy', e.admin_notes],
    ],
    action: ['Contact the academy', site + '/contact'],
  };
}

// One active claim per enrollment and action. Both contacts are reached in
// one Resend operation so a retry cannot deliver only half of a family twice.
export async function sendEnrollment(
  db: SupabaseClient,
  e: Enrollment,
  action: 'contacted' | 'approved' | 'rejected',
  letter: Letter,
  adminId: string
) {
  const addresses = recipients(e.student_email, e.parent_email);
  if (!addresses.length) return 'missing';
  const key = 'enrollment/' + e.id + '/' + action;
  const { data: claim, error } = await db
    .from('enrollment_email_events')
    .insert({
      enrollment_request_id: e.id,
      action,
      triggered_by: adminId,
      idempotency_key: crypto.randomUUID(),
      status: 'processing',
      recipient_email: addresses.map(() => '***@***').join(', '),
      subject: letter.subject,
    })
    .select('id')
    .single();
  if (error) {
    if (error.code !== '23505') return 'failed';
    const { data } = await db
      .from('enrollment_email_events')
      .select('status')
      .eq('enrollment_request_id', e.id)
      .eq('action', action)
      .eq('status', 'sent')
      .maybeSingle();
    return data ? 'accepted' : 'processing';
  }
  const result = await deliver('onboarding', addresses, letter, key);
  const { error: logError } = await db
    .from('enrollment_email_events')
    .update({
      status: result.ok ? 'sent' : 'failed',
      sent_at: result.ok ? new Date().toISOString() : null,
      provider_message_id: result.id,
      error_message: result.ok ? null : 'Resend status ' + result.status,
    })
    .eq('id', claim.id)
    .select('id')
    .single();
  if (logError) console.error('Enrollment mail status update failed');
  return result.ok ? 'accepted' : 'failed';
}
