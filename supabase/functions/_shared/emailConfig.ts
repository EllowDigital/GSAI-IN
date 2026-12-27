export const ACADEMY_NAME = 'Ghatak Sports Academy India';

// A missing mail setting must not prevent the account function from starting.
export const ACADEMY_CONTACT_EMAIL =
  Deno.env.get('ACADEMY_CONTACT_EMAIL')?.trim() || '';

export const RESEND_DOMAIN_SENDERS = {
  automated: 'no-reply@ghataksportsacademy.com',
  onboarding: 'admissions@ghataksportsacademy.com',
  updates: 'updates@ghataksportsacademy.com',
} as const;

export type ResendSenderPurpose = keyof typeof RESEND_DOMAIN_SENDERS;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REQUIRED_DOMAIN = 'ghataksportsacademy.com';

export function getResendSenderAddress(purpose: ResendSenderPurpose): string {
  const address = RESEND_DOMAIN_SENDERS[purpose];

  if (!EMAIL_PATTERN.test(address)) {
    throw new Error(`Invalid sender email format for ${purpose}`);
  }

  const [, domain = ''] = address.split('@');
  if (domain.toLowerCase() !== REQUIRED_DOMAIN) {
    throw new Error(
      `Sender for ${purpose} must use @${REQUIRED_DOMAIN} domain`
    );
  }

  return address;
}
