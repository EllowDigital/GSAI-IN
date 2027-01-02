import { publishingGuide, publishingRule, recipients } from './academyRules.ts';
import { site, deliver, type Letter, type Row } from './mailer.ts';
import { batchSummary, type Batch } from './batchTimings.ts';
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Replace with the academy's official phone number.
// Keep international format (+91 ...) so mobile mail apps auto-link it as tap-to-call.
export const ACADEMY_PHONE = '+91 63941 35988';

const supportNote = {
  en: `Need help? Call the academy: ${ACADEMY_PHONE}`,
  hi: `सहायता चाहिए? अकादमी को कॉल करें: ${ACADEMY_PHONE}`,
};

const adminDeskNote = {
  en: `Academy helpline: ${ACADEMY_PHONE}`,
  hi: `अकादमी संपर्क नंबर: ${ACADEMY_PHONE}`,
};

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
  const applicantSummary = [e.student_name?.trim(), e.program?.trim()]
    .filter(Boolean)
    .join(' · ');

  return {
    subject: applicantSummary
      ? `New enrollment · ${applicantSummary}`
      : 'New enrollment request',
    intro:
      'A new application has been submitted. Review the applicant and contact details below before approving or following up.',
    rows: [
      ...contactRows(e)!,
      ['Age', e.age?.toString()],
      ['Gender', e.gender],
      ['Message', e.message],
    ],
    notes: [
      'Verify the parent or student phone number and email address before sending login credentials.',
      adminDeskNote.en,
    ],
    hi: {
      subject: applicantSummary
        ? `नया प्रवेश आवेदन · ${applicantSummary}`
        : 'नया प्रवेश आवेदन',
      intro:
        'एक नया प्रवेश आवेदन प्राप्त हुआ है। स्वीकृति देने या संपर्क करने से पहले नीचे दिए गए विवरण की जाँच करें।',
      notes: [
        'लॉगिन विवरण भेजने से पहले अभिभावक या छात्र के फ़ोन नंबर और ईमेल की पुष्टि करें।',
        adminDeskNote.hi,
      ],
    },
    action: ['Review enrollment', site + '/admin/dashboard/enrollments'],
  };
}

function signIn(c: Credentials): Letter {
  return {
    subject: 'Your Ghatak Sports Academy India student login details',
    intro: 'Use the details below to activate your student account.',
    rows: [
      ['Student ID', c.loginId],
      ['Temporary password', c.password],
      ['First-login PIN', c.code],
    ],
    notes: [
      'Step 1: Open the portal and sign in using your Student ID and temporary password.',
      'Step 2: Enter the four-digit PIN above, then choose a strong new password.',
      'Step 3: After setup, use only your Student ID and new password for future logins.',
      'Security: This PIN works once and expires in 15 minutes (or after 5 incorrect attempts). Keep these details private and call the academy if you need a new PIN.',
      supportNote.en,
    ],
    hi: {
      subject: 'आपके Ghatak Sports Academy India छात्र खाते का लॉगिन विवरण',
      intro:
        'अपना छात्र खाता सक्रिय करने के लिए नीचे दिए गए विवरण का उपयोग करें।',
      notes: [
        'चरण 1: पोर्टल खोलें और अपनी छात्र आईडी तथा अस्थायी पासवर्ड से लॉग इन करें।',
        'चरण 2: ऊपर दिया गया चार अंकों का पिन दर्ज करें और एक सुरक्षित नया पासवर्ड बनाएँ।',
        'चरण 3: सेटअप के बाद, भविष्य में लॉग इन के लिए केवल छात्र आईडी और नए पासवर्ड का उपयोग करें।',
        'सुरक्षा: यह पिन केवल एक बार मान्य है और 15 मिनट (या 5 गलत प्रयासों) में समाप्त हो जाएगा। ये विवरण गोपनीय रखें और नए पिन के लिए अकादमी को कॉल करें।',
        supportNote.hi,
      ],
    },
    action: ['Activate student account', site + '/student/login'],
  };
}

export function welcome(
  e: Enrollment,
  c: Credentials,
  approval = true
): Letter {
  const login = signIn(c);
  const program = e.program?.trim();
  const programSuffix = program ? ` (${program})` : '';

  return {
    ...login,
    language: e.preferred_language,
    subject: approval
      ? `Enrollment approved · Welcome to Ghatak Sports Academy India${programSuffix}`
      : `Your Ghatak Sports Academy India student account is ready${programSuffix}`,
    intro: `Welcome, ${e.student_name}! Your student account is now active${program ? ` for ${program}` : ''}. Follow the steps below to set your password.`,
    hi: {
      ...login.hi!,
      subject: approval
        ? `प्रवेश स्वीकृत · Ghatak Sports Academy India में आपका स्वागत है${programSuffix}`
        : `आपका Ghatak Sports Academy India छात्र खाता तैयार है${programSuffix}`,
      intro: `नमस्ते ${e.student_name}, आपका स्वागत है! ${program ? `${program} के लिए ` : ''}आपका छात्र खाता सक्रिय हो गया है। पासवर्ड सेट करने के लिए नीचे दिए गए चरणों का पालन करें।`,
    },
    rows: [...login.rows!, ...contactRows(e)!],
  };
}

export function freshPin(c: Credentials): Letter {
  const login = signIn(c);
  return {
    ...login,
    subject:
      'New Ghatak Sports Academy India first-login PIN (expires in 15 min)',
    intro:
      'Your previous PIN has been replaced. Use the new details below to complete your login.',
    hi: {
      ...login.hi!,
      subject:
        'नया Ghatak Sports Academy India फर्स्ट-लॉगिन पिन (15 मिनट तक मान्य)',
      intro:
        'आपका पुराना पिन बदल दिया गया है। लॉग इन पूरा करने के लिए नीचे दिए गए नए विवरण का उपयोग करें।',
    },
    action: ['Sign in with new PIN', site + '/student/login'],
  };
}

export function passwordChanged(login: string, setup: boolean): Letter {
  return {
    subject: setup
      ? 'Your Ghatak Sports Academy India password has been updated'
      : 'Action needed · Your Ghatak Sports Academy India password was reset',
    intro: setup
      ? 'Your new password is saved and ready to use. No further action is required.'
      : 'An administrator has reset your password. Follow the steps below to regain access securely.',
    rows: [['Student ID', login.toUpperCase()]],
    notes: setup
      ? [
          'If you did not make this change, call the academy immediately to secure your account.',
          supportNote.en,
        ]
      : [
          'Step 1: Contact the academy privately to receive your temporary password.',
          'Step 2: Sign in with your Student ID and temporary password, then set a new password right away.',
          'If you did not request this reset, call the academy immediately.',
          supportNote.en,
        ],
    hi: {
      subject: setup
        ? 'आपका Ghatak Sports Academy India पासवर्ड अपडेट हो गया है'
        : 'आवश्यक सूचना · आपका Ghatak Sports Academy India पासवर्ड रीसेट किया गया है',
      intro: setup
        ? 'आपका नया पासवर्ड सुरक्षित हो गया है और अब आप इससे लॉग इन कर सकते हैं।'
        : 'व्यवस्थापक ने आपका पासवर्ड रीसेट किया है। सुरक्षित रूप से लॉग इन करने के लिए नीचे दिए गए चरणों का पालन करें।',
      notes: setup
        ? [
            'अगर आपने यह बदलाव नहीं किया था, तो अपना खाता सुरक्षित करने के लिए तुरंत अकादमी को कॉल करें।',
            supportNote.hi,
          ]
        : [
            'चरण 1: अकादमी से निजी तौर पर अपना अस्थायी पासवर्ड प्राप्त करें।',
            'चरण 2: छात्र आईडी और अस्थायी पासवर्ड से लॉग इन करें और तुरंत नया पासवर्ड बनाएँ।',
            'अगर आपने यह रीसेट अनुरोध नहीं किया था, तो तुरंत अकादमी को कॉल करें।',
            supportNote.hi,
          ],
    },
    action: [
      setup ? 'Open student portal' : 'Sign in to set new password',
      site + '/student/login',
    ],
  };
}

export function accessLetter(data: AccessNotice): Letter {
  const actionLabels: Record<string, { en: string; hi: string }> = {
    read: { en: 'View', hi: 'देखना' },
    create: { en: 'Create & publish', hi: 'बनाना और प्रकाशित करना' },
    update: { en: 'Edit', hi: 'संपादन करना' },
    delete: { en: 'Delete', hi: 'हटाना' },
  };

  const allowed: Row[] = [];
  for (const [category] of publishingGuide) {
    const key = category.toLowerCase() + '.';
    if (!data.grants.includes(key + 'read')) continue;
    const rights = Object.keys(actionLabels).filter((a) =>
      data.grants.includes(key + a)
    );
    allowed.push([
      category,
      rights.map((a) => actionLabels[a].en).join(', '),
      rights.map((a) => actionLabels[a].hi).join(', '),
    ]);
  }

  return {
    subject: 'Your Ghatak Sports Academy India website publishing access',
    intro: `Hello ${data.display_name}, the academy has granted you access to the website CMS. Review your assigned permissions below.`,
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
      'Sign in: Use your Student ID and current password at the CMS link below. If this is your first login, set your password in the student portal first.',
      'Scope: Only the actions listed above are enabled. The category guide does not grant additional access, and fees or enrollments are excluded.',
      publishingRule,
      supportNote.en,
    ],
    hi: {
      subject: 'Ghatak Sports Academy India वेबसाइट पर प्रकाशन की अनुमति',
      intro: `नमस्ते ${data.display_name}, अकादमी ने आपको वेबसाइट के सीएमएस (CMS) का उपयोग करने की अनुमति दी है। नीचे अपनी अनुमतियाँ देखें।`,
      notes: [
        'लॉग इन: नीचे दिए गए सीएमएस लिंक पर अपनी छात्र आईडी और मौजूदा पासवर्ड से लॉग इन करें। पहली बार लॉग इन कर रहे हैं, तो पहले छात्र पोर्टल में पासवर्ड बनाएँ।',
        'सीमा: आप केवल ऊपर दिए गए कार्य कर सकते हैं। श्रेणियों की सूची से अतिरिक्त अधिकार नहीं मिलते। फीस और प्रवेश का प्रबंधन इसमें शामिल नहीं है।',
        'महत्वपूर्ण निर्देश — सामग्री हमेशा सही श्रेणी में प्रकाशित करें। सभी पोस्ट एक ही श्रेणी में न डालें।',
        supportNote.hi,
      ],
    },
    guide: publishingGuide,
    action: ['Open CMS portal', site + '/cms/login'],
  };
}

export function stageLetter(
  e: Enrollment,
  action: 'contacted' | 'rejected'
): Letter {
  const contacted = action === 'contacted';
  const program = e.program?.trim();

  return {
    language: e.preferred_language,
    subject: contacted
      ? `Enrollment received · Next steps${program ? ` for ${program}` : ''}`
      : `Update on your${program ? ` ${program}` : ''} enrollment request`,
    intro: contacted
      ? 'We have received your enrollment request. Please call or contact the academy to confirm the next steps.'
      : 'Thank you for your interest in Ghatak Sports Academy India. We are unable to approve this enrollment at this time—please contact the academy if you would like more guidance.',
    rows: [
      ['Student', e.student_name],
      ['Programme', e.program],
      ['Message from the academy', e.admin_notes],
    ],
    notes: [
      contacted
        ? 'Keep your student name and programme handy when you reach out so we can assist you faster.'
        : 'Feel free to reach out to discuss future batches or alternative programmes.',
      supportNote.en,
    ],
    hi: {
      subject: contacted
        ? `प्रवेश आवेदन मिल गया है · ${program ? `${program} के ` : ''}अगले चरण`
        : `${program ? `${program} ` : ''}प्रवेश आवेदन की स्थिति`,
      intro: contacted
        ? 'आपका प्रवेश आवेदन प्राप्त हो गया है। आगे की प्रक्रिया की पुष्टि के लिए कृपया अकादमी से संपर्क करें।'
        : 'Ghatak Sports Academy India में रुचि दिखाने के लिए धन्यवाद। फिलहाल हम आपका प्रवेश आवेदन स्वीकार नहीं कर सकते—अधिक जानकारी या मार्गदर्शन के लिए अकादमी से संपर्क करें।',
      notes: [
        contacted
          ? 'तेज़ सहायता के लिए संपर्क करते समय छात्र का नाम और कार्यक्रम का विवरण तैयार रखें।'
          : 'आने वाले बैच या अन्य विकल्पों के बारे में जानने के लिए आप कभी भी संपर्क कर सकते हैं।',
        supportNote.hi,
      ],
    },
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
export function batchLetter(data: {
  studentName: string;
  parentName?: string | null;
  programs: { name: string; batch: Batch }[];
}): Letter {
  const student = data.studentName.trim();
  const parent = data.parentName?.trim();
  return {
    subject: `Batch timings for ${student} · Ghatak Sports Academy India`,
    intro: `Greetings from Ghatak Sports Academy India. Dear ${parent || student + ' / Parent'}, the academy has confirmed the training batch for ${student}. Please find the details below.`,
    rows: [
      ['Student', student],
      ['Parent', parent],
      ...data.programs.map(
        (p): Row => [
          p.name,
          batchSummary(p.name, p.batch),
          batchSummary(p.name, p.batch, 'hi'),
        ]
      ),
    ],
    notes: [
      'Please arrive 10 minutes before the batch begins, in training uniform.',
      'To request a different batch, please contact the academy. Batches are confirmed by the academy office.',
      supportNote.en,
    ],
    hi: {
      subject: `${student} के बैच का समय · Ghatak Sports Academy India`,
      intro: `Ghatak Sports Academy India की ओर से नमस्कार। प्रिय ${parent || student + ' / अभिभावक'}, अकादमी ने ${student} के प्रशिक्षण बैच की पुष्टि कर दी है। कृपया नीचे विवरण देखें।`,
      notes: [
        'कृपया बैच शुरू होने से 10 मिनट पहले प्रशिक्षण की वर्दी में पहुँचें।',
        'बैच बदलवाने के लिए कृपया अकादमी से संपर्क करें। बैच की पुष्टि अकादमी कार्यालय करता है।',
        supportNote.hi,
      ],
    },
    action: ['View batch timings', site + '/student/dashboard'],
  };
}

export const batchAnnouncement: Letter = {
  subject: 'Batch timings are now shown in your student portal',
  intro:
    'Greetings from Ghatak Sports Academy India. Dear Student / Parent, every student now has a training batch — morning, evening or both — for each programme. You can see your batch, training days and time in the student portal.',
  notes: [
    'Step 1: Sign in to the student portal with your Student ID.',
    'Step 2: Your batch appears under "Your training batches" on the dashboard.',
    'If your batch shows "Not set" or you wish to change it, please contact the academy office.',
    supportNote.en,
  ],
  hi: {
    subject: 'अब आपके बैच का समय छात्र पोर्टल में दिखेगा',
    intro:
      'Ghatak Sports Academy India की ओर से नमस्कार। प्रिय विद्यार्थी / अभिभावक, अब प्रत्येक विद्यार्थी के हर कार्यक्रम के लिए प्रशिक्षण बैच — सुबह, शाम या दोनों — निर्धारित है। आप अपना बैच, प्रशिक्षण के दिन और समय छात्र पोर्टल में देख सकते हैं।',
    notes: [
      'चरण 1: अपनी छात्र आईडी से छात्र पोर्टल में लॉग इन करें।',
      'चरण 2: डैशबोर्ड पर "Your training batches" के नीचे आपका बैच दिखेगा।',
      'यदि बैच "Not set" दिखे या आप उसे बदलवाना चाहें, तो कृपया अकादमी कार्यालय से संपर्क करें।',
      supportNote.hi,
    ],
  },
  action: ['View batch timings', site + '/student/dashboard'],
};
