import {
  ACADEMY_NAME,
  ACADEMY_CONTACT_EMAIL,
  getResendSenderAddress,
  type ResendSenderPurpose,
} from './emailConfig.ts';
import { recipients } from './academyRules.ts';

export const site = 'https://ghataksportsacademy.com';
export type Row = readonly [string, string | null | undefined, string?];
export interface Letter {
  language?: string;
  hi?: { subject: string; intro: string; notes?: string[] };
  subject: string;
  intro: string;
  rows?: readonly Row[];
  notes?: string[];
  guide?: readonly Row[];
  action?: [string, string];
}
function escape(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const labels: Record<string, string> = {
  Student: 'विद्यार्थी',
  Programme: 'प्रशिक्षण कार्यक्रम',
  Parent: 'अभिभावक',
  'Student mobile': 'विद्यार्थी का मोबाइल',
  'Student email': 'विद्यार्थी का ईमेल',
  'Parent mobile': 'अभिभावक का मोबाइल',
  'Parent email': 'अभिभावक का ईमेल',
  Age: 'आयु',
  Gender: 'लिंग',
  Message: 'संदेश',
  'Student ID': 'छात्र आईडी',
  'Temporary password': 'अस्थायी पासवर्ड',
  'First-login PIN': 'पहली बार लॉग इन करने का पिन',
  Role: 'भूमिका',
  'Message from the academy': 'अकादमी का संदेश',
  'Outstanding balance': 'बकाया राशि',
  'Fee period': 'शुल्क की अवधि',
  Details: 'विवरण',
  Date: 'तारीख',
  Venue: 'स्थान',
  Sender: 'प्रेषक',
  'Time (UTC)': 'समय (UTC)',
  'Sign in to the student portal': 'छात्र पोर्टल पर लॉग इन करें',
  'Review enrollment': 'आवेदन देखें',
  'Open the CMS portal': 'सीएमएस पोर्टल खोलें',
  'Contact the academy': 'अकादमी से संपर्क करें',
  'View fee details': 'शुल्क का विवरण देखें',
  'View event': 'कार्यक्रम देखें',
  'View competition': 'प्रतियोगिता देखें',
  Events: 'कार्यक्रम',
  Competitions: 'प्रतियोगिताएँ',
  Blogs: 'ब्लॉग',
  News: 'समाचार',
  Gallery: 'गैलरी',
  Testimonials: 'समीक्षाएँ',
  Announcements: 'सूचनाएँ',
  'Sign-in details': 'लॉगिन विवरण',
  'Student information': 'विद्यार्थी का विवरण',
  'Parent information': 'अभिभावक का विवरण',
  'Publishing guide': 'प्रकाशन मार्गदर्शिका',
  'Your permissions': 'आपकी अनुमतियाँ',
  'Academy update': 'अकादमी की जानकारी',
};
const guideHi: Record<string, string> = {
  Events: 'अकादमियों और संगठनों की गतिविधियाँ।',
  Competitions: 'चैंपियनशिप, भागीदारी की जानकारी और परिणाम।',
  Blogs: 'जानकारी देने वाले और शिक्षाप्रद लेख।',
  News: 'उपलब्धियाँ, नतीजों की घोषणाएँ और महत्वपूर्ण घटनाक्रम।',
  Gallery: 'तस्वीरें और वीडियो।',
  Testimonials: 'वास्तविक समीक्षाएँ और प्रतिक्रियाएँ।',
  Announcements: 'भर्ती, प्रवेश, नोटिस और महत्वपूर्ण अपडेट।',
};

export function renderLetter(letter: Letter) {
  const lang = (
    letter.language ||
    Deno.env.get('ACADEMY_EMAIL_LANGUAGE') ||
    'both'
  )
    .toLowerCase()
    .split('-')[0];
  const pair = (en: string, hi?: string, separator = ' · ') =>
    !hi || hi === en || lang === 'en'
      ? en
      : lang === 'hi'
        ? hi
        : en + separator + hi;
  const label = (key: string) => pair(key, labels[key]);
  const subject = pair(letter.subject, letter.hi?.subject)
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 200);
  const lines = (s: string) => escape(s).replace(/\n/g, '<br>');
  const plain = [ACADEMY_NAME, subject];
  const copy = (en: string, hi?: string) => {
    const content = pair(en, hi, '\n');
    plain.push(content);
    return (
      '<p style="margin:0 0 14px;line-height:1.55">' + lines(content) + '</p>'
    );
  };
  const intro = copy(letter.intro, letter.hi?.intro);
  const groups = new Map<string, Row[]>();
  for (const row of letter.rows ?? []) {
    const [key, value] = row;
    if (!value?.trim()) continue;
    const group = [
      'Student ID',
      'Temporary password',
      'First-login PIN',
    ].includes(key)
      ? 'Sign-in details'
      : key.startsWith('Parent')
        ? 'Parent information'
        : [
              'Student',
              'Student email',
              'Student mobile',
              'Age',
              'Gender',
              'Programme',
            ].includes(key)
          ? 'Student information'
          : key === 'Role' || guideHi[key]
            ? 'Your permissions'
            : 'Academy update';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push(row);
  }
  const card = (group: string, rows: readonly Row[]) => {
    const credentials = group === 'Sign-in details';
    const title = label(group);
    plain.push(title);
    const contents = rows
      .map(([key, raw, translated]) => {
        const value = raw!.trim();
        const hi = group === 'Publishing guide' ? guideHi[key] : translated;
        const pin = key === 'First-login PIN';
        const emphasis = pin || key === 'Student ID';
        plain.push(
          pair(
            key + ' — ' + value,
            (labels[key] || key) + ' — ' + (hi || value),
            '\n'
          )
        );
        return `<tr><td style="padding:4px 16px 8px;overflow-wrap:anywhere;word-break:break-word">
      <div style="font-size:13px;line-height:1.5;color:#58545a">${escape(label(key))}</div>
      <div dir="auto" style="font-family:${credentials ? 'Consolas,monospace' : 'inherit'};font-size:${pin ? 26 : emphasis ? 21 : credentials ? 16 : 15}px;line-height:1.45;color:${emphasis ? '#901327' : '#18181b'};font-weight:${credentials ? 'bold' : 'normal'};${pin ? 'letter-spacing:5px;' : ''}">${lines(pair(value, hi, '\n'))}</div>
      </td></tr>`;
      })
      .join('');
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${credentials ? '#fff5f5' : '#fafafa'}" style="table-layout:fixed;margin:0 0 16px;border:1px solid ${credentials ? '#f2c9ce' : '#e4e4e7'};border-radius:12px">
      <tr><td style="padding:13px 16px 7px;font-size:14px;line-height:1.5;font-weight:bold;color:#901327">${escape(title)}</td></tr>${contents}</table>`;
  };
  const login = groups.get('Sign-in details');
  const credentials = login ? card('Sign-in details', login) : '';
  groups.delete('Sign-in details');
  const details = () =>
    Array.from(groups, ([group, rows]) => card(group, rows)).join('');
  const before = login ? '' : details();
  const notes = (letter.notes ?? [])
    .map((note, i) => copy(note, letter.hi?.notes?.[i]))
    .join('');
  const guide = letter.guide?.length
    ? card('Publishing guide', letter.guide)
    : '';
  let action = '';
  if (letter.action) {
    const [key, href] = letter.action;
    if (
      !href.startsWith(site + '/') ||
      new URL(href).origin !== site ||
      /[\r\n]/.test(href)
    )
      throw new Error('Invalid academy link');
    plain.push(label(key) + ' — ' + href);
    action = `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:4px 0 18px"><tr>
      <td align="center" bgcolor="#97132a" style="border-radius:8px;mso-padding-alt:12px 18px">
        <a style="display:inline-block;padding:12px 18px;font-size:15px;line-height:1.5;color:#fff;font-weight:bold;text-decoration:none" href="${escape(href)}">${escape(label(key))}</a>
      </td></tr></table>`;
  }
  const after = login ? details() : '';
  const footer = pair('GSAI · Lucknow, India', 'GSAI · लखनऊ, भारत');
  plain.push(footer, ACADEMY_CONTACT_EMAIL);
  const html = `<!doctype html><html lang="${lang === 'hi' ? 'hi' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light"><title>${escape(subject)}</title>
  <style>@media only screen and (max-width:480px){.pad{padding:16px!important}.title{font-size:21px!important}.outer{padding:0!important}}</style></head>
  <body style="margin:0;background:#f3f3f4;color:#242427;font:15px/1.5 Arial,'Nirmala UI',sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" class="outer" style="padding:20px 8px">
  <!--[if mso]><table role="presentation" width="568"><tr><td><![endif]-->
  <table role="presentation" bgcolor="#ffffff" width="100%" cellspacing="0" cellpadding="0" style="max-width:568px;table-layout:fixed;text-align:left;font-family:Arial,'Nirmala UI',sans-serif">
  <tr><td bgcolor="#171719" class="pad" style="padding:15px 24px;border-top:5px solid #97132a;color:white">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td width="56">
  <img width="44" height="44" style="display:block;background:#fff;border-radius:8px" alt="GSAI" src="${site}/icons/android-chrome-192x192.png"></td>
  <td style="color:#ffffff;font-size:16px;font-weight:bold;line-height:1.4">${ACADEMY_NAME}</td></tr></table></td></tr>
  <tr><td class="pad" style="padding:24px 24px 8px;font-size:15px;overflow-wrap:anywhere;word-break:break-word">
  <h1 class="title" style="font-size:24px;line-height:1.35;margin:0 0 12px;color:#18181b">${lines(pair(letter.subject, letter.hi?.subject, '\n'))}</h1>
  ${intro}${credentials}${before}${notes}${guide}${action}${after}
  </td></tr><tr><td class="pad" style="padding:16px 24px;border-top:1px solid #e4e4e7;color:#52525b;font-size:13px;line-height:1.6;overflow-wrap:anywhere">
  ${escape(footer)}<br><a style="color:#901327" href="mailto:${escape(ACADEMY_CONTACT_EMAIL)}">${escape(ACADEMY_CONTACT_EMAIL)}</a></td></tr></table>
  <!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
  return { html, text: plain.join('\n\n'), subject };
}

export async function mailKey(input: string) {
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(input)
  );
  return Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, '0')
  ).join('');
}

export async function deliver(
  purpose: ResendSenderPurpose,
  addresses: unknown[],
  letter: Letter,
  key: string
) {
  const [to, ...bcc] = recipients(...addresses);
  return send(purpose, to ? [{ to, bcc }] : [], letter, key, false);
}

type Destination = { to: string; bcc?: string[] };
async function send(
  purpose: ResendSenderPurpose,
  targets: Destination[],
  letter: Letter,
  key: string,
  batch: boolean
) {
  const secret = Deno.env.get('RESEND_API_KEY')?.trim();
  const finish = (status: number, id: string | null = null) => {
    // Never log names, addresses, credentials, HTML or raw provider errors.
    const ok = !!id && status >= 200 && status < 300;
    console.info(
      JSON.stringify({ mail: purpose, status, accepted: ok, provider_id: id })
    );
    return { ok, status, id };
  };
  if (!targets.length) return finish(422);
  if (!secret || !recipients(ACADEMY_CONTACT_EMAIL).length) return finish(503);
  const content = renderLetter(letter);
  const messages = targets.map(({ to, bcc = [] }) => ({
    from: ACADEMY_NAME + ' <' + getResendSenderAddress(purpose) + '>',
    to: [to],
    ...(bcc.length ? { bcc } : {}),
    reply_to: ACADEMY_CONTACT_EMAIL,
    ...content,
  }));
  const payload = JSON.stringify(batch ? messages : messages[0]);
  for (let attempt = 0; attempt < 3; attempt++) {
    let delay = 500 * 2 ** attempt;
    try {
      const response = await fetch(
        'https://api.resend.com/emails' + (batch ? '/batch' : ''),
        {
          method: 'POST',
          signal: AbortSignal.timeout(6000),
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + secret,
            'Idempotency-Key': key,
          },
          body: payload,
        }
      );
      const data = await response.json().catch(() => null);
      if (response.ok) {
        const ids = batch ? data?.data : [data];
        if (
          !Array.isArray(ids) ||
          ids.length !== targets.length ||
          ids.some((item) => !item?.id)
        )
          return finish(502);
        return finish(response.status, ids.map((item) => item.id).join(','));
      }
      if (
        attempt === 2 ||
        (response.status < 500 &&
          ![408, 429].includes(response.status) &&
          data?.name !== 'concurrent_idempotent_requests')
      )
        return finish(response.status);
      delay = Math.max(
        delay,
        Math.min(3000, Number(response.headers.get('retry-after') || 0) * 1000)
      );
    } catch {
      if (attempt === 2) return finish(0);
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  return finish(0);
}

// Resend's batch endpoint accepts up to 100 independent, private messages.
// Keep each payload and key stable over retries. Never put a class in To/CC.
export async function deliverAnnouncement(
  addresses: Iterable<string>,
  letter: Letter
) {
  const list = recipients(...addresses).sort();
  let sent = 0;
  for (let i = 0; i < list.length; i += 100) {
    const group = list.slice(i, i + 100);
    const key =
      'announcement/' + (await mailKey(JSON.stringify([group, letter])));
    const result = await send(
      'updates',
      group.map((to) => ({ to })),
      letter,
      key,
      true
    );
    if (result.ok) sent += group.length;
  }
  return { sent, failed: list.length - sent };
}
