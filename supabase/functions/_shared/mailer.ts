import {
  ACADEMY_NAME,
  ACADEMY_CONTACT_EMAIL,
  getResendSenderAddress,
  type ResendSenderPurpose,
} from './emailConfig.ts';
import { recipients } from './academyRules.ts';

export const site = 'https://ghataksportsacademy.com';

// Set ACADEMY_PHONE in environment secrets, or replace the fallback below.
// Use international format (+91 ...) so mobile mail apps auto-link it as tap-to-call.
const ACADEMY_PHONE =
  Deno.env.get('ACADEMY_PHONE')?.trim() || '+91 63941 35988';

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

function toTelHref(raw: string): string | null {
  const cleaned = raw.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  const digits = cleaned.replace(/\D/g, '');
  return digits.length >= 7 ? `tel:${cleaned}` : null;
}

function isSimpleEmail(raw: string): boolean {
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(raw);
}

const FONT_SANS =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Devanagari','Nirmala UI',Arial,sans-serif";
const FONT_MONO =
  "ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace";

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
  'Activate student account': 'छात्र खाता सक्रिय करें',
  'Sign in with new PIN': 'नए पिन से लॉग इन करें',
  'Open student portal': 'छात्र पोर्टल खोलें',
  'Sign in to set new password': 'नया पासवर्ड सेट करने के लिए लॉग इन करें',
  'Review enrollment': 'आवेदन देखें',
  'Open the CMS portal': 'सीएमएस पोर्टल खोलें',
  'Open CMS portal': 'सीएमएस पोर्टल खोलें',
  'Contact the academy': 'अकादमी से संपर्क करें',
  'View fee details': 'शुल्क का विवरण देखें',
  'View event': 'कार्यक्रम देखें',
  'View batch timings': 'बैच का समय देखें',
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

  const plain: string[] = [ACADEMY_NAME, subject];

  const bilingualBlock = (
    en: string,
    hi: string | undefined,
    opts: {
      primaryColor?: string;
      secondaryColor?: string;
      primarySize?: number;
      secondarySize?: number;
      lineHeight?: number;
      weight?: string;
      marginBottom?: number;
    } = {}
  ) => {
    const {
      primaryColor = '#18181b',
      secondaryColor = '#52525b',
      primarySize = 15,
      secondarySize = 14,
      lineHeight = 1.6,
      weight = 'normal',
      marginBottom = 0,
    } = opts;

    const showBoth = !!hi && hi !== en && lang === 'both';
    if (!showBoth) {
      const content = lang === 'hi' && hi ? hi : en;
      return `<div dir="auto" style="margin:0 0 ${marginBottom}px;font-size:${primarySize}px;line-height:${lineHeight};font-weight:${weight};color:${primaryColor}">${lines(content)}</div>`;
    }
    return `<div style="margin:0 0 ${marginBottom}px">
      <div dir="auto" style="font-size:${primarySize}px;line-height:${lineHeight};font-weight:${weight};color:${primaryColor}">${lines(en)}</div>
      <div dir="auto" style="margin-top:4px;font-size:${secondarySize}px;line-height:${lineHeight + 0.05};color:${secondaryColor}">${lines(hi!)}</div>
    </div>`;
  };

  const renderIntro = (en: string, hi?: string) => {
    plain.push(pair(en, hi, '\n'));
    return bilingualBlock(en, hi, {
      primaryColor: '#27272a',
      secondaryColor: '#52525b',
      primarySize: 15,
      secondarySize: 14,
      lineHeight: 1.6,
      marginBottom: 18,
    });
  };

  const renderNote = (en: string, hi?: string) => {
    plain.push(pair(en, hi, '\n'));

    const active = lang === 'hi' ? hi || en : en;
    const stepMatch = active.match(
      /^(?:Step\s+(\d+)|चरण\s+(\d+))\s*[:\-–]\s*([\s\S]+)$/i
    );
    if (stepMatch) {
      const stepNum = stepMatch[1] || stepMatch[2];
      const stripStep = (s: string) =>
        s.replace(/^(?:Step\s+\d+|चरण\s+\d+)\s*[:\-–]\s*/i, '').trim();
      const bodyEn = stripStep(en);
      const bodyHi = hi ? stripStep(hi) : undefined;
      return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 10px">
        <tr>
          <td width="30" valign="top" style="padding-top:2px">
            <div style="width:22px;height:22px;border-radius:50%;background:#fdf0f2;border:1px solid #f2c9ce;color:#97132a;font-size:12px;font-weight:bold;line-height:22px;text-align:center">${escape(stepNum)}</div>
          </td>
          <td valign="top" style="padding-left:8px;overflow-wrap:anywhere;word-break:break-word">
            ${bilingualBlock(bodyEn, bodyHi, {
              primaryColor: '#27272a',
              secondaryColor: '#52525b',
              primarySize: 14,
              secondarySize: 13,
              lineHeight: 1.55,
            })}
          </td>
        </tr>
      </table>`;
    }

    const isWarning =
      /^(?:Security|Important|Action needed|Note)\s*[:—\-–]|did not request|did not make|expires in|incorrect attempts/i.test(
        en
      ) || /^(?:सुरक्षा|महत्वपूर्ण)/i.test(hi || '');

    if (isWarning) {
      return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:12px 0 16px;border-collapse:separate;border-spacing:0">
        <tr>
          <td bgcolor="#fffbeb" style="padding:12px 14px;border:1px solid #fde68a;border-left:4px solid #d97706;border-radius:8px;overflow-wrap:anywhere;word-break:break-word">
            ${bilingualBlock(en, hi, {
              primaryColor: '#78350f',
              secondaryColor: '#92400e',
              primarySize: 13,
              secondarySize: 13,
              lineHeight: 1.55,
            })}
          </td>
        </tr>
      </table>`;
    }

    return bilingualBlock(en, hi, {
      primaryColor: '#3f3f46',
      secondaryColor: '#52525b',
      primarySize: 14,
      secondarySize: 13,
      lineHeight: 1.6,
      marginBottom: 12,
    });
  };

  // Preheader text for inbox snippet
  const preheaderText = pair(letter.intro, letter.hi?.intro, ' — ')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 160);

  const intro = renderIntro(letter.intro, letter.hi?.intro);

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
    const isGuide = group === 'Publishing guide';
    const title = label(group);
    plain.push('--- ' + title + ' ---');

    const contents = rows
      .map(([key, raw, translated], index) => {
        const value = raw!.trim();
        const hi = isGuide ? guideHi[key] : translated;
        const isPin = key === 'First-login PIN';
        const isId = key === 'Student ID';
        const isLast = index === rows.length - 1;

        plain.push(
          pair(
            key + ': ' + value,
            (labels[key] || key) + ': ' + (hi || value),
            '\n'
          )
        );

        const labelHtml =
          lang === 'both' && labels[key] && labels[key] !== key
            ? `<div style="font-size:11px;line-height:1.45;font-weight:bold;text-transform:uppercase;letter-spacing:0.05em;color:${credentials ? '#7f1d2d' : '#6b7280'}">${escape(key)} <span style="font-weight:normal;text-transform:none;letter-spacing:0;color:${credentials ? '#9a4652' : '#71717a'}">· ${escape(labels[key])}</span></div>`
            : `<div style="font-size:11px;line-height:1.45;font-weight:bold;${lang === 'en' ? 'text-transform:uppercase;letter-spacing:0.05em;' : ''}color:${credentials ? '#7f1d2d' : '#6b7280'}">${escape(label(key))}</div>`;

        if (credentials) {
          if (isPin) {
            return `<tr><td style="padding:10px 16px ${isLast ? '16px' : '12px'}">
              ${labelHtml}
              <div style="margin-top:8px;padding:12px 14px;background:#ffffff;border:1.5px dashed #d8909c;border-radius:10px;text-align:center">
                <span dir="auto" style="font-family:${FONT_MONO};font-size:30px;line-height:1.2;font-weight:bold;letter-spacing:8px;color:#901327;font-variant-numeric:tabular-nums;user-select:all;-webkit-user-select:all">${escape(value)}</span>
              </div>
            </td></tr>`;
          }

          return `<tr><td style="padding:10px 16px ${isLast ? '16px' : '10px'}">
            ${labelHtml}
            <div style="margin-top:5px;padding:10px 12px;background:#ffffff;border:1px solid #f2ced4;border-radius:8px;overflow-wrap:anywhere;word-break:break-word">
              <span dir="auto" style="font-family:${FONT_MONO};font-size:${isId ? '19' : '16'}px;line-height:1.4;font-weight:bold;color:${isId ? '#901327' : '#18181b'};letter-spacing:${isId ? '0.03em' : '0.01em'};font-variant-numeric:tabular-nums;user-select:all;-webkit-user-select:all">${escape(value)}</span>
            </div>
          </td></tr>`;
        }

        const divider = isLast ? '' : 'border-bottom:1px solid #eceef2;';

        if (isGuide) {
          return `<tr><td style="padding:10px 16px;${divider}overflow-wrap:anywhere;word-break:break-word">
            <div style="font-size:13px;font-weight:bold;line-height:1.45;color:#18181b">${escape(label(key))}</div>
            <div style="margin-top:3px">
              ${bilingualBlock(value, hi, {
                primaryColor: '#3f3f46',
                secondaryColor: '#52525b',
                primarySize: 13,
                secondarySize: 12,
                lineHeight: 1.5,
              })}
            </div>
          </td></tr>`;
        }

        let valueHtml: string;
        if (
          (key === 'Student email' || key === 'Parent email') &&
          isSimpleEmail(value)
        ) {
          valueHtml = `<a href="mailto:${escape(value)}" style="font-size:14px;line-height:1.5;color:#901327;text-decoration:none;font-weight:500">${escape(value)}</a>`;
        } else if (key === 'Student mobile' || key === 'Parent mobile') {
          const tel = toTelHref(value);
          valueHtml = tel
            ? `<a href="${escape(tel)}" style="font-size:14px;line-height:1.5;color:#901327;text-decoration:none;font-weight:500;font-variant-numeric:tabular-nums">${escape(value)}</a>`
            : `<div dir="auto" style="font-size:14px;line-height:1.5;color:#18181b;font-variant-numeric:tabular-nums">${escape(value)}</div>`;
        } else {
          valueHtml = bilingualBlock(value, hi, {
            primaryColor: '#18181b',
            secondaryColor: '#52525b',
            primarySize: 14,
            secondarySize: 13,
            lineHeight: 1.5,
          });
        }

        return `<tr><td style="padding:10px 16px;${divider}overflow-wrap:anywhere;word-break:break-word">
          ${labelHtml}
          <div style="margin-top:3px">${valueHtml}</div>
        </td></tr>`;
      })
      .join('');

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${credentials ? '#fff7f7' : '#f9fafb'}" style="table-layout:fixed;margin:0 0 18px;border-collapse:separate;border-spacing:0;border:1px solid ${credentials ? '#efc2c9' : '#e4e4e7'};${credentials ? 'border-top:3px solid #97132a;' : ''}border-radius:12px;overflow:hidden">
      <tr>
        <td bgcolor="${credentials ? '#fdf0f2' : '#f4f4f5'}" style="padding:10px 16px;border-bottom:1px solid ${credentials ? '#f2ced4' : '#e4e4e7'};font-size:13px;line-height:1.45;font-weight:bold;color:${credentials ? '#901327' : '#27272a'}">${escape(title)}</td>
      </tr>
      ${contents}
    </table>`;
  };

  const login = groups.get('Sign-in details');
  const credentials = login ? card('Sign-in details', login) : '';
  groups.delete('Sign-in details');

  const eyebrow = login
    ? pair('Account & Sign-in', 'खाता और लॉगिन')
    : groups.has('Your permissions')
      ? pair('CMS Access', 'सीएमएस अनुमति')
      : pair('Official Notice', 'आधिकारिक सूचना');

  const details = () =>
    Array.from(groups, ([group, rows]) => card(group, rows)).join('');
  const before = login ? '' : details();

  const notes = (letter.notes ?? [])
    .map((note, i) => renderNote(note, letter.hi?.notes?.[i]))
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
    action = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0 20px">
      <tr>
        <td>
          <table role="presentation" cellspacing="0" cellpadding="0" class="btn-wrap">
            <tr>
              <td align="center" bgcolor="#97132a" style="border-radius:10px;mso-padding-alt:14px 26px">
                <a class="btn" style="display:inline-block;padding:14px 26px;font-family:${FONT_SANS};font-size:15px;line-height:1.4;color:#ffffff;font-weight:bold;text-decoration:none;border-radius:10px" href="${escape(href)}">${escape(label(key))} &rarr;</a>
              </td>
            </tr>
          </table>
          <div style="margin-top:9px;font-size:12px;line-height:1.5;color:#71717a;overflow-wrap:anywhere;word-break:break-word">
            ${escape(pair('Or open this link:', 'या इस लिंक को खोलें:'))} <a href="${escape(href)}" style="color:#71717a;text-decoration:underline">${escape(href)}</a>
          </div>
        </td>
      </tr>
    </table>`;
  }

  const after = login ? details() : '';

  const phoneTel = toTelHref(ACADEMY_PHONE);
  const footerLocation = pair('Ghatak Sports Academy India · Lucknow, India', 'Ghatak Sports Academy India · लखनऊ, भारत');
  const footerPhoneLabel = pair('Phone', 'फ़ोन');
  const footerHelp = pair(
    'Reply to this email or call us if you have any questions.',
    'किसी भी प्रश्न के लिए इस ईमेल का उत्तर दें या हमें कॉल करें।'
  );

  plain.push(
    footerLocation,
    ...(ACADEMY_PHONE ? [`${footerPhoneLabel}: ${ACADEMY_PHONE}`] : []),
    ACADEMY_CONTACT_EMAIL,
    site
  );

  const phoneHtml = ACADEMY_PHONE
    ? `<span style="display:inline-block;margin:0 6px 4px 0">
        <span style="color:#71717a">${escape(footerPhoneLabel)}:</span> ${
          phoneTel
            ? `<a style="color:#901327;font-weight:bold;text-decoration:none;font-variant-numeric:tabular-nums" href="${escape(phoneTel)}">${escape(ACADEMY_PHONE)}</a>`
            : `<span style="color:#27272a;font-weight:bold;font-variant-numeric:tabular-nums">${escape(ACADEMY_PHONE)}</span>`
        }
      </span>`
    : '';

  const titleHtml =
    lang === 'both' &&
    letter.hi?.subject &&
    letter.hi.subject !== letter.subject
      ? `<h1 class="title" style="margin:0 0 14px;font-size:24px;line-height:1.3;font-weight:bold;letter-spacing:-0.01em;color:#18181b">${lines(letter.subject)}<span style="display:block;margin-top:5px;font-size:17px;line-height:1.45;font-weight:normal;color:#52525b">${lines(letter.hi.subject)}</span></h1>`
      : `<h1 class="title" style="margin:0 0 14px;font-size:24px;line-height:1.35;font-weight:bold;letter-spacing:-0.01em;color:#18181b">${lines(pair(letter.subject, letter.hi?.subject, '\n'))}</h1>`;

  const hostDisplay = site.replace(/^https?:\/\//, '');

  const html = `<!doctype html>
<html lang="${lang === 'hi' ? 'hi' : 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light">
  <title>${escape(subject)}</title>
  <style>
    @media only screen and (max-width:480px){
      .outer{padding:0!important}
      .shell{border-radius:0!important;border-left:0!important;border-right:0!important}
      .pad{padding:20px 16px!important}
      .pad-header{padding:16px!important}
      .title{font-size:21px!important}
      .btn-wrap{width:100%!important}
      .btn{display:block!important;text-align:center!important;padding:14px 16px!important}
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;color:#242427;font-family:${FONT_SANS};font-size:15px;line-height:1.55;-webkit-font-smoothing:antialiased">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">
    ${escape(preheaderText)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f3f4f6">
    <tr>
      <td align="center" class="outer" style="padding:24px 12px">
        <!--[if mso]><table role="presentation" width="580" cellspacing="0" cellpadding="0"><tr><td><![endif]-->
        <table role="presentation" class="shell" bgcolor="#ffffff" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;table-layout:fixed;text-align:left;font-family:${FONT_SANS};border-collapse:separate;border-spacing:0;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden;box-shadow:0 4px 18px rgba(0,0,0,0.04)">
          <tr>
            <td bgcolor="#141416" class="pad-header" style="padding:18px 24px;border-top:4px solid #97132a;color:#ffffff">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td width="54" valign="middle">
                    <img width="42" height="42" style="display:block;background:#ffffff;border-radius:10px;border:1px solid rgba(255,255,255,0.12)" alt="Ghatak Sports Academy India" src="${site}/icons/android-chrome-192x192.png">
                  </td>
                  <td valign="middle" style="padding-left:2px;color:#ffffff">
                    <div style="font-size:16px;font-weight:bold;line-height:1.3;letter-spacing:-0.01em">${escape(ACADEMY_NAME)}</div>
                    <div style="margin-top:2px;font-size:12px;line-height:1.3;color:#a1a1aa">${escape(hostDisplay)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="pad" style="padding:26px 24px 12px;font-size:15px;overflow-wrap:anywhere;word-break:break-word">
              <div style="display:inline-block;margin:0 0 12px;padding:4px 10px;background:#fdf0f2;border:1px solid #f2ced4;border-radius:999px;font-size:11px;line-height:1.3;font-weight:bold;color:#901327;letter-spacing:0.03em">${escape(eyebrow)}</div>
              ${titleHtml}
              ${intro}${credentials}${before}${notes}${guide}${action}${after}
            </td>
          </tr>
          <tr>
            <td bgcolor="#f8f8fa" class="pad" style="padding:18px 24px;border-top:1px solid #e4e4e7;color:#52525b;font-size:13px;line-height:1.65;overflow-wrap:anywhere">
              <div style="font-weight:bold;color:#18181b">${escape(ACADEMY_NAME)}</div>
              <div style="font-size:12px;color:#71717a;margin-bottom:10px">${escape(footerLocation)}</div>
              <div style="margin-bottom:10px;font-size:13px;line-height:1.8">
                ${phoneHtml}
                <span style="display:inline-block;margin:0 6px 4px 0">
                  <span style="color:#71717a">Email:</span> <a style="color:#901327;text-decoration:none;font-weight:500" href="mailto:${escape(ACADEMY_CONTACT_EMAIL)}">${escape(ACADEMY_CONTACT_EMAIL)}</a>
                </span>
                <span style="display:inline-block;margin:0 0 4px 0">
                  <span style="color:#71717a">Web:</span> <a style="color:#52525b;text-decoration:underline" href="${escape(site)}">${escape(hostDisplay)}</a>
                </span>
              </div>
              <div style="font-size:12px;line-height:1.5;color:#71717a;border-top:1px solid #e4e4e7;padding-top:10px">${escape(footerHelp)}</div>
            </td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;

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
