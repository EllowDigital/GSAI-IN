import {
  ACADEMY_NAME,
  ACADEMY_CONTACT_EMAIL,
  getResendSenderAddress,
  type ResendSenderPurpose,
} from './emailConfig.ts';
import { recipients } from './academyRules.ts';

export const site = 'https://ghataksportsacademy.com';
type Row = readonly [string, string | null | undefined];
export interface Letter {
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

export function renderLetter(letter: Letter) {
  const subject = letter.subject
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 160);
  const toRows = (rows: readonly Row[] = []) =>
    rows
      .filter(([, v]) => v?.trim())
      .map(([label, value]) => [label, value!.trim()] as const);
  const rows = toRows(letter.rows);
  const guide = toRows(letter.guide);
  const notes = letter.notes?.filter((s) => s?.trim()) ?? [];
  const link = letter.action;
  if (link && !link[1].startsWith(site + '/'))
    throw new Error('Invalid academy link');
  const text = [
    ACADEMY_NAME,
    subject,
    letter.intro,
    ...rows.map((r) => r.join(' — ')),
    ...notes,
    ...guide.map((r) => r.join(' — ')),
    link?.join(' — '),
    'GSAI · Lucknow, India',
    ACADEMY_CONTACT_EMAIL,
  ]
    .filter(Boolean)
    .join('\n\n');
  const lines = (s: string) => escape(s).replace(/\n/g, '<br>');
  const table = (entries: ReturnType<typeof toRows>) =>
    entries.length
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8f6f1;border-collapse:collapse;font-size:14px;line-height:20px">${entries.map(([key, value]) => `<tr><td valign="top" width="36%" style="padding:8px 10px;border-bottom:1px solid #e4dfd5;color:#5b564f">${escape(key)}</td><td style="padding:8px 10px;border-bottom:1px solid #e4dfd5;font-weight:bold;color:#252522;overflow-wrap:anywhere;word-break:break-word">${lines(value)}</td></tr>`).join('')}</table>`
      : '';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title>
  <style>@media(max-width:480px){.pad{padding:16px!important}h1{font-size:21px!important}}</style></head>
  <body style="margin:0;background:#f1efe9;color:#2c2b28;font:15px/1.5 Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:16px 8px">
  <!--[if mso]><table role="presentation" width="568"><tr><td><![endif]-->
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:568px;background:#fff;font-family:Arial,Helvetica,sans-serif;text-align:left">
  <tr><td bgcolor="#20201f" style="padding:14px 22px;border-top:4px solid #e85324;color:#fff;font-weight:bold;font-size:15px">
  <img width="40" height="40" style="vertical-align:middle;margin-right:10px" alt="GSAI" src="${site}/icons/android-chrome-192x192.png"> ${ACADEMY_NAME}</td></tr>
  <tr><td class="pad" style="padding:22px;line-height:22px;font-size:15px">
  <h1 style="font-size:23px;line-height:1.25;margin:0 0 12px;color:#20201f">${escape(subject)}</h1>
  <p style="margin:0 0 14px">${lines(letter.intro)}</p>${table(rows)}
  ${notes.map((n) => `<p style="margin:12px 0">${lines(n)}</p>`).join('')}${table(guide)}
  ${link ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:18px"><tr><td bgcolor="#b63912" style="border-radius:6px;mso-padding-alt:12px 18px"><a href="${escape(link[1])}" style="display:inline-block;padding:12px 18px;color:#fff;font-weight:bold;text-decoration:none">${escape(link[0])}</a></td></tr></table>` : ''}
  </td></tr><tr><td style="padding:14px 22px;border-top:1px solid #e4dfd5;font-size:12px;color:#625f59">GSAI · Lucknow, India &nbsp; <a style="color:#9a361b" href="mailto:${escape(ACADEMY_CONTACT_EMAIL)}">${escape(ACADEMY_CONTACT_EMAIL)}</a></td></tr></table>
  <!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
  return { html, text, subject };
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
