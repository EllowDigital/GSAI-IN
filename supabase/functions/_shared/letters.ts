import { publishingGuide, publishingRule, recipients } from './academyRules.ts';
import { site, deliver, type Letter, type Row } from './mailer.ts';
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

export type Enrollment = {
  preferred_language?: string;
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
    hi: {
      subject: 'नया प्रवेश आवेदन',
      intro: 'स्वीकृति देने से पहले आवेदन और संपर्क विवरण की जाँच करें।',
    },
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

function signIn(c: Credentials): Letter {
  return {
    subject: 'Your GSAI student login',
    intro: 'Use the details below to set up your student account.',
    hi: {
      subject: 'आपके GSAI छात्र खाते का विवरण',
      intro: 'अपना छात्र खाता शुरू करने के लिए नीचे दिए गए विवरण से लॉग इन करें।',
      notes: [
        'छात्र आईडी और अस्थायी पासवर्ड डालें। फिर चार अंकों का पिन दर्ज करके अपना नया पासवर्ड बनाएँ। इसके बाद केवल आईडी और नया पासवर्ड चाहिए।',
        'यह पिन 15 मिनट तक और एक बार ही मान्य है। पाँच गलत प्रयासों के बाद यह बंद हो जाएगा। विवरण गोपनीय रखें। नए पिन के लिए अकादमी से संपर्क करें।',
      ],
    },
    rows: [
      ['Student ID', c.loginId],
      ['Temporary password', c.password],
      ['First-login PIN', c.code],
    ],
    notes: [
      'Enter your ID and temporary password, then enter the four-digit PIN. Choose a new password. Next time, use just your ID and new password.',
      'Your PIN works once and expires in 15 minutes or after five incorrect attempts. Keep these details private. Contact the academy if you need a new PIN.',
    ],
    action: ['Sign in to the student portal', site + '/student/login'],
  };
}
export function welcome(
  e: Enrollment,
  c: Credentials,
  approval = true
): Letter {
  const login = signIn(c);
  return {
    ...login,
    language: e.preferred_language,
    subject: approval
      ? 'Enrollment approved · Your GSAI login'
      : 'Your GSAI student account is ready',
    intro: 'Welcome, ' + e.student_name + '! Your student account is active.',
    hi: {
      ...login.hi!,
      subject: approval
        ? 'प्रवेश स्वीकृत · आपका GSAI लॉगिन'
        : 'आपका GSAI छात्र खाता तैयार है',
      intro: e.student_name + ', आपका स्वागत है। आपका छात्र खाता सक्रिय हो गया है।',
    },
    rows: [...login.rows!, ...contactRows(e)!],
  };
}
export function freshPin(c: Credentials): Letter {
  const login = signIn(c);
  return {
    ...login,
    subject: 'Your new GSAI first-login PIN',
    intro: 'Use this PIN instead of your previous PIN.',
    hi: {
      ...login.hi!,
      subject: 'पहली बार लॉग इन करने के लिए नया पिन',
      intro: 'पुराने पिन की जगह इस नए पिन का उपयोग करें।',
    },
  };
}
export function passwordChanged(login: string, setup: boolean): Letter {
  return {
    subject: setup
      ? 'Your GSAI password has changed'
      : 'Your GSAI password was reset',
    intro: setup
      ? 'Your new password is ready to use.'
      : 'An administrator reset your password. Get your temporary password privately from the academy and change it when you sign in.',
    notes: [
      'If you did not request this change, contact the academy immediately.',
    ],
    hi: {
      subject: setup
        ? 'आपका GSAI पासवर्ड बदल गया है'
        : 'आपका GSAI पासवर्ड रीसेट किया गया है',
      intro: setup
        ? 'अब आप अपने नए पासवर्ड से लॉग इन कर सकते हैं।'
        : 'व्यवस्थापक ने आपका पासवर्ड रीसेट किया है। अकादमी से निजी तौर पर अस्थायी पासवर्ड लें और लॉग इन करते ही इसे बदलें।',
      notes: [
        'अगर आपने इस बदलाव का अनुरोध नहीं किया था, तो तुरंत अकादमी से संपर्क करें।',
      ],
    },
    rows: [['Student ID', login.toUpperCase()]],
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
  const verbs: Record<string, string> = {
    read: 'देखना',
    create: 'बनाना और प्रकाशित करना',
    update: 'संपादन',
    delete: 'हटाना',
  };
  const allowed: Row[] = [];
  for (const [category] of publishingGuide) {
    const key = category.toLowerCase() + '.';
    if (!data.grants.includes(key + 'read')) continue;
    const rights = Object.keys(actions).filter((a) =>
      data.grants.includes(key + a)
    );
    allowed.push([
      category,
      rights.map((a) => actions[a]).join(', '),
      rights.map((a) => verbs[a]).join(', '),
    ]);
  }
  return {
    subject: 'Your GSAI website publishing access',
    hi: {
      subject: 'GSAI वेबसाइट पर प्रकाशन की अनुमति',
      intro:
        'नमस्ते ' +
        data.display_name +
        '। अकादमी ने आपको वेबसाइट के सीएमएस का उपयोग करने की अनुमति दी है।',
      notes: [
        'छात्र आईडी और मौजूदा पासवर्ड से नीचे दिए गए सीएमएस लिंक पर लॉग इन करें। पहली बार लॉग इन कर रहे हैं तो पहले छात्र पोर्टल पर पासवर्ड बनाएँ।',
        'आप केवल ऊपर दिए गए काम कर सकते हैं। श्रेणियों की सूची से अतिरिक्त अधिकार नहीं मिलते। फीस और प्रवेश का प्रबंधन इसमें शामिल नहीं है।',
        'महत्वपूर्ण निर्देश — सामग्री हमेशा सही श्रेणी में प्रकाशित करें। सभी पोस्ट एक ही श्रेणी में न डालें।',
      ],
    },
    intro:
      'Hello ' +
      data.display_name +
      ', the academy has granted you access to the website CMS.',
    rows: [
      [
        'Role',
        data.role_names.join(', ') || 'Direct permissions',
        data.role_names.join(', ') || 'सीधे दी गई अनुमतियाँ',
      ],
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
    language: e.preferred_language,
    hi: {
      subject: contacted
        ? 'प्रवेश आवेदन मिल गया है · अगले चरण'
        : 'आपके प्रवेश आवेदन की स्थिति',
      intro: contacted
        ? 'आपका प्रवेश आवेदन मिल गया है। आगे की प्रक्रिया जानने के लिए अकादमी से संपर्क करें।'
        : 'फिलहाल हम आपका प्रवेश आवेदन स्वीकार नहीं कर सकते। अधिक जानकारी के लिए अकादमी से संपर्क करें।',
    },
    subject: contacted
      ? 'Enrollment received · Next steps'
      : 'Update on your enrollment',
    intro: contacted
      ? 'We received your enrollment request. Please contact the academy to confirm the next steps.'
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
